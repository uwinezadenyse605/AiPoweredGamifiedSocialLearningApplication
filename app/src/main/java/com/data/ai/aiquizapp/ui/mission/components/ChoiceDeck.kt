package com.data.ai.aiquizapp.ui.mission.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.text.font.FontFamily
import com.data.ai.aiquizapp.data.model.CipherRound
import kotlin.math.sin

enum class WordFeedbackState {
    Neutral,
    Correct,
    Incorrect
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChoiceDeck(
    availableWords: List<String> = emptyList(),
    selectedWords: List<String> = emptyList(),
    selectedWordStates: List<WordFeedbackState> = emptyList(),
    onWordSelected: (String) -> Unit = {},
    onSelectedWordRemoved: (Int) -> Unit = {},
    onShuffleRequested: () -> Unit = {}
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(
                text = "Word bank",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = "Build the sentence in order. Tap selected words to remove them.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            if (selectedWords.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Your sentence",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        selectedWords.forEachIndexed { index, word ->
                            val state = selectedWordStates.getOrNull(index) ?: WordFeedbackState.Neutral
                            SentenceChip(
                                word = word,
                                state = state,
                                onClick = { onSelectedWordRemoved(index) }
                            )
                        }
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onShuffleRequested) {
                    Text("Shuffle words")
                }
            }

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                availableWords.forEach { word ->
                    AssistChip(
                        onClick = { onWordSelected(word) },
                        label = { Text(word, fontFamily = FontFamily.Monospace) }
                    )
                }
            }
        }
    }
}

@Composable
private fun SentenceChip(
    word: String,
    state: WordFeedbackState,
    onClick: () -> Unit
) {
    val transition = rememberInfiniteTransition(label = "sentenceChip")
    val blink by transition.animateFloat(
        initialValue = 0.35f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(700), repeatMode = RepeatMode.Reverse),
        label = "chipBlink"
    )
    val wobble by transition.animateFloat(
        initialValue = -2f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(animation = tween(120), repeatMode = RepeatMode.Reverse),
        label = "chipWobble"
    )

    val borderColor = when (state) {
        WordFeedbackState.Correct -> Color(0xFF16A34A)
        WordFeedbackState.Incorrect -> Color(0xFFEF4444)
        WordFeedbackState.Neutral -> MaterialTheme.colorScheme.outline
    }
    val background = when (state) {
        WordFeedbackState.Correct -> Color(0xFFDCFCE7)
        WordFeedbackState.Incorrect -> Color(0xFFFEE2E2)
        WordFeedbackState.Neutral -> MaterialTheme.colorScheme.surface
    }
    val alpha = when (state) {
        WordFeedbackState.Incorrect -> blink
        else -> 1f
    }
    val offsetX = if (state == WordFeedbackState.Incorrect) wobble else 0f

    FilterChip(
        selected = true,
        onClick = onClick,
        label = { Text(word, fontFamily = FontFamily.Monospace) },
        modifier = Modifier
            .graphicsLayer {
                translationX = offsetX
                this.alpha = alpha
            }
            .border(1.5.dp, borderColor, RoundedCornerShape(16.dp))
    )
}

@Preview(showBackground = true)
@Composable
fun ChoiceDeckPreview() {
    ChoiceDeck(
        availableWords = listOf("CONTROL", "WHO", "SEES", "YOUR", "DATA", "FROG", "BRICK"),
        selectedWords = listOf("CONTROL", "WHO"),
        selectedWordStates = listOf(WordFeedbackState.Correct, WordFeedbackState.Incorrect)
    )
}
