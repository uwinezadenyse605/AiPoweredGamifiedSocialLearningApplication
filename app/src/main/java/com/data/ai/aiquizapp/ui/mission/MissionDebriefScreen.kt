package com.data.ai.aiquizapp.ui.mission

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Leaderboard
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.data.ai.aiquizapp.data.model.Reward
import com.data.ai.aiquizapp.ui.components.RewardUnlockCelebrationOverlay
import kotlinx.coroutines.delay
import kotlin.random.Random

@Composable
fun MissionDebriefScreen(
    score: Int = 0,
    unlockedRewards: List<Reward> = emptyList(),
    onContinue: () -> Unit = {},
    onNavigateToLeaderboard: () -> Unit = {},
) {
    var isVisible by remember { mutableStateOf(false) }
    var scoreVisible by remember { mutableStateOf(false) }
    var buttonVisible by remember { mutableStateOf(false) }
    var showCelebration by remember { mutableStateOf(false) }
    val animatedScore = remember { Animatable(0f) }
    val hasUnlockedRewards = unlockedRewards.isNotEmpty()
    val primaryButtonLabel = if (hasUnlockedRewards) "Celebrate reward" else "Return to mission hub"

    val transition = rememberInfiniteTransition(label = "debriefMotion")
    val glow by transition.animateFloat(
        initialValue = 0.2f,
        targetValue = 0.85f,
        animationSpec = infiniteRepeatable(animation = tween(1600), repeatMode = RepeatMode.Reverse),
        label = "debriefGlow"
    )

    val bgOffset by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1000f,
        animationSpec = infiniteRepeatable(animation = tween(10000, easing = LinearEasing), repeatMode = RepeatMode.Reverse),
        label = "bgOffset"
    )

    LaunchedEffect(Unit) {
        delay(300)
        isVisible = true
        delay(400)
        scoreVisible = true
        animatedScore.animateTo(
            targetValue = score.toFloat(),
            animationSpec = tween(durationMillis = 2000, easing = FastOutSlowInEasing)
        )
        delay(300)
        buttonVisible = true
        if (hasUnlockedRewards) {
            delay(250)
            showCelebration = true
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        MaterialTheme.colorScheme.primary.copy(alpha = 0.20f),
                        MaterialTheme.colorScheme.background,
                        MaterialTheme.colorScheme.secondary.copy(alpha = 0.16f)
                    ),
                    startY = bgOffset - 500f,
                    endY = bgOffset + 1500f
                )
            )
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        AnimatedVisibility(
            visible = isVisible && !showCelebration,
            enter = fadeIn(tween(600)) + slideInVertically(tween(600), initialOffsetY = { it / 4 })
        ) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(32.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 8.dp)
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Box(
                        modifier = Modifier
                            .background(
                                color = MaterialTheme.colorScheme.primary.copy(alpha = glow * 0.2f),
                                shape = RoundedCornerShape(999.dp)
                            )
                            .padding(16.dp)
                    ) {
                        Icon(
                            Icons.Filled.AutoAwesome,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(32.dp)
                        )
                    }

                    Text(
                        text = if (hasUnlockedRewards) "Reward momentum" else "Mission complete",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center
                    )

                    Text(
                        text = if (hasUnlockedRewards) {
                            "You just unlocked a new reward. Keep the streak alive and keep an eye on the leaderboard."
                        } else {
                            "Your cipher run is complete. The district is safer because of your work."
                        },
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = 8.dp),
                        textAlign = TextAlign.Center
                    )

                    AnimatedVisibility(
                        visible = scoreVisible,
                        enter = scaleIn(tween(500, easing = FastOutSlowInEasing)) + fadeIn(tween(500))
                    ) {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(24.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                        ) {
                            Column(
                                modifier = Modifier.padding(24.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text("Final score", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(
                                    text = animatedScore.value.toInt().toString(),
                                    style = MaterialTheme.typography.displayLarge,
                                    fontWeight = FontWeight.Black,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                        }
                    }

                    if (hasUnlockedRewards) {
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(28.dp),
                            colors = CardDefaults.cardColors(
                                containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.72f)
                            )
                        ) {
                            Column(
                                modifier = Modifier.padding(20.dp),
                                verticalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Box(
                                        modifier = Modifier
                                            .background(
                                                brush = Brush.linearGradient(
                                                    listOf(
                                                        MaterialTheme.colorScheme.primary,
                                                        MaterialTheme.colorScheme.tertiary
                                                    )
                                                ),
                                                shape = RoundedCornerShape(999.dp)
                                            )
                                            .padding(10.dp)
                                    ) {
                                        Icon(
                                            Icons.Filled.EmojiEvents,
                                            contentDescription = null,
                                            tint = Color.White,
                                            modifier = Modifier.size(22.dp)
                                        )
                                    }
                                    Column(modifier = Modifier.padding(start = 12.dp)) {
                                        Text("New reward unlocked", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                        Text(
                                            text = if (unlockedRewards.size == 1) "1 reward is now available." else "${unlockedRewards.size} rewards are now available.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }

                                unlockedRewards.take(2).forEach { reward ->
                                    Card(
                                        shape = RoundedCornerShape(20.dp),
                                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.78f))
                                    ) {
                                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(reward.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                            Text(reward.description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            Text(
                                                text = reward.category,
                                                style = MaterialTheme.typography.labelMedium,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                        }
                                    }
                                }

                                if (unlockedRewards.size > 2) {
                                    Text(
                                        text = "+${unlockedRewards.size - 2} more rewards unlocked",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        textAlign = TextAlign.Center,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }

                                Text(
                                    text = "Keep playing to stack more points and climb the leaderboard.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                        }
                    }

                    AnimatedVisibility(
                        visible = buttonVisible,
                        enter = slideInVertically(tween(400), initialOffsetY = { it / 2 }) + fadeIn(tween(400))
                    ) {
                        Button(
                            onClick = {
                                if (hasUnlockedRewards) {
                                    showCelebration = true
                                } else {
                                    onContinue()
                                }
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 8.dp),
                            shape = RoundedCornerShape(16.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary)
                        ) {
                            Text(primaryButtonLabel, modifier = Modifier.padding(vertical = 8.dp))
                        }
                    }
                }
            }
        }

        RewardUnlockCelebrationOverlay(
            visible = showCelebration && hasUnlockedRewards,
            rewards = unlockedRewards,
            primaryButtonLabel = "Return home",
            onPrimary = {
                showCelebration = false
                onContinue()
            },
            secondaryButtonLabel = "Leaderboard",
            onSecondary = onNavigateToLeaderboard,
        )
    }
}

enum class ConfettiEdge { TOP, BOTTOM, LEFT, RIGHT }

data class ConfettiParticle(
    val edge: ConfettiEdge,
    val startXFraction: Float,
    val startYFraction: Float,
    val endXFraction: Float,
    val endYFraction: Float,
    val delay: Long,
    val duration: Long,
    val startRotation: Float,
    val endRotation: Float,
    val size: Float,
    val isRectangle: Boolean,
    val colorIndex: Int
)

@Composable
fun ConfettiLayer(
    isVisible: Boolean,
    modifier: Modifier = Modifier
) {
    if (!isVisible) return

    val particleCount = 50
    val particles = remember {
        val edges = ConfettiEdge.entries.toTypedArray()
        (0 until particleCount).map { index ->
            val rng = Random(index * 7L + 31)
            val edge = edges[index % edges.size]
            val spread = rng.nextFloat()
            val inwardDepth = 0.35f + rng.nextFloat() * 0.55f
            val drift = (rng.nextFloat() - 0.5f) * 0.5f

            val (sx, sy, ex, ey) = when (edge) {
                ConfettiEdge.TOP -> listOf(spread, -0.05f, spread + drift, inwardDepth)
                ConfettiEdge.BOTTOM -> listOf(spread, 1.05f, spread + drift, 1f - inwardDepth)
                ConfettiEdge.LEFT -> listOf(-0.05f, spread, inwardDepth, spread + drift)
                ConfettiEdge.RIGHT -> listOf(1.05f, spread, 1f - inwardDepth, spread + drift)
            }

            ConfettiParticle(
                edge = edge,
                startXFraction = sx,
                startYFraction = sy,
                endXFraction = ex.coerceIn(-0.1f, 1.1f),
                endYFraction = ey.coerceIn(-0.1f, 1.1f),
                delay = (index * 40L + rng.nextLong(60)).coerceAtMost(600L),
                duration = 1400L + rng.nextInt(800).toLong(),
                startRotation = rng.nextFloat() * 360f,
                endRotation = rng.nextFloat() * 360f + 540f * (if (rng.nextBoolean()) 1 else -1),
                size = rng.nextFloat() * 7f + 4f,
                isRectangle = rng.nextBoolean(),
                colorIndex = rng.nextInt(5)
            )
        }
    }

    BoxWithConstraints(modifier = modifier) {
        val containerWidth = maxWidth
        val containerHeight = maxHeight

        particles.forEach { particle ->
            ConfettiPiece(
                particle = particle,
                containerWidthDp = containerWidth.value,
                containerHeightDp = containerHeight.value
            )
        }
    }
}

@Composable
fun ConfettiPiece(
    particle: ConfettiParticle,
    containerWidthDp: Float,
    containerHeightDp: Float
) {
    val progress = remember { Animatable(0f) }
    val opacity = remember { Animatable(0f) }
    val rotation = remember { Animatable(particle.startRotation) }

    val confettiColors = listOf(
        MaterialTheme.colorScheme.primary,
        MaterialTheme.colorScheme.secondary,
        MaterialTheme.colorScheme.tertiary,
        Color(0xFFFFD700),
        Color(0xFFFF69B4)
    )
    val color = confettiColors[particle.colorIndex % confettiColors.size]

    LaunchedEffect(Unit) {
        delay(particle.delay)
        opacity.animateTo(1f, animationSpec = tween(150, easing = LinearEasing))
    }

    LaunchedEffect(Unit) {
        delay(particle.delay)
        progress.animateTo(
            targetValue = 1f,
            animationSpec = tween(particle.duration.toInt(), easing = FastOutSlowInEasing)
        )
    }

    LaunchedEffect(Unit) {
        delay(particle.delay)
        rotation.animateTo(
            targetValue = particle.endRotation,
            animationSpec = tween(particle.duration.toInt(), easing = LinearEasing)
        )
    }

    LaunchedEffect(Unit) {
        delay(particle.delay + (particle.duration * 0.6f).toLong())
        opacity.animateTo(
            targetValue = 0f,
            animationSpec = tween((particle.duration * 0.4f).toInt(), easing = LinearEasing)
        )
    }

    val currentX = particle.startXFraction + (particle.endXFraction - particle.startXFraction) * progress.value
    val currentY = particle.startYFraction + (particle.endYFraction - particle.startYFraction) * progress.value

    Box(
        modifier = Modifier
            .offset(
                x = (currentX * containerWidthDp).dp,
                y = (currentY * containerHeightDp).dp
            )
            .size(
                width = if (particle.isRectangle) (particle.size * 1.8f).dp else particle.size.dp,
                height = particle.size.dp
            )
            .graphicsLayer(
                rotationZ = rotation.value,
                alpha = opacity.value
            )
            .background(
                color = color,
                shape = if (particle.isRectangle) RoundedCornerShape(1.dp) else CircleShape
            )
    )
}

@Composable
fun RewardCard(reward: Reward) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = 1.dp,
                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.2f),
                shape = RoundedCornerShape(20.dp)
            ),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.95f)
        )
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .background(
                            brush = Brush.linearGradient(
                                listOf(
                                    MaterialTheme.colorScheme.primary,
                                    MaterialTheme.colorScheme.tertiary
                                )
                            ),
                            shape = RoundedCornerShape(10.dp)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        Icons.Filled.CheckCircle,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(22.dp)
                    )
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        reward.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        reward.category,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }

            Text(
                reward.description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Preview(showBackground = true)
@Composable
fun MissionDebriefPreview() {
    MaterialTheme {
        MissionDebriefScreen(score = 372)
    }
}
