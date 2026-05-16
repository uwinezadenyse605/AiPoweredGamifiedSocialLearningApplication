package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.analytics.MissionAnalytics
import com.data.ai.aiquizapp.data.model.AdminAppSettings
import com.data.ai.aiquizapp.data.model.CipherCharacter
import com.data.ai.aiquizapp.data.model.CipherCharacterDocument
import com.data.ai.aiquizapp.data.model.CipherMissionDocument
import com.data.ai.aiquizapp.data.model.CipherMission
import com.data.ai.aiquizapp.data.model.CipherMissionState
import com.data.ai.aiquizapp.data.model.CipherRound
import com.data.ai.aiquizapp.data.model.CipherRoundDocument
import com.data.ai.aiquizapp.data.model.CipherTopic
import com.data.ai.aiquizapp.data.model.Reward
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FieldPath
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.data.ai.aiquizapp.data.MissionRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import java.util.Locale
import kotlin.math.max
import kotlin.random.Random

class CipherQuestViewModel : ViewModel() {

    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()
    private val missionRepository = MissionRepository()

    private val _mission = MutableStateFlow<CipherMission?>(null)
    val mission: StateFlow<CipherMission?> = _mission.asStateFlow()

    private val _currentRoundIndex = MutableStateFlow(0)
    val currentRoundIndex: StateFlow<Int> = _currentRoundIndex.asStateFlow()

    private val _score = MutableStateFlow(0)
    val score: StateFlow<Int> = _score.asStateFlow()

    private val _streak = MutableStateFlow(0)
    val streak: StateFlow<Int> = _streak.asStateFlow()

    private val _hintsUsed = MutableStateFlow(0)
    val hintsUsed: StateFlow<Int> = _hintsUsed.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _isFinished = MutableStateFlow(false)
    val isFinished: StateFlow<Boolean> = _isFinished.asStateFlow()

    private val _feedbackMessage = MutableStateFlow("Decode the phrase to unlock the lesson.")
    val feedbackMessage: StateFlow<String> = _feedbackMessage.asStateFlow()

    private val _recentUnlockedRewards = MutableStateFlow<List<Reward>>(emptyList())
    val recentUnlockedRewards: StateFlow<List<Reward>> = _recentUnlockedRewards.asStateFlow()

    private val _answerInput = MutableStateFlow("")
    val answerInput: StateFlow<String> = _answerInput.asStateFlow()

    private val _showHint = MutableStateFlow(false)
    val showHint: StateFlow<Boolean> = _showHint.asStateFlow()

    private var currentTopic: CipherTopic = CipherTopic.CYBER
    private var correctRounds = 0
    private val completedMissionIdsByTopic = mutableMapOf<String, MutableList<String>>()

    fun startMission(topicName: String) {
        currentTopic = when (topicName.lowercase()) {
            "health" -> CipherTopic.HEALTH
            "wellness" -> CipherTopic.WELLNESS
            else -> CipherTopic.CYBER
        }
        _isLoading.value = true
        _isFinished.value = false
        _recentUnlockedRewards.value = emptyList()

        viewModelScope.launch {
            val settings = fetchAdminSettings()
            missionRepository.archiveQuizStateIfPresent(currentTopic.name.lowercase())
            val builtMission = loadMission(currentTopic, settings)
            _mission.value = builtMission
            restoreMissionState(builtMission)
            MissionAnalytics.logMissionStarted(currentTopic.name, builtMission.missionId)
            _isLoading.value = false
        }
    }

    fun onAnswerChanged(value: String) {
        _answerInput.value = value
        saveMissionState()
    }

    fun useHint() {
        if (_hintsUsed.value >= 3) {
            _feedbackMessage.value = "No hints left on this mission."
            return
        }
        _hintsUsed.value += 1
        _score.value = max(0, _score.value - 2)
        _showHint.value = false
        _feedbackMessage.value = if (_hintsUsed.value >= 3) {
            "Final hint used. The remaining path is yours to solve."
        } else {
            "Hint unlocked. One more word is revealed."
        }
        saveMissionState()
    }

