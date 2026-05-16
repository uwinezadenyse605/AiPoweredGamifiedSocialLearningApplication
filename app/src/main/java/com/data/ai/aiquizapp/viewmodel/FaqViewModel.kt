package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.data.model.FaqQuestion
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuth.AuthStateListener
import com.google.firebase.Timestamp
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class FaqViewModel : ViewModel() {
    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()
    private var faqListener: ListenerRegistration? = null
    private var authListener: AuthStateListener? = null

    private val _faqQuestions = MutableStateFlow<List<FaqQuestion>>(emptyList())
    val faqQuestions: StateFlow<List<FaqQuestion>> = _faqQuestions.asStateFlow()

    private val _questionInput = MutableStateFlow("")
    val questionInput: StateFlow<String> = _questionInput.asStateFlow()

    private val _isSubmitting = MutableStateFlow(false)
    val isSubmitting: StateFlow<Boolean> = _isSubmitting.asStateFlow()

    private val _message = MutableStateFlow<String?>(null)
    val message: StateFlow<String?> = _message.asStateFlow()

    init {
        authListener = AuthStateListener { firebaseAuth ->
            val userId = firebaseAuth.currentUser?.uid
            if (userId == null) {
                faqListener?.remove()
                faqListener = null
                _faqQuestions.value = emptyList()
                return@AuthStateListener
            }

            listenToFaqs(userId)
        }

        auth.addAuthStateListener(authListener!!)

        auth.currentUser?.uid?.let { userId ->
            listenToFaqs(userId)
        }
    }

    private fun listenToFaqs(userId: String) {
        faqListener?.remove()
        faqListener = db.collection("faqs")
            .whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.e("FaqViewModel", "Failed to listen for FAQs", error)
                    return@addSnapshotListener
                }

                val questions = snapshot?.documents.orEmpty()
                    .mapNotNull { doc -> mapFaqQuestion(doc) }
                    .sortedWith(
                        compareByDescending<FaqQuestion> { it.isAnswered }
                            .thenByDescending { it.createdAtLong }
                    )

                _faqQuestions.value = questions
            }
    }

    private fun mapFaqQuestion(doc: DocumentSnapshot): FaqQuestion? {
        val data = doc.data ?: return null
        val createdAt = data["createdAt"] ?: System.currentTimeMillis()
        val answeredAt = data["answeredAt"]

        return FaqQuestion(
            faqId = doc.id,
            userId = data["userId"] as? String ?: "",
            userName = data["userName"] as? String ?: "",
            userEmail = data["userEmail"] as? String ?: "",
            question = data["question"] as? String ?: "",
            answer = data["answer"] as? String ?: "",
            isAnswered = when (val value = data["isAnswered"] ?: data["answered"]) {
                is Boolean -> value
                else -> false
            },
            isFlagged = when (val value = data["isFlagged"] ?: data["flagged"]) {
                is Boolean -> value
                else -> false
            },
            createdAt = when (createdAt) {
                is Long -> createdAt
                is Int -> createdAt.toLong()
                is Timestamp -> createdAt.toDate().time
                else -> System.currentTimeMillis()
            },
            answeredAt = when (answeredAt) {
                null -> 0L
                is Long -> answeredAt
                is Int -> answeredAt.toLong()
                is Timestamp -> answeredAt.toDate().time
                else -> 0L
            }
        )
    }

    fun onQuestionChanged(value: String) {
        _questionInput.value = value
    }

    fun submitQuestion() {
        val user = auth.currentUser ?: run {
            _message.value = "Please sign in again before submitting a question."
            return
        }

        val questionText = _questionInput.value.trim()
        if (questionText.isBlank()) {
            _message.value = "Type a question before submitting."
            return
        }

        _isSubmitting.value = true

        viewModelScope.launch {
            try {
                val userDoc = db.collection("users").document(user.uid).get().await()
                val resolvedUserName = userDoc.getString("username")
                    ?.takeIf { it.isNotBlank() }
                    ?: userDoc.getString("fullName")?.takeIf { it.isNotBlank() }
                    ?: user.displayName.orEmpty()

                val documentRef = db.collection("faqs").document()
                val faqData = mapOf(
                    "faqId" to documentRef.id,
                    "userId" to user.uid,
                    "userName" to resolvedUserName,
                    "userEmail" to user.email.orEmpty(),
                    "question" to questionText,
                    "answer" to "",
                    "isAnswered" to false,
                    "isFlagged" to false,
                    "createdAt" to System.currentTimeMillis(),
                    "answeredAt" to null
                )

                documentRef.set(faqData)
                    .addOnSuccessListener {
                        _questionInput.value = ""
                        _message.value = "Question submitted successfully."
                        _isSubmitting.value = false
                    }
                    .addOnFailureListener { error ->
                        Log.e("FaqViewModel", "Failed to save question", error)
                        _message.value = "Unable to submit your question right now."
                        _isSubmitting.value = false
                    }
            } catch (e: Exception) {
                Log.e("FaqViewModel", "Unexpected FAQ submit error", e)
                _message.value = "Unable to submit your question right now."
                _isSubmitting.value = false
            }
        }
    }

    fun clearMessage() {
        _message.value = null
    }

    override fun onCleared() {
        super.onCleared()
        faqListener?.remove()
        authListener?.let { auth.removeAuthStateListener(it) }
    }
}
