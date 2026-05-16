package com.data.ai.aiquizapp.data.model

data class Reward(
    val rewardId: String = "",
    val title: String = "",
    val description: String = "",
    val isUnlocked: Boolean = false,
    val pointsToUnlock: Int = 0,
    val category: String = "General"
)