    fun submitGuess() {
        val mission = _mission.value ?: return
        val round = getCurrentRound() ?: return
        val guess = normalizeText(_answerInput.value)
        val answer = normalizeText(round.answerPhrase)

        if (guess.isBlank()) {
            _feedbackMessage.value = "Type your decoded phrase first."
            return
        }

        if (guess == answer) {
            MissionAnalytics.logMissionChoiceSelected(mission.topic.name, mission.missionId, round.roundId, true)
            val streakBonus = if (_streak.value >= 2) 2 else 0
            val roundScore = round.pointsValue + streakBonus
            _score.value += roundScore
            _streak.value += 1
            correctRounds += 1
            _feedbackMessage.value = round.lessonTip
            _answerInput.value = ""
            val isFinalRound = _currentRoundIndex.value >= mission.rounds.lastIndex
            advanceRoundOrFinish(mission)
            if (!isFinalRound) {
                saveMissionState()
            }
        } else {
            MissionAnalytics.logMissionChoiceSelected(mission.topic.name, mission.missionId, round.roundId, false)
            _streak.value = 0
            _feedbackMessage.value = "Not quite. Try again and watch the letter pattern."
            saveMissionState()
        }
    }

    fun getCurrentRound(): CipherRound? = _mission.value?.rounds?.getOrNull(_currentRoundIndex.value)

    fun getTotalRounds(): Int = _mission.value?.rounds?.size ?: 0

    fun abandonMission() {
        val mission = _mission.value
        val userId = auth.currentUser?.uid
        if (mission != null && userId != null) {
            if (!_isFinished.value) {
                MissionAnalytics.logMissionAbandoned(mission.topic.name, mission.missionId, _currentRoundIndex.value)
            }
            val topicKey = mission.topic.name.lowercase()
            val completedIds = completedMissionIdsByTopic.getOrPut(topicKey) { mutableListOf() }.toList()

            viewModelScope.launch {
                try {
                    db.collection("users").document(userId)
                        .collection("mission_states")
                        .document(topicKey)
                        .set(
                            CipherMissionState(
                                topic = mission.topic.name,
                                missionId = "",
                                completedMissionIds = completedIds,
                                isCompleted = false,
                                currentRoundIndex = 0,
                                score = 0,
                                streak = 0,
                                hintsUsed = 0,
                                answerInput = "",
                                showHint = false,
                                correctRounds = 0,
                                updatedAtEpochMs = System.currentTimeMillis()
                            ),
                            SetOptions.merge()
                        )
                        .await()
                } catch (e: Exception) {
                    Log.w("CipherQuestViewModel", "Failed to clear mission progress", e)
                }
            }
        }

        _mission.value = null
        _currentRoundIndex.value = 0
        _score.value = 0
        _streak.value = 0
        _hintsUsed.value = 0
        _isLoading.value = false
        _isFinished.value = false
        _feedbackMessage.value = "Decode the phrase to unlock the lesson."
        _answerInput.value = ""
        _showHint.value = false
        correctRounds = 0
    }

    private fun advanceRoundOrFinish(mission: CipherMission) {
        if (_currentRoundIndex.value < mission.rounds.lastIndex) {
            _currentRoundIndex.value += 1
            _showHint.value = false
        } else {
            viewModelScope.launch {
                finalizeMission(mission)
                _isFinished.value = true
            }
        }
    }

