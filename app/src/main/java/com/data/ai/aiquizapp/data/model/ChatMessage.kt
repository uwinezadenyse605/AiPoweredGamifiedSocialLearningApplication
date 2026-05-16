package com.data.ai.aiquizapp.data.model

data class ChatMessage(
    val messageId: String,
    val text: String,
    val isFromUser: Boolean,
    val timestamp: Long = System.currentTimeMillis()
)