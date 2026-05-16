package com.data.ai.aiquizapp.data.model

data class CipherMissionDocument(
    val missionId: String = "",
    val topic: String = "",
    val title: String = "",
    val summary: String = "",
    val estimatedMinutes: Int = 4,
    val isActive: Boolean = true,
    val rounds: List<CipherRoundDocument> = emptyList()
)

data class CipherRoundDocument(
    val roundId: String = "",
    val title: String = "",
    val encodedPhrase: String = "",
    val answerPhrase: String = "",
    val clue: String = "",
    val lessonTip: String = "",
    val pointsValue: Int = 10,
    val character: CipherCharacterDocument = CipherCharacterDocument()
)

data class CipherCharacterDocument(
    val characterId: String = "",
    val displayName: String = "",
    val roleLabel: String = "",
    val moodLabel: String = "",
    val portraitSeed: String = ""
)