    private suspend fun finalizeMission(mission: CipherMission) {
        val userId = auth.currentUser?.uid ?: return
        val totalRounds = max(1, mission.rounds.size)
        val accuracy = correctRounds.toFloat() / totalRounds.toFloat()
        val perfectBonus = if (accuracy >= 1f) 10 else 0
        val finalScore = _score.value + perfectBonus
        _score.value = finalScore
        MissionAnalytics.logMissionCompleted(mission.topic.name, mission.missionId, finalScore, _hintsUsed.value)

        try {
            val userDoc = db.collection("users").document(userId).get().await()
            val currentTotal = userDoc.getLong("totalPoints") ?: 0L
            val newTotal = currentTotal + finalScore.toLong()
            val topicKey = when (mission.topic) {
                CipherTopic.HEALTH -> "Health"
                CipherTopic.WELLNESS -> "Wellness"
                CipherTopic.CYBER -> "Cyber-crime"
            }

            val currentCategoryPoints = parseCategoryPoints(userDoc)
            val currentMissionStates = db.collection("users").document(userId)
                .collection("mission_states")
                .get()
                .await()

            val completedMissionCount = currentMissionStates.documents.sumOf { document ->
                val ids = document.get("completedMissionIds") as? List<*>
                ids.orEmpty().filterIsInstance<String>().size
            }

            val updatedCategoryPoints = currentCategoryPoints.toMutableMap().apply {
                put(topicKey, (getOrDefault(topicKey, 0)) + finalScore)
            }

            val progress = RewardProgress(
                points = newTotal.toInt(),
                categoryPoints = updatedCategoryPoints,
                completedMissionCount = completedMissionCount + 1,
            )

            val rewardSnapshot = db.collection("rewards").orderBy("pointsToUnlock").get().await()
            val currentRewards = rewardSnapshot.toObjects(Reward::class.java)
            val unlockCollection = db.collection("users").document(userId).collection("reward_unlocks")
            val existingUnlockDocs = unlockCollection.get().await().documents.associateBy { it.id }

            Log.d("CipherQuestViewModel", "Mission complete: progress=${progress.points} points, ${progress.completedMissionCount} missions, categories=${progress.categoryPoints}")
            Log.d("CipherQuestViewModel", "Checking ${currentRewards.size} rewards for unlocks (already unlocked: ${existingUnlockDocs.size})")

            val newlyUnlockedRewards = currentRewards
                .filter { reward ->
                    val existingDoc = existingUnlockDocs[reward.rewardId]
                    val qualifiesNow = qualifiesForReward(reward, progress)
                    if (existingDoc == null) {
                        qualifiesNow
                    } else {
                        val storedThreshold = existingDoc.getLong("thresholdValue")?.toInt()
                        val thresholdChanged = storedThreshold != null && storedThreshold != reward.pointsToUnlock
                        if (thresholdChanged && qualifiesNow) {
                            Log.d(
                                "CipherQuestViewModel",
                                "Re-unlock due to threshold change for ${reward.rewardId} (${reward.title}): old=$storedThreshold, new=${reward.pointsToUnlock}"
                            )
                        }
                        thresholdChanged && qualifiesNow
                    }
                }

            Log.d("CipherQuestViewModel", "Newly unlocked rewards: ${newlyUnlockedRewards.size} -> ${newlyUnlockedRewards.map { it.rewardId to it.title }}")

            if (newlyUnlockedRewards.isNotEmpty()) {
                val batch = db.batch()
                newlyUnlockedRewards.forEach { reward ->
                    batch.set(
                        unlockCollection.document(reward.rewardId),
                        mapOf(
                            "rewardId" to reward.rewardId,
                            "title" to reward.title,
                            "category" to reward.category,
                            "description" to reward.description,
                            "unlockedAtEpochMs" to System.currentTimeMillis(),
                            "pointsAtUnlock" to progress.points,
                            "missionsCompletedAtUnlock" to progress.completedMissionCount,
                            "thresholdValue" to reward.pointsToUnlock,
                            "source" to "mission_finish",
                        ),
                    )
                }
                batch.commit().await()
            }

            _recentUnlockedRewards.value = newlyUnlockedRewards

            db.collection("users").document(userId).set(
                mapOf(
                    "totalPoints" to FieldValue.increment(finalScore.toLong()),
                    "categoryPoints.$topicKey" to FieldValue.increment(finalScore.toLong()),
                    "recommendedDifficulty" to when {
                        accuracy >= 0.9f -> "EXTREME"
                        accuracy >= 0.75f -> "HARD"
                        accuracy >= 0.5f -> "MEDIUM"
                        else -> "EASY"
                    }
                ),
                SetOptions.merge()
            ).await()

            val leaderboardData = mapOf(
                "userId" to userId,
                "username" to (userDoc.getString("username") ?: auth.currentUser?.displayName.orEmpty()),
                "fullName" to (userDoc.getString("fullName") ?: userDoc.getString("username") ?: auth.currentUser?.displayName.orEmpty()),
                "profilePictureUrl" to userDoc.getString("profileImageUrl"),
                "totalPoints" to newTotal,
                "currentLevel" to ((newTotal / 100L).toInt() + 1),
                "updatedAt" to FieldValue.serverTimestamp()
            )

            db.collection("leaderboard")
                .document(userId)
                .set(leaderboardData, SetOptions.merge())
                .await()

            markMissionCompleted(mission)
        } catch (e: Exception) {
            Log.w("CipherQuestViewModel", "Failed to sync mission results", e)
        }
    }

