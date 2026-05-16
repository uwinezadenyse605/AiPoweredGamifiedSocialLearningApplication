package com.data.ai.aiquizapp.data.remote

data class GenerateContentRequest(
    val contents: List<Content>
)

data class Content(
    val parts: List<Part>,
    val role: String? = null
)

data class Part(
    val text: String
)

data class GenerateContentResponse(
    val candidates: List<Candidate>?
)

data class Candidate(
    val content: Content
)