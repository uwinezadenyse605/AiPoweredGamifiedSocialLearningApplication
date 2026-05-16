package com.data.ai.aiquizapp.data.model

data class QuizQuestion(
    val questionId: String = "",
    val topic: String = "",
    val prompt: String = "",
    val options: List<String> = emptyList(),
    val correctAnswerIndex: Int = 0,
    val pointsValue: Int = 10,
    val isPriority: Boolean = false
)
