package com.data.ai.aiquizapp.data

import android.util.Log
import com.data.ai.aiquizapp.data.model.CipherMissionDocument
import com.data.ai.aiquizapp.data.model.CipherMissionState
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.tasks.await

class MissionRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance(),
    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
) {

    suspend fun listActiveMissionDocs(topic: String): List<CipherMissionDocument> {
        return try {
            val snapshot = db.collection("cipher_missions")
                .whereEqualTo("topic", topic)
                .whereEqualTo("isActive", true)
                .get()
                .await()

            snapshot.documents.mapNotNull { it.toObject(CipherMissionDocument::class.java) }
        } catch (e: Exception) {
            Log.w("MissionRepository", "Failed to list active missions", e)
            emptyList()
        }
    }

    suspend fun getSavedStateForTopic(topicKey: String): CipherMissionState? {
        val userId = auth.currentUser?.uid ?: return null
        return try {
            db.collection("users").document(userId)
                .collection("mission_states")
                .document(topicKey)
                .get()
                .await()
                .toObject(CipherMissionState::class.java)
        } catch (e: Exception) {
            Log.w("MissionRepository", "Failed to fetch saved mission state", e)
            null
        }
    }

    suspend fun archiveQuizStateIfPresent(topicKey: String): Boolean {
        val userId = auth.currentUser?.uid ?: return false
        return try {
            val quizDocRef = db.collection("users").document(userId)
                .collection("quiz_states").document(topicKey)

            val snapshot = quizDocRef.get().await()
            if (!snapshot.exists()) return false

            val archiveRef = db.collection("users").document(userId)
                .collection("migrations").document("quiz_states_${topicKey}")

            val payload = snapshot.data ?: mapOf("raw" to "")
            val archive = mapOf(
                "topic" to topicKey,
                "archivedAt" to System.currentTimeMillis(),
                "payload" to payload
            )

            archiveRef.set(archive, SetOptions.merge()).await()
            true
        } catch (e: Exception) {
            Log.w("MissionRepository", "Failed to archive quiz state", e)
            false
        }
    }

    suspend fun saveMissionState(topicKey: String, state: CipherMissionState) {
        val userId = auth.currentUser?.uid ?: return
        try {
            db.collection("users").document(userId)
                .collection("mission_states")
                .document(topicKey)
                .set(state, SetOptions.merge())
                .await()
        } catch (e: Exception) {
            Log.w("MissionRepository", "Failed to save mission state", e)
        }
    }

    suspend fun markMissionCompleted(topicKey: String, state: CipherMissionState) {
        val userId = auth.currentUser?.uid ?: return
        try {
            db.collection("users").document(userId)
                .collection("mission_states")
                .document(topicKey)
                .set(state, SetOptions.merge())
                .await()
        } catch (e: Exception) {
            Log.w("MissionRepository", "Failed to mark mission completed", e)
        }
    }

    // TODO: Implement AI generation via backend/admin-side or GCP generative API.
    suspend fun generateMissionWithAi(topic: String): CipherMissionDocument? {
        return null
    }

    fun fallbackMissionForTopic(topic: String): CipherMissionDocument {
        return CipherMissionDocument(
            missionId = "${topic.lowercase()}_fallback_1",
            topic = topic,
            title = "${topic.replaceFirstChar { it.uppercase() }} Fallback Mission",
            summary = "A fallback mission generated locally.",
            estimatedMinutes = 3,
            isActive = true,
            rounds = emptyList()
        )
    }
}
