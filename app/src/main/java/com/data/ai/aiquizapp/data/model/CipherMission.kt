package com.data.ai.aiquizapp.data.model

enum class CipherTopic(val displayName: String, val accentColor: Long) {
    HEALTH("Health", 0xFFEF4444),
    WELLNESS("Wellness", 0xFF10B981),
    CYBER("Cyber", 0xFF3B82F6)
}

data class CipherCharacter(
    val characterId: String = "",
    val displayName: String = "",
    val roleLabel: String = "",
    val moodLabel: String = "",
    val portraitSeed: String = ""
)

data class CipherRound(
    val roundId: String = "",
    val topic: CipherTopic = CipherTopic.CYBER,
    val title: String = "",
    val encodedPhrase: String = "",
    val answerPhrase: String = "",
    val clue: String = "",
    val lessonTip: String = "",
    val character: CipherCharacter = CipherCharacter(),
    val pointsValue: Int = 10
)

data class CipherMission(
    val missionId: String = "",
    val topic: CipherTopic = CipherTopic.CYBER,
    val title: String = "",
    val summary: String = "",
    val rounds: List<CipherRound> = emptyList(),
    val estimatedMinutes: Int = 4
)
