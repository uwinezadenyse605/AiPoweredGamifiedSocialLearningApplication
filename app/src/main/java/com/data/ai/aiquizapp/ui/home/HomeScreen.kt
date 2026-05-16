package com.data.ai.aiquizapp.ui.home

import androidx.compose.animation.core.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Article
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.data.ai.aiquizapp.viewmodel.HomeViewModel
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onNavigateToChat: () -> Unit,
    onNavigateToMission: (String) -> Unit,
    onNavigateToLeaderboard: () -> Unit,
    onNavigateToRewards: () -> Unit,
    onNavigateToProfile: () -> Unit,
    onNavigateToNews: () -> Unit,
    homeViewModel: HomeViewModel = viewModel()
) {
    val userName by homeViewModel.userName.collectAsState()
    val totalPoints by homeViewModel.totalPoints.collectAsState()
    val userRank by homeViewModel.userRank.collectAsState()
    val categoryPoints by homeViewModel.categoryPoints.collectAsState()
    val profileImageUrl by homeViewModel.profileImageUrl.collectAsState()
    val expiryEnabled by homeViewModel.expiryEnabled.collectAsState()
    val expiryAt by homeViewModel.expiryAt.collectAsState()
    val isDarkTheme = isSystemInDarkTheme()
    val backgroundGradient = Brush.verticalGradient(
        colors = if (isDarkTheme) {
            listOf(
                Color(0xFF071722),
                Color(0xFF0D2432),
                Color(0xFF163B52)
            )
        } else {
            listOf(
                Color(0xFFEAF5FF),
                Color(0xFFD9EEFF),
                Color(0xFFF7FBFF)
            )
        }
    )
    val headerColor = MaterialTheme.colorScheme.surface.copy(alpha = if (isDarkTheme) 0.24f else 0.92f)
    val topTextColor = if (isDarkTheme) Color.White else MaterialTheme.colorScheme.onSurface
    val subTextColor = if (isDarkTheme) Color.White.copy(alpha = 0.78f) else MaterialTheme.colorScheme.onSurfaceVariant

    val infiniteTransition = rememberInfiniteTransition(label = "profile_pulse")
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 1f,
        targetValue = 1.05f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse_scale"
    )

    val fabGlowTransition = rememberInfiniteTransition(label = "fab_glow")
    val fabGlowScale by fabGlowTransition.animateFloat(
        initialValue = 0.96f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "fab_glow_scale"
    )
    val fabGlowAlpha by fabGlowTransition.animateFloat(
        initialValue = 0.10f,
        targetValue = 0.18f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "fab_glow_alpha"
    )

    Scaffold(
        topBar = {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = headerColor,
                shape = RoundedCornerShape(bottomStart = 28.dp, bottomEnd = 28.dp),
                shadowElevation = 10.dp
            ) {
                CenterAlignedTopAppBar(
                    title = {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "Good to see you,",
                                style = MaterialTheme.typography.bodyMedium,
                                color = subTextColor
                            )
                            Text(
                                text = userName,
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = topTextColor
                            )
                        }
                    },
                    navigationIcon = {
                        Spacer(modifier = Modifier.width(8.dp))
                    },
                    actions = {
                        Box(
                            modifier = Modifier
                                .padding(end = 18.dp, top = 8.dp, bottom = 8.dp)
                                .size(64.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Box(
                                modifier = Modifier
                                    .matchParentSize()
                                    .scale(pulseScale)
                                    .background(
                                        color = MaterialTheme.colorScheme.primary.copy(alpha = if (isDarkTheme) 0.18f else 0.12f),
                                        shape = CircleShape
                                    )
                            )

                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .scale(pulseScale)
                                    .clip(CircleShape)
                                    .border(2.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.28f), CircleShape)
                                    .background(MaterialTheme.colorScheme.primaryContainer)
                                    .clickable { onNavigateToProfile() },
                                contentAlignment = Alignment.Center
                            ) {
                                if (!profileImageUrl.isNullOrEmpty()) {
                                    AsyncImage(
                                        model = profileImageUrl,
                                        contentDescription = "My Profile",
                                        modifier = Modifier.fillMaxSize(),
                                        contentScale = ContentScale.Crop
                                    )
                                } else {
                                    Icon(
                                        imageVector = Icons.Filled.Person,
                                        contentDescription = "My Profile",
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(32.dp)
                                    )
                                }
                            }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Color.Transparent,
                        scrolledContainerColor = Color.Unspecified,
                        navigationIconContentColor = Color.Unspecified,
                        titleContentColor = Color.Unspecified,
                        actionIconContentColor = Color.Unspecified
                    )
                )
            }
        },
        floatingActionButton = {
            Box(contentAlignment = Alignment.Center) {
                Box(
                    modifier = Modifier
                        .size(92.dp)
                        .scale(fabGlowScale)
                        .background(
                            color = MaterialTheme.colorScheme.primary.copy(alpha = fabGlowAlpha),
                            shape = CircleShape
                        )
                )

                ExtendedFloatingActionButton(
                    onClick = onNavigateToChat,
                    icon = { Icon(Icons.Filled.AutoAwesome, contentDescription = "Ask AI") },
                    text = { Text("Ask AI", style = MaterialTheme.typography.labelLarge) },
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    elevation = FloatingActionButtonDefaults.elevation(defaultElevation = 10.dp)
                )
            }
        },
        containerColor = Color.Transparent
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(backgroundGradient)
        ) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 88.dp, end = 14.dp)
                    .size(180.dp)
                    .background(
                        color = MaterialTheme.colorScheme.tertiary.copy(alpha = if (isDarkTheme) 0.15f else 0.1f),
                        shape = CircleShape
                    )
            )

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
                    .verticalScroll(rememberScrollState())
            ) {
                Spacer(modifier = Modifier.height(14.dp))

                if (expiryEnabled && expiryAt > 0L) {
                    Box(modifier = Modifier.padding(horizontal = 20.dp)) {
                        ExpiryStatusPill(expiryAt = expiryAt)
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                }

                Box(modifier = Modifier.padding(horizontal = 20.dp)) {
                    UserStatsCard(
                        points = totalPoints,
                        rank = userRank,
                        categoryPoints = categoryPoints,
                        onNavigateToRewards = onNavigateToRewards,
                        isDarkTheme = isDarkTheme
                    )
                }

                Spacer(modifier = Modifier.height(28.dp))

                SectionLabel(title = "Mission Zones", subtitle = "Pick a district and start decoding.")

                Spacer(modifier = Modifier.height(14.dp))

                LazyRow(
                    contentPadding = PaddingValues(horizontal = 20.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    item {
                        MissionModuleCard("Health Zone", "Decode healthy habits", Icons.Filled.Favorite, Color(0xFFEF4444)) {
                            onNavigateToMission("Health")
                        }
                    }
                    item {
                        MissionModuleCard("Wellness Zone", "Decode calm and focus", Icons.Filled.SelfImprovement, Color(0xFF10B981)) {
                            onNavigateToMission("Wellness")
                        }
                    }
                    item {
                        MissionModuleCard("Cyber Zone", "Decode digital safety", Icons.Filled.Security, Color(0xFF3B82F6)) {
                            onNavigateToMission("Cyber-crime")
                        }
                    }
                }

                Spacer(modifier = Modifier.height(30.dp))

                SectionLabel(title = "Community & Updates", subtitle = "Stay connected with the latest activity.")

                Spacer(modifier = Modifier.height(14.dp))

                Column(
                    modifier = Modifier.padding(horizontal = 20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ActionRowCard("Global Leaderboard", "See where you rank", Icons.Filled.EmojiEvents, Color(0xFFF59E0B), onNavigateToLeaderboard)
                    ActionRowCard("Cyber Daily News", "Latest tech alerts", Icons.AutoMirrored.Filled.Article, Color(0xFF8B5CF6), onNavigateToNews)
                }

                Spacer(modifier = Modifier.height(80.dp))
            }
        }
    }
}

