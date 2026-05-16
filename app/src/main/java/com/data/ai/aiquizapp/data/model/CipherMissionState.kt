package com.data.ai.aiquizapp.data.model

data class CipherMissionState(
    val topic: String = "",
    val missionId: String = "",
    val completedMissionIds: List<String> = emptyList(),
    val isCompleted: Boolean = false,
    val currentRoundIndex: Int = 0,
    val score: Int = 0,
    val streak: Int = 0,
    val hintsUsed: Int = 0,
    val answerInput: String = "",
    val showHint: Boolean = false,
    val correctRounds: Int = 0,
    val updatedAtEpochMs: Long = 0L
)