    private data class RewardProgress(
        val points: Int,
        val categoryPoints: Map<String, Int>,
        val completedMissionCount: Int,
    )

    private fun parseCategoryPoints(snapshot: DocumentSnapshot): Map<String, Int> {
        val rawCategoryData = snapshot.get("categoryPoints") as? Map<*, *>

        fun parsePoints(value: Any?): Int {
            return when (value) {
                is Number -> value.toInt()
                is String -> value.toIntOrNull() ?: 0
                else -> 0
            }
        }

        fun readLegacyPoints(vararg keys: String): Int {
            return keys.sumOf { key -> parsePoints(rawCategoryData?.get(key)) }
        }

        fun readCurrentPoints(vararg keys: String): Int {
            return keys.sumOf { key -> parsePoints(snapshot.get(FieldPath.of("categoryPoints.$key"))) }
        }

        return mapOf(
            "Health" to (readLegacyPoints("Health", "health") + readCurrentPoints("Health", "health")),
            "Wellness" to (readLegacyPoints("Wellness", "wellness") + readCurrentPoints("Wellness", "wellness")),
            "Cyber-crime" to (
                readLegacyPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime") +
                    readCurrentPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime")
            ),
        )
    }

    private fun qualifiesForReward(reward: Reward, progress: RewardProgress): Boolean {
        val normalizedTitle = reward.title.lowercase(Locale.ROOT)
        val normalizedDescription = reward.description.lowercase(Locale.ROOT)
        val normalizedCategory = reward.category.lowercase(Locale.ROOT)

        Log.d(
            "CipherQuestViewModel",
            "Checking reward: id=${reward.rewardId}, title=${reward.title}, category=$normalizedCategory, pointsToUnlock=${reward.pointsToUnlock}"
        )

        return when {
            isMissionCountReward(normalizedCategory, normalizedTitle, normalizedDescription) -> {
                val requiredMissions = extractFirstInt(normalizedDescription)
                    ?: extractFirstInt(normalizedTitle)
                    ?: if (normalizedDescription.contains("first") || normalizedTitle.contains("first")) 1 else reward.pointsToUnlock
                val qualifies = progress.completedMissionCount >= requiredMissions
                Log.d(
                    "CipherQuestViewModel",
                    "Mission reward ${reward.rewardId} (${reward.title}): missions=${progress.completedMissionCount}, required=$requiredMissions, qualifies=$qualifies"
                )
                qualifies
            }

            isCategoryPointReward(normalizedCategory, normalizedTitle, normalizedDescription) -> {
                val categoryKey = resolveCategoryKey(reward)
                val currentPoints = progress.categoryPoints[categoryKey] ?: 0
                val requiredPoints = reward.pointsToUnlock
                val qualifies = currentPoints >= requiredPoints
                Log.d(
                    "CipherQuestViewModel",
                    "Category reward ${reward.rewardId} (${reward.title}): category=$categoryKey, points=$currentPoints, required=$requiredPoints, qualifies=$qualifies"
                )
                qualifies
            }

            else -> {
                val qualifies = progress.points >= reward.pointsToUnlock
                Log.d(
                    "CipherQuestViewModel",
                    "Point reward ${reward.rewardId} (${reward.title}): totalPoints=${progress.points}, required=${reward.pointsToUnlock}, qualifies=$qualifies"
                )
                qualifies
            }
        }
    }

