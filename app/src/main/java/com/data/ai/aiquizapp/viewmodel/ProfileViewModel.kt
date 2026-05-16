package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.BuildConfig
import com.data.ai.aiquizapp.data.remote.ImgbbRetrofitInstance
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
data class UserProfile(
    val username: String = "",
    val fullName: String = "",
    val email: String = "",
    val gender: String = "",
    val dob: String = "",
    val phoneNumber: String = "",
    val profileImageUrl: String = "",
    val totalPoints: Long = 0,
    val rank: String = "Novice"
)

data class RankThreshold(
    val name: String = "",
    val minPoints: Long = 0
)

class ProfileViewModel : ViewModel() {
    private val imgbbApiKey = BuildConfig.IMGBB_API_KEY
    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()
    private var profileListener: ListenerRegistration? = null

    private val _userProfile = MutableStateFlow(UserProfile())
    val userProfile: StateFlow<UserProfile> = _userProfile.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _saveStatus = MutableStateFlow<String?>(null)
    val saveStatus: StateFlow<String?> = _saveStatus.asStateFlow()

    private val _ranks = MutableStateFlow<List<RankThreshold>>(emptyList())

    init {
        initializeRanksIfNeeded()
        fetchRanks()
        startListeningToProfile()
    }

    private fun initializeRanksIfNeeded() {
        viewModelScope.launch {
            try {
                val ranksSnapshot = db.collection("ranks").get().await()
                if (ranksSnapshot.isEmpty) {
                    Log.d("ProfileVM", "Initializing ranks in database...")
                    val defaultRanks = listOf(
                        RankThreshold("Grandmaster", 5000),
                        RankThreshold("Expert", 2500),
                        RankThreshold("Scholar", 1000),
                        RankThreshold("Apprentice", 500),
                        RankThreshold("Novice", 0)
                    )
                    
                    val batch = db.batch()
                    defaultRanks.forEach { rank ->
                        val docRef = db.collection("ranks").document()
                        batch.set(docRef, rank)
                    }
                    batch.commit().await()
                }
            } catch (e: Exception) {
                Log.e("ProfileVM", "Error initializing ranks", e)
            }
        }
    }

    private fun fetchRanks() {
        db.collection("ranks")
            .orderBy("minPoints", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, e ->
                if (e != null) {
                    Log.e("ProfileVM", "Listen to ranks failed", e)
                    return@addSnapshotListener
                }
                if (snapshot != null) {
                    _ranks.value = snapshot.toObjects(RankThreshold::class.java)
                    // Re-calculate rank if profile is already loaded
                    val currentPoints = _userProfile.value.totalPoints
                    _userProfile.value = _userProfile.value.copy(rank = calculateRank(currentPoints))
                }
            }
    }

    private fun startListeningToProfile() {
        val userId = auth.currentUser?.uid ?: return
        val userEmail = auth.currentUser?.email ?: ""

        profileListener = db.collection("users").document(userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("ProfileVM", "Listen failed", error)
                    return@addSnapshotListener
                }

                if (snapshot != null && snapshot.exists()) {
                    val points = snapshot.getLong("totalPoints") ?: 0
                    mirrorLeaderboard(userId, snapshot, points)
                    _userProfile.value = UserProfile(
                        username = snapshot.getString("username") ?: "",
                        fullName = snapshot.getString("fullName") ?: "",
                        email = snapshot.getString("email") ?: userEmail,
                        gender = snapshot.getString("gender") ?: "",
                        dob = snapshot.getString("dob") ?: "",
                        phoneNumber = snapshot.getString("phoneNumber") ?: "",
                        profileImageUrl = snapshot.getString("profileImageUrl") ?: "",
                        totalPoints = points,
                        rank = calculateRank(points)
                    )
                } else {
                    _userProfile.value = _userProfile.value.copy(email = userEmail)
                }
            }
    }

    private fun mirrorLeaderboard(userId: String, snapshot: com.google.firebase.firestore.DocumentSnapshot, points: Long) {
        viewModelScope.launch {
            try {
                val leaderboardData = mapOf(
                    "userId" to userId,
                    "username" to (snapshot.getString("username") ?: _userProfile.value.username),
                    "fullName" to (snapshot.getString("fullName") ?: _userProfile.value.fullName),
                    "profilePictureUrl" to snapshot.getString("profileImageUrl"),
                    "totalPoints" to points,
                    "currentLevel" to ((points / 100).toInt() + 1),
                    "updatedAt" to com.google.firebase.firestore.FieldValue.serverTimestamp()
                )

                db.collection("leaderboard")
                    .document(userId)
                    .set(leaderboardData, SetOptions.merge())
                    .await()
            } catch (e: Exception) {
                Log.w("ProfileVM", "Failed to mirror leaderboard profile", e)
            }
        }
    }

    private fun calculateRank(points: Long): String {
        val rankList = _ranks.value
        if (rankList.isEmpty()) return "Novice"

        return rankList.firstOrNull { points >= it.minPoints }?.name ?: "Novice"
    }

    fun saveProfile(
        username: String,
        fullName: String,
        dob: String,
        phone: String,
        gender: String,
        base64Image: String?
    ) {
        val userId = auth.currentUser?.uid ?: return
        _isLoading.value = true

        viewModelScope.launch {
            try {
                var finalImageUrl = _userProfile.value.profileImageUrl

                if (!base64Image.isNullOrEmpty()) {
                    val response = ImgbbRetrofitInstance.api.uploadImage(
                        apiKey = imgbbApiKey,
                        base64Image = base64Image
                    )

                    if (response.isSuccessful) {
                        finalImageUrl = response.body()?.data?.url ?: finalImageUrl
                    } else {
                        Log.e("ProfileVM", "ImgBB Error: ${response.code()}")
                    }
                }

                val profileData = mutableMapOf(
                    "username" to username,
                    "fullName" to fullName,
                    "dob" to dob,
                    "phoneNumber" to phone,
                    "profileImageUrl" to finalImageUrl
                )

                if (_userProfile.value.gender.isEmpty() && gender.isNotEmpty()) {
                    profileData["gender"] = gender
                }

                db.collection("users").document(userId)
                    .set(profileData, SetOptions.merge())
                    .addOnSuccessListener {
                        viewModelScope.launch {
                            try {
                                val leaderboardData = mapOf(
                                    "userId" to userId,
                                    "username" to username,
                                    "fullName" to fullName,
                                    "profilePictureUrl" to finalImageUrl,
                                    "updatedAt" to com.google.firebase.firestore.FieldValue.serverTimestamp()
                                )

                                db.collection("leaderboard")
                                    .document(userId)
                                    .set(leaderboardData, SetOptions.merge())
                                    .await()
                            } catch (e: Exception) {
                                Log.w("ProfileVM", "Failed to sync leaderboard profile after save", e)
                            }
                        }
                        _saveStatus.value = "SUCCESS: Profile updated successfully!"
                        _isLoading.value = false
                    }
                    .addOnFailureListener {
                        _saveStatus.value = "Failed to save profile."
                        _isLoading.value = false
                    }

            } catch (e: Exception) {
                Log.e("ProfileVM", "Error saving profile", e)
                _saveStatus.value = "Network error occurred."
                _isLoading.value = false
            }
        }
    }

    fun clearStatus() {
        _saveStatus.value = null
    }

    fun logout() {
        auth.signOut()
    }

    override fun onCleared() {
        super.onCleared()
        profileListener?.remove()
    }
}
