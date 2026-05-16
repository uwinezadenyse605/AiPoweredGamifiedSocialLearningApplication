package com.data.ai.aiquizapp.ui.mission.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun CharacterPortrait(name: String = "Guide") {
    val transition = rememberInfiniteTransition(label = "avatarMotion")
    val bob by transition.animateFloat(
        initialValue = -4f,
        targetValue = 4f,
        animationSpec = infiniteRepeatable(animation = tween(1600), repeatMode = RepeatMode.Reverse),
        label = "avatarBob"
    )
    val pulse by transition.animateFloat(
        initialValue = 0.7f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(animation = tween(1100), repeatMode = RepeatMode.Reverse),
        label = "avatarPulse"
    )
    val orbit by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(animation = tween(4000), repeatMode = RepeatMode.Restart),
        label = "avatarOrbit"
    )
    val accent = if (name.lowercase().contains("guide")) Color(0xFF7C83FF) else Color(0xFF5B8DEF)
    val halo = accent.copy(alpha = 0.18f + (pulse * 0.12f))

    Box(
        modifier = Modifier
            .size(80.dp)
            .clip(CircleShape)
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0xFFDDEBFF), Color(0xFF8AA8FF))
                )
            )
            .border(1.dp, Color.White.copy(alpha = 0.45f), CircleShape),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(66.dp)
                .clip(CircleShape)
                .background(halo)
                .graphicsLayer { translationY = bob }
        )

        Box(
            modifier = Modifier
                .size(28.dp)
                .offset(y = (-4).dp)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.92f))
        )

        Box(
            modifier = Modifier
                .size(42.dp, 28.dp)
                .offset(y = 14.dp)
                .clip(RoundedCornerShape(18.dp))
                .background(Color.White.copy(alpha = 0.88f))
        )

        val orbitRadius = 20
        val orbitX = (cos(Math.toRadians(orbit.toDouble())) * orbitRadius).toFloat()
        val orbitY = (sin(Math.toRadians(orbit.toDouble())) * orbitRadius).toFloat()

        Box(
            modifier = Modifier
                .size(10.dp)
                .offset(x = orbitX.dp, y = orbitY.dp)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.9f))
        )

        Box(
            modifier = Modifier
                .size(6.dp)
                .offset(x = (-orbitX).dp, y = (-orbitY).dp)
                .clip(CircleShape)
                .background(Color.White.copy(alpha = 0.65f))
        )
    }
}

@Preview(showBackground = true)
@Composable
fun CharacterPortraitPreview() {
    CharacterPortrait()
}