    private fun isMissionCountReward(category: String, title: String, description: String): Boolean {
        return category == "general" ||
            title.contains("mission") ||
            (description.contains("mission") && description.contains("complete"))
    }

    private fun isCategoryPointReward(category: String, title: String, description: String): Boolean {
        return category == "mastery" ||
            title.contains("health") ||
            title.contains("cyber") ||
            title.contains("finance") ||
            description.contains("wellness") ||
            description.contains("cyber-crime") ||
            description.contains("finance")
    }

    private fun resolveCategoryKey(reward: Reward): String {
        val text = "${reward.title} ${reward.description} ${reward.category}".lowercase(Locale.ROOT)
        return when {
            text.contains("cyber") -> "Cyber-crime"
            text.contains("health") -> "Health"
            text.contains("wellness") -> "Wellness"
            text.contains("finance") -> "Finance"
            else -> "Wellness"
        }
    }

    private fun extractFirstInt(text: String): Int? {
        val match = Regex("\\d+").find(text)
        return match?.value?.toIntOrNull()
    }

    private fun saveMissionState() {
        val userId = auth.currentUser?.uid ?: return
        val mission = _mission.value ?: return
        val topicKey = mission.topic.name.lowercase()
        val completedIds = completedMissionIdsByTopic.getOrPut(topicKey) { mutableListOf() }.toList()

        val state = CipherMissionState(
            topic = mission.topic.name,
            missionId = mission.missionId,
            completedMissionIds = completedIds,
            isCompleted = false,
            currentRoundIndex = _currentRoundIndex.value,
            score = _score.value,
            streak = _streak.value,
            hintsUsed = _hintsUsed.value,
            answerInput = _answerInput.value,
            showHint = _showHint.value,
            correctRounds = correctRounds,
            updatedAtEpochMs = System.currentTimeMillis()
        )

        viewModelScope.launch {
            missionRepository.saveMissionState(topicKey, state)
        }
    }

    private fun markMissionCompleted(mission: CipherMission) {
        val topicKey = mission.topic.name.lowercase()
        val completedIds = completedMissionIdsByTopic.getOrPut(topicKey) { mutableListOf() }
        completedIds.add(mission.missionId)

        val state = CipherMissionState(
            topic = mission.topic.name,
            missionId = mission.missionId,
            completedMissionIds = completedIds.toList(),
            isCompleted = true,
            currentRoundIndex = 0,
            score = 0,
            streak = 0,
            hintsUsed = 0,
            answerInput = "",
            showHint = false,
            correctRounds = 0,
            updatedAtEpochMs = System.currentTimeMillis()
        )

        viewModelScope.launch {
            missionRepository.markMissionCompleted(topicKey, state)
        }
    }

    private suspend fun restoreMissionState(mission: CipherMission) {
        val userId = auth.currentUser?.uid ?: run {
            resetDefaultsForFreshMission()
            return
        }

        try {
            val saved = missionRepository.getSavedStateForTopic(mission.topic.name.lowercase())
            if (saved != null) {
                completedMissionIdsByTopic[mission.topic.name.lowercase()] = saved.completedMissionIds.toMutableList()
            }

            if (saved != null && saved.missionId == mission.missionId && !saved.isCompleted) {
                _currentRoundIndex.value = saved.currentRoundIndex.coerceIn(0, mission.rounds.lastIndex)
                _score.value = saved.score
                _streak.value = saved.streak
                _hintsUsed.value = saved.hintsUsed
                _answerInput.value = saved.answerInput
                _showHint.value = saved.showHint
                correctRounds = saved.correctRounds.coerceIn(0, mission.rounds.size)
                _feedbackMessage.value = "Resume your cipher mission."
                return
            }
        } catch (e: Exception) {
            Log.w("CipherQuestViewModel", "Failed to restore mission state", e)
        }

        resetDefaultsForFreshMission()
        saveMissionState()
    }

