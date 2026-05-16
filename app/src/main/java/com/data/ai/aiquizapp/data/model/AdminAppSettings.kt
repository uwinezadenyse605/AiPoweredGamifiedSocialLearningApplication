package com.data.ai.aiquizapp.data.model

data class AdminAppSettings(
    val quizAllowAiGeneration: Boolean = true,
    val quizIncludePriorityQuestions: Boolean = true,
    val quizQuestionCountMin: Int = 5,
    val quizQuestionCountMax: Int = 10,
    val missionModeEnabled: Boolean = true,
    val missionAllowFirestoreCatalog: Boolean = true,
    val missionRoundCountMin: Int = 3,
    val missionRoundCountMax: Int = 5,
    val newsMode: String = "hybrid",
    val newsMaxArticles: Int = 20,
    val notificationsEnabled: Boolean = true,
    val notificationTitle: String = "Daily Challenge!",
    val notificationBody: String = "Your custom cipher mission is ready. Come and earn some points!",
    val appExpiryEnabled: Boolean = false,
    val appExpiryAt: Long = 0L
)