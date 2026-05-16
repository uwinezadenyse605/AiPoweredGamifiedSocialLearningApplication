package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldPath
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import com.google.firebase.firestore.Query
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class HomeViewModel : ViewModel() {

    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()

    private var userListener: ListenerRegistration? = null
    private var authStateListener: FirebaseAuth.AuthStateListener? = null
    private var expirySettingsListener: ListenerRegistration? = null

    private val _userName = MutableStateFlow("Learner")
    val userName: StateFlow<String> = _userName.asStateFlow()

    private val _totalPoints = MutableStateFlow(0)
    val totalPoints: StateFlow<Int> = _totalPoints.asStateFlow()

    private val _userRank = MutableStateFlow<Int?>(null)
    val userRank: StateFlow<Int?> = _userRank.asStateFlow()
    
    private val _categoryPoints = MutableStateFlow<Map<String, Int>>(emptyMap())
    val categoryPoints: StateFlow<Map<String, Int>> = _categoryPoints.asStateFlow()

    private val _profileImageUrl = MutableStateFlow<String?>(null)
    val profileImageUrl: StateFlow<String?> = _profileImageUrl.asStateFlow()

    private val _expiryEnabled = MutableStateFlow(false)
    val expiryEnabled: StateFlow<Boolean> = _expiryEnabled.asStateFlow()

    private val _expiryAt = MutableStateFlow(0L)
    val expiryAt: StateFlow<Long> = _expiryAt.asStateFlow()

    init {
        Log.d("HomeViewModel", "Initializing HomeViewModel instance: ${this.hashCode()}")
        loadUserData()
        observeExpirySettings()
    }

    private fun observeExpirySettings() {
        expirySettingsListener?.remove()
        expirySettingsListener = db.collection("admin").document("settings")
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.w("HomeViewModel", "Failed to observe expiry settings", error)
                    return@addSnapshotListener
                }

                val data = snapshot?.data
                val enabled = data?.get("appExpiryEnabled") as? Boolean ?: false
                val at = when (val raw = data?.get("appExpiryAt")) {
                    is Long -> raw
                    is Int -> raw.toLong()
                    else -> 0L
                }

                _expiryEnabled.value = enabled
                _expiryAt.value = at
            }
    }

    private fun loadUserData() {
        userListener?.remove()
        userListener = null

        val currentUser = auth.currentUser
        if (currentUser == null) {
            Log.w("HomeViewModel", "No current user found in FirebaseAuth during loadUserData")
            // FirebaseAuth can still be restoring user state on cold start.
            if (authStateListener == null) {
                authStateListener = FirebaseAuth.AuthStateListener { firebaseAuth ->
                    if (firebaseAuth.currentUser != null) {
                        Log.d("HomeViewModel", "Auth state changed: user is now available, reloading data")
                        loadUserData()
                    }
                }
                auth.addAuthStateListener(authStateListener!!)
            }
            return
        }

        authStateListener?.let { auth.removeAuthStateListener(it) }
        authStateListener = null

        Log.d("HomeViewModel", "Attaching Firestore listener for user: ${currentUser.uid}")
        _userName.value = currentUser.displayName ?: "Learner"

        userListener = db.collection("users").document(currentUser.uid)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("HomeViewModel", "Firestore listen failed.", error)
                    return@addSnapshotListener
                }

                if (snapshot != null && snapshot.exists()) {
                    Log.d("HomeViewModel", "User snapshot received for ${currentUser.uid}")

                    val firestoreName = snapshot.getString("username")
                    if (!firestoreName.isNullOrEmpty()) {
                        _userName.value = firestoreName
                    }

                    val points = snapshot.getLong("totalPoints")?.toInt() ?: 0
                    _totalPoints.value = points

                    _categoryPoints.value = mergeCategoryPoints(snapshot)

                    _profileImageUrl.value = snapshot.getString("profileImageUrl")
                    
                    Log.d("HomeViewModel", "Data updated: Points=${_totalPoints.value}, Categories=${_categoryPoints.value}")

                    mirrorLeaderboard(currentUser.uid, snapshot, points)

                    calculateGlobalRank(points)
                } else {
                    Log.i("HomeViewModel", "User document does not exist in Firestore yet.")
                    _totalPoints.value = 0
                    _categoryPoints.value = emptyMap()
                    _profileImageUrl.value = null
                    calculateGlobalRank(0)
                }
            }
    }

    private fun mergeCategoryPoints(snapshot: DocumentSnapshot): Map<String, Int> {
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

        val health = readLegacyPoints("Health", "health") + readCurrentPoints("Health", "health")
        val wellness = readLegacyPoints("Wellness", "wellness") + readCurrentPoints("Wellness", "wellness")
        val cyber = readLegacyPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime") +
            readCurrentPoints("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime")

        return buildMap {
            put("Health", health)
            put("Wellness", wellness)
            put("Cyber-crime", cyber)
        }
    }

    private fun mirrorLeaderboard(userId: String, snapshot: DocumentSnapshot, totalPoints: Int) {
        viewModelScope.launch {
            try {
                val totalPointsLong = totalPoints.toLong()
                val leaderboardData = mapOf(
                    "userId" to userId,
                    "username" to (snapshot.getString("username") ?: _userName.value),
                    "fullName" to (snapshot.getString("fullName") ?: snapshot.getString("username") ?: _userName.value),
                    "profilePictureUrl" to snapshot.getString("profileImageUrl"),
                    "totalPoints" to totalPointsLong,
                    "currentLevel" to ((totalPointsLong / 100L).toInt() + 1),
                    "updatedAt" to com.google.firebase.firestore.FieldValue.serverTimestamp()
                )

                db.collection("leaderboard")
                    .document(userId)
                    .set(leaderboardData, SetOptions.merge())
                    .await()
            } catch (e: Exception) {
                Log.w("HomeViewModel", "Failed to mirror leaderboard entry", e)
            }
        }
    }

    private fun calculateGlobalRank(myPoints: Int) {
        if (myPoints <= 0) {
            _userRank.value = null
            return
        }

        Log.d("HomeViewModel", "Calculating rank for points: $myPoints")
        db.collection("leaderboard")
            .whereGreaterThan("totalPoints", myPoints)
            .get()
            .addOnSuccessListener { querySnapshot ->
                val rank = querySnapshot.size() + 1
                _userRank.value = rank
                Log.d("HomeViewModel", "Rank calculated: #$rank")
            }
            .addOnFailureListener { e ->
                Log.e("HomeViewModel", "Error calculating rank", e)
                _userRank.value = null
            }
    }

    override fun onCleared() {
        super.onCleared()
        Log.d("HomeViewModel", "HomeViewModel instance ${this.hashCode()} cleared, removing listener")
        userListener?.remove()
        expirySettingsListener?.remove()
        authStateListener?.let { auth.removeAuthStateListener(it) }
        authStateListener = null
    }
}