    private fun resetDefaultsForFreshMission() {
        _currentRoundIndex.value = 0
        _score.value = 0
        _streak.value = 0
        _hintsUsed.value = 0
        _showHint.value = false
        _answerInput.value = ""
        _feedbackMessage.value = "Decode the phrase to unlock the lesson."
        correctRounds = 0
    }

    private fun deleteMissionState() {
        val userId = auth.currentUser?.uid ?: return
        val mission = _mission.value ?: return

        viewModelScope.launch {
            try {
                db.collection("users").document(userId)
                    .collection("mission_states")
                    .document(mission.topic.name.lowercase())
                    .delete()
                    .await()
            } catch (e: Exception) {
                Log.w("CipherQuestViewModel", "Failed to delete mission state", e)
            }
        }
    }

    private fun buildMission(topic: CipherTopic): CipherMission {
        val settings = cachedSettings ?: AdminAppSettings()
        val rounds = when (topic) {
            CipherTopic.HEALTH -> listOf(
                round(
                    topic,
                    "Hand Hygiene",
                    "WASH HANDS BEFORE EATING",
                    "Clean hands stop germs from spreading.",
                    8,
                    "Great decode. Hygiene protects you and others.",
                    "A simple habit can prevent infection in everyday life.",
                    "mentor_ella",
                    "Health guardian"
                ),
                round(
                    topic,
                    "Water Safety",
                    "DRINK CLEAN WATER DAILY",
                    "Safe water supports strong health.",
                    8,
                    "Right on. Safe water is part of daily care.",
                    "Health starts with what you drink each day.",
                    "nurse_ella",
                    "Health guide"
                ),
                round(
                    topic,
                    "Recovery",
                    "SLEEP HELPS THE BODY HEAL",
                    "Rest gives your body time to recover.",
                    10,
                    "Correct. Sleep is a real health tool.",
                    "Recovery and immunity both depend on rest.",
                    "mentor_ella",
                    "Health guide"
                )
            )
            CipherTopic.WELLNESS -> listOf(
                round(
                    topic,
                    "Body Motion",
                    "MOVE YOUR BODY EVERY DAY",
                    "Movement keeps energy and mood balanced.",
                    8,
                    "Nice decode. Movement builds momentum.",
                    "Daily activity supports both body and mind.",
                    "coach_musa",
                    "Wellness coach"
                ),
                round(
                    topic,
                    "Focus Reset",
                    "REST HELPS YOUR MIND FOCUS",
                    "Breaks help the brain work better.",
                    8,
                    "Good. Rest is part of learning too.",
                    "Focus grows when the mind gets enough recovery.",
                    "coach_musa",
                    "Wellness coach"
                ),
                round(
                    topic,
                    "Calm Response",
                    "BREATHE BEFORE YOU REACT",
                    "A pause can turn a bad moment into a better one.",
                    10,
                    "Excellent. Calm reactions change outcomes.",
                    "Self-control is a skill you can practice daily.",
                    "mentor_kai",
                    "Mind coach"
                )
            )
            CipherTopic.CYBER -> listOf(
                round(
                    topic,
                    "Link Safety",
                    "VERIFY LINKS BEFORE YOU CLICK",
                    "Look twice before trusting urgent messages.",
                    8,
                    "Correct. Verification beats pressure.",
                    "A safe click starts with checking the source.",
                    "analyst_nia",
                    "Cyber analyst"
                ),
                round(
                    topic,
                    "Privacy",
                    "PRIVATE INFO SHOULD STAY PRIVATE",
                    "Good privacy choices reduce risk.",
                    8,
                    "Nice. Protecting data protects people.",
                    "Not every detail belongs in public chat.",
                    "analyst_nia",
                    "Cyber analyst"
                ),
                round(
                    topic,
                    "Passwords",
                    "USE STRONG PASSWORDS ALWAYS",
                    "Strong passwords make accounts harder to break.",
                    10,
                    "Yes. Strong credentials are a core defense.",
                    "Security begins with strong account habits.",
                    "mentor_kai",
                    "Security mentor"
                )
            )
        }

        val roundLimit = randomRoundLimit(settings, rounds.size)

        return CipherMission(
            missionId = topic.name.lowercase() + "_cipher_mission",
            topic = topic,
            title = when (topic) {
                CipherTopic.HEALTH -> "Health District Cipher Run"
                CipherTopic.WELLNESS -> "Wellness District Cipher Run"
                CipherTopic.CYBER -> "Cyber District Cipher Run"
            },
            summary = "Decode hidden phrases and unlock the lesson.",
            rounds = rounds.take(roundLimit),
            estimatedMinutes = 4
        )
    }

