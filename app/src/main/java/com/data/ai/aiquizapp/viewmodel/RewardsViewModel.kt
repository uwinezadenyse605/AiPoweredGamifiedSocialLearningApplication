package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.data.model.Reward
import com.google.firebase.firestore.FieldPath
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.delay
import kotlinx.coroutines.tasks.await
import java.util.Locale

class RewardsViewModel : ViewModel() {

    private data class RewardProgress(
        val points: Int,
        val categoryPoints: Map<String, Int>,
        val completedMissionCount: Int,
    )

    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()
    private var pointsListener: ListenerRegistration? = null
    private var rewardsListener: ListenerRegistration? = null

    private val _rewards = MutableStateFlow<List<Reward>>(emptyList())
    val rewards: StateFlow<List<Reward>> = _rewards.asStateFlow()

    private val _userPoints = MutableStateFlow(0)
    val userPoints: StateFlow<Int> = _userPoints.asStateFlow()

    init {
        initializeRewardsIfNeeded()
        fetchRewardsFromFirestore()
        listenToUserPoints()
        viewModelScope.launch {
            delay(500)
            refreshRewardState(_rewards.value)
        }
    }

    private fun initializeRewardsIfNeeded() {
        viewModelScope.launch {
            try {
                val rewardsSnapshot = db.collection("rewards").get().await()

                val shouldReinitialize = rewardsSnapshot.size() < 12 || 
                    rewardsSnapshot.toObjects(Reward::class.java).any { it.title.contains("Test Data") || it.title.contains("Quiz") }
                
                if (shouldReinitialize) {
                    Log.d("RewardsViewModel", "Reinitializing rewards collection (found ${rewardsSnapshot.size()} rewards, stale=${rewardsSnapshot.toObjects(Reward::class.java).any { it.title.contains("Test Data") }}")

                    val batchDelete = db.batch()
                    rewardsSnapshot.documents.forEach { doc -> batchDelete.delete(doc.reference) }
                    batchDelete.commit().await()

                    val defaultRewards = listOf(
                        Reward("1", "First Blood", "Complete your very first mission", false, 5, "General"),
                        Reward("2", "Mission Novice", "Complete 5 missions", false, 50, "General"),
                        Reward("3", "Frequent Flyer", "Complete 20 missions", false, 200, "General"),

                        Reward("4", "Rising Star", "Reach 100 Total Points", false, 100, "Milestone"),
                        Reward("5", "Cyber Ninja", "Reach 300 Total Points", false, 300, "Milestone"),
                        Reward("6", "Knowledge Seeker", "Reach 750 Total Points", false, 750, "Milestone"),
                        Reward("7", "AI Scholar", "Reach 1500 Total Points", false, 1500, "Milestone"),
                        Reward("8", "Grandmaster", "Reach 5000 Total Points", false, 5000, "Milestone"),

                        Reward("9", "Health Guru", "Earn 500 points in Wellness", false, 500, "Mastery"),
                        Reward("10", "Cyber Protector", "Earn 500 points in Cyber-crime", false, 500, "Mastery"),
                        Reward("11", "Finance Wiz", "Earn 500 points in Finance", false, 500, "Mastery"),

                        Reward("12", "Perfect Score", "Get a 100% on any mission", false, 0, "Special")
                    )
                    
                    val batch = db.batch()
                    defaultRewards.forEach { reward ->
                        val docRef = db.collection("rewards").document(reward.rewardId)
                        batch.set(docRef, reward)
                    }
                    batch.commit().await()
                    Log.d("RewardsViewModel", "Rewards reinitialized successfully.")
                }
            } catch (e: Exception) {
                Log.e("RewardsViewModel", "Error initializing rewards", e)
            }
        }
    }

    private fun fetchRewardsFromFirestore() {
        rewardsListener = db.collection("rewards")
            .orderBy("pointsToUnlock")
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("RewardsViewModel", "Failed to listen for rewards", error)
                    return@addSnapshotListener
                }

