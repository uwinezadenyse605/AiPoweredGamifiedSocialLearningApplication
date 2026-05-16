package com.data.ai.aiquizapp.data.model

data class FaqQuestion(
    val faqId: String = "",
    val userId: String = "",
    val userName: String = "",
    val userEmail: String = "",
    val question: String = "",
    val answer: String = "",
    val isAnswered: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    val answeredAt: Long = 0L,
    val isFlagged: Boolean = false
) {
    val createdAtLong: Long
        get() = createdAt
}
