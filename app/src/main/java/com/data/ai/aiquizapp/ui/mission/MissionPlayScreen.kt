package com.data.ai.aiquizapp.ui.mission

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.data.ai.aiquizapp.data.model.CipherRound
import com.data.ai.aiquizapp.data.model.Reward
import com.data.ai.aiquizapp.ui.mission.components.ChoiceDeck
import com.data.ai.aiquizapp.ui.mission.components.WordFeedbackState
import com.data.ai.aiquizapp.ui.mission.components.MissionHud
import com.data.ai.aiquizapp.ui.mission.components.ScenePanel
import com.data.ai.aiquizapp.viewmodel.CipherQuestViewModel
import kotlinx.coroutines.delay
import kotlin.random.Random

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MissionPlayScreen(
    topicName: String,
    viewModel: CipherQuestViewModel = viewModel(),
    onNavigateBack: () -> Unit = {},
    onFinish: (Int, List<Reward>) -> Unit = { _, _ -> }
) {
    val scrollState = rememberScrollState()
    LaunchedEffect(topicName) {
        viewModel.startMission(topicName)
    }

    val mission by viewModel.mission.collectAsState()
    val currentRoundIndex by viewModel.currentRoundIndex.collectAsState()
    val score by viewModel.score.collectAsState()
    val isLoading by viewModel.isLoading.collectAsState()
    val answerInput by viewModel.answerInput.collectAsState()
    val feedback by viewModel.feedbackMessage.collectAsState()
    val hintsUsed by viewModel.hintsUsed.collectAsState()
    val isFinished by viewModel.isFinished.collectAsState()
    val recentUnlockedRewards by viewModel.recentUnlockedRewards.collectAsState()
    val round = mission?.rounds?.getOrNull(currentRoundIndex)
    val correctWords = remember(round?.roundId) { splitWords(round?.answerPhrase) }
    var revealedWordIndexes by remember(round?.roundId) { mutableStateOf(setOf<Int>()) }
    var bankSeed by remember(round?.roundId) { mutableStateOf(0) }
    val selectedWords = remember(answerInput, round?.roundId) { splitWords(answerInput) }
    var selectedWordStates by remember(round?.roundId) { mutableStateOf(emptyList<WordFeedbackState>()) }
    var handledFinish by remember(topicName) { mutableStateOf(false) }
    var availableWords by remember(round?.roundId) {
        mutableStateOf(
            buildWordBank(correctWords, mission?.topic?.displayName.orEmpty(), round?.roundId.orEmpty(), bankSeed)
        )
    }

    LaunchedEffect(round?.roundId) {
        revealedWordIndexes = emptySet()
        bankSeed = 0
        selectedWordStates = emptyList()
        availableWords = buildWordBank(correctWords, mission?.topic?.displayName.orEmpty(), round?.roundId.orEmpty(), bankSeed)
    }

    BackHandler(enabled = mission != null && !isFinished) {
        viewModel.abandonMission()
        onNavigateBack()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(text = mission?.title ?: "Cipher Mission", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        Text(
                            text = "${mission?.topic?.displayName ?: topicName} district",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                navigationIcon = {
                    IconButton(onClick = {
                        viewModel.abandonMission()
                        onNavigateBack()
                    }) {
                        Icon(Icons.Filled.ArrowBack, contentDescription = "Back")
                    }
                }
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(horizontal = 16.dp)
                .padding(bottom = 16.dp)
        ) {
            if (isLoading || mission == null) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "Loading mission...", style = MaterialTheme.typography.titleMedium)
                }
                return@Scaffold
            }

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(scrollState),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                MissionHud(
                    score = score,
                    roundIndex = currentRoundIndex + 1,
                    totalRounds = mission?.rounds?.size ?: 1,
                    hintsUsed = hintsUsed,
                    progress = if ((mission?.rounds?.size ?: 1) > 0) (currentRoundIndex + 1).toFloat() / (mission?.rounds?.size ?: 1).toFloat() else 0f
                )

                ScenePanel(
                    missionTitle = mission?.title.orEmpty(),
                    round = round,
                    progress = if ((mission?.rounds?.size ?: 1) > 0) (currentRoundIndex + 1).toFloat() / (mission?.rounds?.size ?: 1).toFloat() else 0f
                )

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(28.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = round?.title ?: "Decoder objective",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        Text(
                            text = round?.clue ?: "Decode the signal to unlock the lesson.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(24.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text(
                                    text = "Cipher sentence",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )

                                FlowRow(
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    correctWords.forEachIndexed { index, word ->
                                        val isRevealed = index in revealedWordIndexes
                                        val token = if (isRevealed) word else encryptWord(word, mission?.topic?.name.orEmpty())
                                        FilterChip(
                                            selected = isRevealed,
                                            onClick = { },
                                            label = { Text(token, fontFamily = FontFamily.Monospace) }
                                        )
                                    }
                                }
                            }
                        }

                        Text(
                            text = if (hintsUsed >= 3) "Hints depleted. No more words will be revealed." else "${3 - hintsUsed} hints left. Each hint reveals one more word.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        ChoiceDeck(
                            availableWords = availableWords,
                            selectedWords = selectedWords,
                            selectedWordStates = selectedWordStates,
                            onWordSelected = { word ->
                                if (selectedWords.size < correctWords.size) {
                                    val nextGuess = selectedWords + word
                                    viewModel.onAnswerChanged(nextGuess.joinToString(" "))
                                    availableWords = availableWords.removeFirst(word)
                                    selectedWordStates = emptyList()
                                }
                            },
                            onSelectedWordRemoved = { index ->
                                val updated = selectedWords.toMutableList().also { words ->
                                    if (index in words.indices) {
                                        val removed = words.removeAt(index)
                                        availableWords = availableWords + removed
                                    }
                                }
                                viewModel.onAnswerChanged(updated.joinToString(" "))
                                selectedWordStates = emptyList()
                            },
                            onShuffleRequested = {
                                bankSeed += 1
                                availableWords = buildWordBank(correctWords, mission?.topic?.displayName.orEmpty(), round?.roundId.orEmpty(), bankSeed)
                                selectedWordStates = emptyList()
                            }
                        )

                        Text(
                            text = if (selectedWords.isEmpty()) "Tap words from the bank to build the sentence." else "Selected: ${selectedWords.joinToString(" ")}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            AssistChip(
                                onClick = {
                                    if (hintsUsed < 3) {
                                        viewModel.useHint()
                                        revealedWordIndexes = revealOneWord(correctWords.size, revealedWordIndexes, round?.roundId.orEmpty(), hintsUsed)
                                    }
                                },
                                label = { Text(if (hintsUsed >= 3) "Hints exhausted" else "Use Hint (${3 - hintsUsed})") },
                                leadingIcon = {
                                    Icon(Icons.Filled.Info, contentDescription = null)
                                },
                                enabled = hintsUsed < 3
                            )

                            Button(onClick = {
                                selectedWordStates = evaluateSentence(selectedWords, correctWords)
                                viewModel.submitGuess()
                            }) {
                                Text("Decrypt")
                            }
                        }
                    }
                }

                if (feedback.isNotBlank()) {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(24.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                    ) {
                        Text(
                            text = feedback,
                            modifier = Modifier.padding(16.dp),
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }

                LaunchedEffect(isFinished, recentUnlockedRewards) {
                    if (!isFinished || handledFinish) return@LaunchedEffect

                    delay(120)
                    handledFinish = true
                    onFinish(score, recentUnlockedRewards)
                }
            }
        }
    }
}

