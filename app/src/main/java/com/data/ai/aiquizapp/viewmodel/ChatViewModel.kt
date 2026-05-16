package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.BuildConfig
import com.data.ai.aiquizapp.data.model.ChatMessage
import com.data.ai.aiquizapp.data.remote.Content
import com.data.ai.aiquizapp.data.remote.GenerateContentRequest
import com.data.ai.aiquizapp.data.remote.Part
import com.data.ai.aiquizapp.data.remote.RetrofitInstance
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.util.UUID

class ChatViewModel : ViewModel() {

    private val API_KEY = BuildConfig.GEMINI_API_KEY
    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()

    private val _messages = MutableStateFlow<List<ChatMessage>>(emptyList())
    val messages: StateFlow<List<ChatMessage>> = _messages.asStateFlow()

    init {
        loadChatHistory()
    }

    private fun loadChatHistory() {
        val userId = auth.currentUser?.uid ?: return

        db.collection("users").document(userId).collection("chats")
            .orderBy("timestamp", Query.Direction.ASCENDING)
            .get()
            .addOnSuccessListener { snapshot ->
                if (snapshot.isEmpty) {
                    sendAiMessage("Muraho! I am your learning assistant. Ask me anything about Health, Wellness, or Cyber-crime!")
                } else {
                    val history = snapshot.documents.mapNotNull { doc ->
                        ChatMessage(
                            messageId = doc.getString("messageId") ?: "",
                            text = doc.getString("text") ?: "",
                            isFromUser = doc.getBoolean("fromUser") ?: doc.getBoolean("isFromUser") ?: false,
                            timestamp = doc.getLong("timestamp") ?: 0L
                        )
                    }
                    _messages.value = history
                }
            }
            .addOnFailureListener {
                Log.e("ChatViewModel", "Failed to load history", it)
            }
    }

    fun sendMessage(userText: String) {
        if (userText.isBlank()) return

        val userMsg = ChatMessage(UUID.randomUUID().toString(), userText.trim(), true)
        _messages.value += userMsg
        saveMessageToFirestore(userMsg)

        val typingId = UUID.randomUUID().toString()
        val typingMsg = ChatMessage(typingId, "Thinking...", false)
        _messages.value += typingMsg

        viewModelScope.launch {
            try {
                val chatHistory = _messages.value
                    .filter { it.messageId != typingId } 
                    .takeLast(10)
                    .map { msg ->
                        Content(
                            parts = listOf(Part(msg.text)),
                            role = if (msg.isFromUser) "user" else "model"
                        )
                    }.toMutableList()

                val systemInstruction = Content(
                    parts = listOf(Part("You are a helpful tutor for Rwandan youth. Keep answers short, engaging, and focused on health, wellness, or cyber-crime.")),
                    role = "user"
                )
                val systemAck = Content(parts = listOf(Part("Understood. I am ready to help.")), role = "model")

                chatHistory.add(0, systemAck)
                chatHistory.add(0, systemInstruction)

                val request = GenerateContentRequest(contents = chatHistory)

                val response = RetrofitInstance.api.generateContent(API_KEY, request)

                _messages.value = _messages.value.filter { it.messageId != typingId }

                if (response.isSuccessful) {
                    val aiText = response.body()?.candidates?.firstOrNull()?.content?.parts?.firstOrNull()?.text
                        ?: "I had a little trouble understanding that. Could you rephrase?"

                    sendAiMessage(aiText)
                } else {
                    sendAiMessage("Oops! API Error ${response.code()}. 🌐")
                }
            } catch (e: Exception) {
                _messages.value = _messages.value.filter { it.messageId != typingId }
                sendAiMessage("Network error. Please check your connection and try again!")
            }
        }
    }

    private fun sendAiMessage(text: String) {
        val aiMsg = ChatMessage(UUID.randomUUID().toString(), text, false)
        _messages.value += aiMsg
        saveMessageToFirestore(aiMsg)
    }

    private fun saveMessageToFirestore(message: ChatMessage) {
        val userId = auth.currentUser?.uid ?: return

        db.collection("users").document(userId)
            .collection("chats").document(message.messageId)
            .set(message)
            .addOnFailureListener { Log.e("ChatViewModel", "Failed to save message", it) }
    }
}