    private var cachedSettings: AdminAppSettings? = null

    private suspend fun fetchAdminSettings(): AdminAppSettings {
        return try {
            val snapshot = db.collection("admin").document("settings").get().await()
            snapshot.toObject(AdminAppSettings::class.java)?.also {
                cachedSettings = it
            } ?: AdminAppSettings().also {
                cachedSettings = it
            }
        } catch (e: Exception) {
            Log.w("CipherQuestViewModel", "Failed to fetch admin settings for mission mode", e)
            AdminAppSettings().also {
                cachedSettings = it
            }
        }
    }

    private suspend fun loadMission(topic: CipherTopic, settings: AdminAppSettings): CipherMission {
        if (!settings.missionModeEnabled) {
            return buildMission(topic)
        }

        if (settings.missionAllowFirestoreCatalog) {
            val catalogMission = loadMissionFromFirestore(topic, settings)
            if (catalogMission != null) {
                return catalogMission
            }
        }

        return buildMission(topic)
    }

    private suspend fun loadMissionFromFirestore(topic: CipherTopic, settings: AdminAppSettings): CipherMission? {
        return try {
            val userId = auth.currentUser?.uid
            val savedState = if (userId != null) {
                runCatching {
                    db.collection("users").document(userId)
                        .collection("mission_states")
                        .document(topic.name.lowercase())
                        .get()
                        .await()
                        .toObject(CipherMissionState::class.java)
                }.getOrNull()
            } else {
                null
            }

            if (savedState != null) {
                completedMissionIdsByTopic[topic.name.lowercase()] = savedState.completedMissionIds.toMutableList()
            }

            val snapshot = db.collection("cipher_missions")
                .whereEqualTo("topic", topic.name)
                .whereEqualTo("isActive", true)
                .get()
                .await()

            val validMissions = snapshot.documents.mapNotNull { document ->
                val missionDoc = document.toObject(CipherMissionDocument::class.java) ?: return@mapNotNull null
                if (missionDoc.rounds.isEmpty()) return@mapNotNull null
                missionDoc.toMission(topic, settings)
            }

            if (validMissions.isEmpty()) return null

            val completedIds = completedMissionIdsByTopic[topic.name.lowercase()].orEmpty().toSet()
            val inProgressMission = savedState?.takeIf { !it.isCompleted }?.missionId
            val inProgressCandidate = inProgressMission?.let { missionId ->
                validMissions.firstOrNull { it.missionId == missionId }
            }
            if (inProgressCandidate != null) {
                return inProgressCandidate
            }

            val unseenMissions = validMissions.filterNot { it.missionId in completedIds }
            if (unseenMissions.isNotEmpty()) {
                return unseenMissions.random()
            }

            validMissions.random()
        } catch (e: Exception) {
            Log.w("CipherQuestViewModel", "Failed to load mission catalog from Firestore", e)
            null
        }
    }

    private fun CipherMissionDocument.toMission(topic: CipherTopic, settings: AdminAppSettings): CipherMission {
        val mappedRounds = rounds.mapNotNull { round ->
            round.toRound(topic)
        }

        val roundLimit = randomRoundLimit(settings, mappedRounds.size)

        return CipherMission(
            missionId = missionId.ifBlank { topic.name.lowercase() + "_catalog_mission" },
            topic = topic,
            title = title.ifBlank { defaultMissionTitle(topic) },
            summary = summary.ifBlank { "Decode hidden phrases and unlock the lesson." },
            rounds = mappedRounds.take(roundLimit),
            estimatedMinutes = estimatedMinutes.coerceAtLeast(1)
        )
    }