private fun splitWords(text: String?): List<String> {
    return text.orEmpty().trim().split(Regex("\\s+")).filter { it.isNotBlank() }
}

private fun revealOneWord(totalWords: Int, revealed: Set<Int>, roundId: String, hintsUsed: Int): Set<Int> {
    val available = (0 until totalWords).filterNot { it in revealed }
    if (available.isEmpty()) return revealed
    val seed = roundId.hashCode() + (hintsUsed * 31)
    val random = Random(seed)
    return revealed + available[random.nextInt(available.size)]
}

private fun buildWordBank(correctWords: List<String>, topicName: String, roundId: String, seed: Int): List<String> {
    val decoyPool = topicDecoyPool(topicName)
    val lowerCorrect = correctWords.map { it.lowercase() }.toSet()
    val decoys = decoyPool
        .filterNot { it.lowercase() in lowerCorrect }
        .shuffled(Random(roundId.hashCode() + seed + topicName.hashCode()))
        .take(maxOf(4, correctWords.size))

    return (correctWords + decoys)
        .shuffled(Random(roundId.hashCode() + seed + 97))
}

private fun List<String>.removeFirst(word: String): List<String> {
    val mutable = toMutableList()
    val index = mutable.indexOfFirst { it == word }
    if (index >= 0) {
        mutable.removeAt(index)
    }
    return mutable
}

private fun topicDecoyPool(topicName: String): List<String> {
    return when (topicName.lowercase()) {
        "health" -> listOf("RIVER", "TABLET", "MIRROR", "BRIDGE", "CLOUD", "LANTERN", "PILOT", "ORBIT")
        "wellness" -> listOf("SPARK", "BREEZE", "HARBOR", "MEADOW", "PULSE", "STONE", "WAVE", "NEST")
        else -> listOf("FIREWALL", "ROUTER", "PHISHING", "MOUSE", "KEYBOARD", "UPDATE", "SERVER", "TOKEN")
    }
}

private fun encryptWord(word: String, topicName: String): String {
    val shift = when (topicName.lowercase()) {
        "health" -> 3
        "wellness" -> 4
        else -> 5
    }

    return word.map { ch ->
        when {
            ch in 'A'..'Z' -> (((ch.code - 'A'.code + shift) % 26) + 'A'.code).toChar()
            ch in 'a'..'z' -> (((ch.code - 'a'.code + shift) % 26) + 'a'.code).toChar()
            else -> ch
        }
    }.joinToString("")
}

private fun evaluateSentence(selectedWords: List<String>, correctWords: List<String>): List<WordFeedbackState> {
    if (selectedWords.isEmpty()) return emptyList()
    return selectedWords.mapIndexed { index, word ->
        when {
            correctWords.getOrNull(index) == word -> WordFeedbackState.Correct
            word in correctWords -> WordFeedbackState.Incorrect
            else -> WordFeedbackState.Incorrect
        }
    }
}

@Preview(showBackground = true)
@Composable
fun MissionPlayScreenPreview() {
    MaterialTheme {
        MissionPlayScreen(topicName = "Cyber")
    }
}