@Composable
private fun ExpiryStatusPill(expiryAt: Long) {
    val now = System.currentTimeMillis()
    val isNear = expiryAt > now && (expiryAt - now) <= 24L * 60L * 60L * 1000L
    val label = if (expiryAt <= now) {
        "Expiry active"
    } else {
        "Expires ${SimpleDateFormat("dd MMM, HH:mm", Locale.getDefault()).format(Date(expiryAt))}"
    }

    val container = if (isNear) MaterialTheme.colorScheme.errorContainer else MaterialTheme.colorScheme.tertiaryContainer
    val content = if (isNear) MaterialTheme.colorScheme.onErrorContainer else MaterialTheme.colorScheme.onTertiaryContainer
    val icon = if (isNear) Icons.Filled.Warning else Icons.Filled.Schedule

    Surface(
        color = container,
        contentColor = content,
        shape = RoundedCornerShape(999.dp)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(imageVector = icon, contentDescription = null, modifier = Modifier.size(16.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun UserStatsCard(
    points: Int, 
    rank: Int?, 
    categoryPoints: Map<String, Int>,
    onNavigateToRewards: () -> Unit,
    isDarkTheme: Boolean
) {
    val premiumGradient = Brush.linearGradient(
        colors = if (isDarkTheme) {
            listOf(Color(0xFF4F46E5), Color(0xFF0EA5E9))
        } else {
            listOf(Color(0xFF2563EB), Color(0xFF06B6D4))
        }
    )
    val spotlightTransition = rememberInfiniteTransition(label = "hero_spotlight")
    val spotlightScale by spotlightTransition.animateFloat(
        initialValue = 0.95f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(
            animation = tween(2600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "spotlight_scale"
    )
    val spotlightAlpha by spotlightTransition.animateFloat(
        initialValue = 0.12f,
        targetValue = 0.22f,
        animationSpec = infiniteRepeatable(
            animation = tween(2600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "spotlight_alpha"
    )

    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(28.dp),
        color = MaterialTheme.colorScheme.surface.copy(alpha = if (isDarkTheme) 0.92f else 0.98f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)),
        shadowElevation = 10.dp
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(premiumGradient)
                .padding(24.dp)
        ) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 24.dp, y = (-18).dp)
                    .size(120.dp)
                    .scale(spotlightScale)
                    .background(
                        color = Color.White.copy(alpha = spotlightAlpha),
                        shape = CircleShape
                    )
            )

            Box(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .offset(x = (-20).dp, y = 18.dp)
                    .size(90.dp)
                    .background(
                        color = Color.White.copy(alpha = if (isDarkTheme) 0.08f else 0.12f),
                        shape = CircleShape
                    )
            )

            if (points == 0) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "Ready to start your journey? 🚀",
                        style = MaterialTheme.typography.titleLarge,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Take a learning module below to earn your first points and unlock badges!",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Color.White.copy(alpha = 0.8f),
                        textAlign = TextAlign.Center
                    )
                }
            } else {
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Total Points 🌟", style = MaterialTheme.typography.labelLarge, color = Color.White.copy(alpha = 0.8f))
                            Text("$points", style = MaterialTheme.typography.displayLarge, color = Color.White)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("Global Rank", style = MaterialTheme.typography.labelLarge, color = Color.White.copy(alpha = 0.8f))
                            val rankText = if (rank != null && rank > 0) "#$rank" else "---"
                            Text(rankText, style = MaterialTheme.typography.headlineLarge, color = Color.White)
                        }
                    }

                    Spacer(modifier = Modifier.height(20.dp))

                    Text(
                        text = "Category Progress",
                        style = MaterialTheme.typography.labelLarge,
                        color = Color.White.copy(alpha = 0.9f),
                        fontWeight = FontWeight.Bold
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        CategoryStatItem("Health", categoryPoints.readMerged("Health", "health"), Icons.Filled.Favorite)
                        CategoryStatItem("Wellness", categoryPoints.readMerged("Wellness", "wellness"), Icons.Filled.SelfImprovement)
                        CategoryStatItem("Cyber", categoryPoints.readMerged("Cyber-crime", "Cyber", "cyber", "cyberCrime", "cybercrime"), Icons.Filled.Security)
                    }

                    Spacer(modifier = Modifier.height(24.dp))

                    Surface(
                        onClick = onNavigateToRewards,
                        shape = RoundedCornerShape(16.dp),
                        color = Color.White.copy(alpha = 0.18f),
                        modifier = Modifier.fillMaxWidth(),
                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.16f))
                    ) {
                        Row(
                            modifier = Modifier.padding(vertical = 12.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Filled.WorkspacePremium, contentDescription = "Badges", tint = Color.White, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("View My Badges", style = MaterialTheme.typography.labelLarge, color = Color.White)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun CategoryStatItem(label: String, pts: Int, icon: ImageVector) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = Color.White.copy(alpha = 0.8f),
            modifier = Modifier.size(16.dp)
        )
        Text(
            text = "$pts",
            style = MaterialTheme.typography.titleMedium,
            color = Color.White,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = Color.White.copy(alpha = 0.7f)
        )
    }
}