    private fun CipherRoundDocument.toRound(topic: CipherTopic): CipherRound? {
        if (answerPhrase.isBlank() || encodedPhrase.isBlank()) return null

        return CipherRound(
            roundId = roundId.ifBlank { title.lowercase().replace(" ", "_") },
            topic = topic,
            title = title.ifBlank { "Cipher Round" },
            encodedPhrase = encodedPhrase,
            answerPhrase = answerPhrase,
            clue = clue.ifBlank { "Decode the phrase." },
            lessonTip = lessonTip.ifBlank { "Good work." },
            character = CipherCharacter(
                characterId = character.characterId,
                displayName = character.displayName.ifBlank { characterName(character.characterId) },
                roleLabel = character.roleLabel.ifBlank { "Guide" },
                moodLabel = character.moodLabel.ifBlank { "Focused" },
                portraitSeed = character.portraitSeed.ifBlank { character.characterId }
            ),
            pointsValue = pointsValue.coerceAtLeast(1)
        )
    }

    private fun defaultMissionTitle(topic: CipherTopic): String {
        return when (topic) {
            CipherTopic.HEALTH -> "Health District Cipher Run"
            CipherTopic.WELLNESS -> "Wellness District Cipher Run"
            CipherTopic.CYBER -> "Cyber District Cipher Run"
        }
    }

    private fun randomRoundLimit(settings: AdminAppSettings, maxAvailable: Int): Int {
        val minRounds = settings.missionRoundCountMin.coerceAtLeast(1)
        val maxRounds = settings.missionRoundCountMax.coerceAtLeast(minRounds)
        val upper = maxAvailable.coerceAtMost(maxRounds)
        if (upper <= minRounds) return upper.coerceAtLeast(1)
        return Random.nextInt(minRounds, upper + 1)
    }

    private fun round(
        topic: CipherTopic,
        title: String,
        plainPhrase: String,
        clue: String,
        points: Int,
        lessonTip: String,
        debrief: String,
        characterId: String,
        roleLabel: String
    ): CipherRound {
        val shift = when (topic) {
            CipherTopic.HEALTH -> 3
            CipherTopic.WELLNESS -> 4
            CipherTopic.CYBER -> 5
        }
        return CipherRound(
            roundId = title.lowercase().replace(" ", "_") + "_" + plainPhrase.lowercase().replace(" ", "_"),
            topic = topic,
            title = title,
            encodedPhrase = caesarCipher(plainPhrase, shift),
            answerPhrase = plainPhrase,
            clue = clue,
            lessonTip = debrief,
            character = CipherCharacter(
                characterId = characterId,
                displayName = characterName(characterId),
                roleLabel = roleLabel,
                moodLabel = when (topic) {
                    CipherTopic.HEALTH -> "Calm"
                    CipherTopic.WELLNESS -> "Focused"
                    CipherTopic.CYBER -> "Alert"
                },
                portraitSeed = characterId
            ),
            pointsValue = points
        )
    }

    private fun characterName(characterId: String): String {
        return when (characterId) {
            "mentor_ella" -> "Ella"
            "nurse_ella" -> "Nurse Ella"
            "coach_musa" -> "Musa"
            "mentor_kai" -> "Kai"
            "analyst_nia" -> "Nia"
            else -> "Guide"
        }
    }

    private fun caesarCipher(text: String, shift: Int): String {
        val safeShift = ((shift % 26) + 26) % 26
        return text.map { ch ->
            when {
                ch in 'A'..'Z' -> (((ch.code - 'A'.code + safeShift) % 26) + 'A'.code).toChar()
                ch in 'a'..'z' -> (((ch.code - 'a'.code + safeShift) % 26) + 'a'.code).toChar()
                else -> ch
            }
        }.joinToString("")
    }

    private fun normalizeText(text: String): String {
        return text.trim().replace(Regex("\\s+"), " ").uppercase()
    }
}
