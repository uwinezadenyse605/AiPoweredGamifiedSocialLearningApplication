package com.data.ai.aiquizapp.data.model

data class User(
    val userId: String,
    val username: String,
    val email: String,
    val totalPoints: Int = 0,
    val currentLevel: Int = 1
)