private fun Map<String, Int>.readMerged(vararg keys: String): Int {
    for (key in keys) {
        val value = get(key)
        if (value != null && value > 0) {
            return value
        }
    }
    return 0
}

@Composable
private fun SectionLabel(title: String, subtitle: String) {
    Column(modifier = Modifier.padding(horizontal = 20.dp)) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.onSurface,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

@Composable
fun MissionModuleCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    iconColor: Color,
    onClick: () -> Unit
) {
    val glowTransition = rememberInfiniteTransition(label = "module_glow_$title")
    val glowAlpha by glowTransition.animateFloat(
        initialValue = 0.10f,
        targetValue = 0.18f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "module_glow_alpha"
    )

    Surface(
        modifier = Modifier
            .width(160.dp)
            .height(180.dp),
        shape = RoundedCornerShape(24.dp),
        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.97f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.45f)),
        shadowElevation = 6.dp,
        onClick = onClick
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.linearGradient(
                        listOf(
                            iconColor.copy(alpha = glowAlpha),
                            Color.Transparent
                        )
                    )
                )
                .padding(16.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(iconColor.copy(alpha = 0.15f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = title, tint = iconColor, modifier = Modifier.size(24.dp))
            }

            Column {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    lineHeight = 16.sp
                )
            }
        }
    }
}

@Composable
fun ActionRowCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    iconColor: Color,
    onClick: () -> Unit
) {
    val glowTransition = rememberInfiniteTransition(label = "action_glow_$title")
    val glowAlpha by glowTransition.animateFloat(
        initialValue = 0.08f,
        targetValue = 0.14f,
        animationSpec = infiniteRepeatable(
            animation = tween(2200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "action_glow_alpha"
    )

    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.96f),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.45f)),
        shadowElevation = 4.dp,
        onClick = onClick
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.horizontalGradient(
                        listOf(
                            iconColor.copy(alpha = glowAlpha),
                            Color.Transparent
                        )
                    )
                )
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(iconColor.copy(alpha = 0.15f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = title, tint = iconColor, modifier = Modifier.size(24.dp))
            }

            Spacer(modifier = Modifier.width(16.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(text = title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurface)
                Text(text = subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }

            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = "Go", tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