                if (snapshot != null) {
                    val rewardsList = snapshot.toObjects(Reward::class.java)
                    refreshRewardState(rewardsList)
                }
            }
    }

    private fun listenToUserPoints() {
        val userId = auth.currentUser?.uid ?: return

        pointsListener = db.collection("users").document(userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("RewardsViewModel", "Failed to listen for points", error)
                    return@addSnapshotListener
                }

                val points = snapshot?.getLong("totalPoints")?.toInt() ?: 0
                _userPoints.value = points

                refreshRewardState(_rewards.value)
            }
    }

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

        val healthLegacy = readLegacyPoints("Health", "health")
        val healthDotted = readCurrentPoints("Health", "health")
        val wellnessLegacy = readLegacyPoints("Wellness", "wellness")
        val wellnessDotted = readCurrentPoints("Wellness", "wellness")
        val cyberLegacy = readLegacyPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime")
        val cyberDotted = readCurrentPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime")

        Log.d("RewardsViewModel", "Category Points: Health=$healthLegacy+$healthDotted, Wellness=$wellnessLegacy+$wellnessDotted, Cyber=$cyberLegacy+$cyberDotted")

        return mapOf(
            "Health" to (healthLegacy + healthDotted),
            "Wellness" to (wellnessLegacy + wellnessDotted),
            "Cyber-crime" to (cyberLegacy + cyberDotted),
        )
    }

    private suspend fun loadRewardProgress(): RewardProgress? {
        val userId = auth.currentUser?.uid ?: return null
        return try {
            val userSnapshot = db.collection("users").document(userId).get().await()
            val points = userSnapshot.getLong("totalPoints")?.toInt() ?: 0
            val categoryPoints = parseCategoryPoints(userSnapshot)
            val missionStatesSnapshot = db.collection("users").document(userId)
                .collection("mission_states")
                .get()
                .await()

            val completedMissionIds = missionStatesSnapshot.documents
                .flatMap { document ->
                    val ids = document.get("completedMissionIds") as? List<*>
                    ids.orEmpty().filterIsInstance<String>()
                }

            val progress = RewardProgress(
                points = points,
                categoryPoints = categoryPoints,
                completedMissionCount = completedMissionIds.size,
            )
            Log.d("RewardsViewModel", "RewardProgress loaded: totalPoints=$points, missions=${completedMissionIds.size}")
            progress
        } catch (e: Exception) {
            Log.w("RewardsViewModel", "Failed to load reward progress", e)
            null
        }
    }

    private fun qualifiesForReward(reward: Reward, progress: RewardProgress): Boolean {
        val normalizedTitle = reward.title.lowercase(Locale.ROOT)
        val normalizedDescription = reward.description.lowercase(Locale.ROOT)
        val normalizedCategory = reward.category.lowercase(Locale.ROOT)

        Log.d("RewardsViewModel", "Checking reward: id=${reward.rewardId}, title=${reward.title}, category=$normalizedCategory, pointsToUnlock=${reward.pointsToUnlock}")

        return when {
            isMissionCountReward(normalizedCategory, normalizedTitle, normalizedDescription) -> {
                val requiredMissions = extractFirstInt(normalizedDescription)
                    ?: extractFirstInt(normalizedTitle)
                    ?: if (normalizedDescription.contains("first") || normalizedTitle.contains("first")) 1 else reward.pointsToUnlock
                val qualifies = progress.completedMissionCount >= requiredMissions
                Log.d(
                    "RewardsViewModel",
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
                    "RewardsViewModel",
                    "Category reward ${reward.rewardId} (${reward.title}): category=$categoryKey, points=$currentPoints, required=$requiredPoints, qualifies=$qualifies"
                )
                qualifies
            }

            else -> {
                val qualifies = progress.points >= reward.pointsToUnlock
                Log.d(
                    "RewardsViewModel",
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

    private fun updateUnlockStatus(progress: RewardProgress, currentRewards: List<Reward>) {
        if (currentRewards.isEmpty()) return

        val updatedRewards = currentRewards.map { reward ->
            val qualifies = qualifiesForReward(reward, progress)
            Log.d("RewardsViewModel", "Reward ${reward.rewardId} (${reward.title}): qualifies=$qualifies, unlock=${reward.pointsToUnlock}")
            reward.copy(isUnlocked = qualifies)
        }
        _rewards.value = updatedRewards
    }

    private fun refreshRewardState(currentRewards: List<Reward>) {
        viewModelScope.launch {
            val progress = loadRewardProgress()
            if (progress == null) {
                Log.e("RewardsViewModel", "Failed to load reward progress - rewards will not update")
                return@launch
            }
            Log.d("RewardsViewModel", "Loaded progress: points=${progress.points}, categories=${progress.categoryPoints}")
            updateUnlockStatus(progress, currentRewards)
            syncMissingRewardUnlockRecords(progress, currentRewards)
        }
    }

    private suspend fun syncMissingRewardUnlockRecords(progress: RewardProgress, currentRewards: List<Reward>) {
        val userId = auth.currentUser?.uid ?: return
        if (currentRewards.isEmpty()) return

        try {
            val unlockCollection = db.collection("users").document(userId).collection("reward_unlocks")
            val existingUnlockIds = unlockCollection.get().await().documents.map { it.id }.toSet()
            val batch = db.batch()
            var hasChanges = false

            currentRewards.forEach { reward ->
                if (reward.rewardId in existingUnlockIds) return@forEach
                if (!qualifiesForReward(reward, progress)) return@forEach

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
                        "source" to "lazy_sync",
                    ),
                )
                hasChanges = true
            }

            if (hasChanges) {
                batch.commit().await()
            }
        } catch (e: Exception) {
            Log.w("RewardsViewModel", "Failed to sync reward unlock records", e)
        }
    }

    override fun onCleared() {
        super.onCleared()
        pointsListener?.remove()
        rewardsListener?.remove()
    }
}
