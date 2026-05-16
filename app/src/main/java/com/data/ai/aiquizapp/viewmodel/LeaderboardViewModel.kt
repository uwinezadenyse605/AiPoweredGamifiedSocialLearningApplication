package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class LeaderboardUser(
    val userId: String,
    val username: String,
    val fullName: String,
    val profilePictureUrl: String?,
    val totalPoints: Int,
    val currentLevel: Int
)

class LeaderboardViewModel : ViewModel() {

    private val db = FirebaseFirestore.getInstance()

    private val _topUsers = MutableStateFlow<List<LeaderboardUser>>(emptyList())
    val topUsers: StateFlow<List<LeaderboardUser>> = _topUsers.asStateFlow()

    private val _isLoading = MutableStateFlow(true)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    init {
        fetchLeaderboard()
    }

    private fun fetchLeaderboard() {
        db.collection("leaderboard")
            .orderBy("totalPoints", Query.Direction.DESCENDING)
            .limit(50)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("LeaderboardViewModel", "Listen failed.", error)
                    _isLoading.value = false
                    return@addSnapshotListener
                }

                if (snapshot != null) {
                    val usersList = snapshot.documents.mapNotNull { doc ->
                        val points = doc.getLong("totalPoints")?.toInt() ?: 0
                        val username = doc.getString("username") ?: "Anonymous"
                        val fullName = doc.getString("fullName") ?: username
                        val profilePictureUrl = doc.getString("profilePictureUrl") ?: doc.getString("profileImageUrl")
                        val currentLevel = doc.getLong("currentLevel")?.toInt() ?: ((points / 100) + 1)

                        LeaderboardUser(
                            userId = doc.id,
                            username = username,
                            fullName = fullName,
                            profilePictureUrl = profilePictureUrl,
                            totalPoints = points,
                            currentLevel = currentLevel
                        )
                    }
                    _topUsers.value = usersList
                }
                _isLoading.value = false
            }
    }
}
