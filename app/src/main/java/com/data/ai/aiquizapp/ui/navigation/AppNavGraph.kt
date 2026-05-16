package com.data.ai.aiquizapp.ui.navigation

import androidx.compose.runtime.Composable
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.data.ai.aiquizapp.data.model.Reward
import com.data.ai.aiquizapp.ui.auth.AuthScreen
import com.data.ai.aiquizapp.ui.auth.ForgotPasswordScreen
import com.data.ai.aiquizapp.ui.auth.LoadingScreen
import com.data.ai.aiquizapp.ui.auth.WelcomeScreen
import com.data.ai.aiquizapp.ui.chat.ChatScreen
import com.data.ai.aiquizapp.ui.faqs.FaqScreen
import com.data.ai.aiquizapp.ui.gamification.LeaderboardScreen
import com.data.ai.aiquizapp.ui.gamification.ProfileRewardsScreen
import com.data.ai.aiquizapp.ui.home.HomeScreen
import com.data.ai.aiquizapp.ui.profile.ProfileScreen
import com.data.ai.aiquizapp.ui.mission.MissionPlayScreen
import com.data.ai.aiquizapp.ui.mission.MissionDebriefScreen
import com.data.ai.aiquizapp.ui.news.CyberNewsScreen
import com.data.ai.aiquizapp.viewmodel.HomeViewModel

@Composable
fun AppNavGraph() {
    val navController = rememberNavController()
    val homeViewModel: HomeViewModel = viewModel()

    val navigateToHome: () -> Unit = {
        if (navController.currentBackStackEntry?.destination?.route != "home") {
            navController.navigate("home") {
                popUpTo("loading") { inclusive = true }
                launchSingleTop = true
                restoreState = true
            }
        }
    }

    fun encodeReward(reward: Reward): String {
        return listOf(reward.rewardId, reward.title, reward.description, reward.category).joinToString("\u001F")
    }

    fun decodeRewards(payload: List<String>): List<Reward> {
        return payload.mapNotNull { encoded ->
            val parts = encoded.split("\u001F", limit = 4)
            if (parts.size < 4) return@mapNotNull null
            Reward(
                rewardId = parts[0],
                title = parts[1],
                description = parts[2],
                category = parts[3],
            )
        }
    }

    NavHost(navController = navController, startDestination = "loading") {

        composable("loading") {
            LoadingScreen(
                onNavigateToHome = {
                    navigateToHome()
                },
                onNavigateToWelcome = {
                    navController.navigate("welcome") {
                        popUpTo("loading") { inclusive = true }
                    }
                }
            )
        }

        composable("welcome") {
            WelcomeScreen(onGetStarted = { navController.navigate("auth") })
        }

        composable("auth") {
            AuthScreen(
                onAuthSuccess = {
                    navigateToHome()
                },
                onNavigateToForgotPassword = {
                    navController.navigate("forgot_password")
                }
            )
        }

        composable("home") {
            HomeScreen(
                onNavigateToChat = { navController.navigate("chat") },
                onNavigateToMission = { topic -> navController.navigate("mission/$topic") },
                onNavigateToLeaderboard = { navController.navigate("leaderboard") },
                onNavigateToRewards = { navController.navigate("rewards") },
                onNavigateToProfile = { navController.navigate("profile") },
                onNavigateToNews = { navController.navigate("news") },
                homeViewModel = homeViewModel
            )
        }

        composable("chat") {
            ChatScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable("mission/{topic}") { backStackEntry ->
            val topic = backStackEntry.arguments?.getString("topic") ?: "General"

            MissionPlayScreen(
                topicName = topic,
                onNavigateBack = { navController.popBackStack() },
                onFinish = { score, unlockedRewards ->
                    navController.currentBackStackEntry?.savedStateHandle?.set(
                        "missionUnlockedRewards",
                        ArrayList(unlockedRewards.map(::encodeReward)),
                    )
                    navController.navigate("mission_result/$score")
                }
            )
        }

        composable("quiz/{topic}") { backStackEntry ->
            val topic = backStackEntry.arguments?.getString("topic") ?: "General"

            MissionPlayScreen(
                topicName = topic,
                onNavigateBack = { navController.popBackStack() },
                onFinish = { score, unlockedRewards ->
                    navController.currentBackStackEntry?.savedStateHandle?.set(
                        "missionUnlockedRewards",
                        ArrayList(unlockedRewards.map(::encodeReward)),
                    )
                    navController.navigate("mission_result/$score")
                }
            )
        }

        composable("mission_result/{score}") { backStackEntry ->
            val scoreStr = backStackEntry.arguments?.getString("score") ?: "0"
            val unlockedRewardPayload = navController.previousBackStackEntry
                ?.savedStateHandle
                ?.get<ArrayList<String>>("missionUnlockedRewards")
                .orEmpty()
            MissionDebriefScreen(
                score = scoreStr.toInt(),
                unlockedRewards = decodeRewards(unlockedRewardPayload),
                onNavigateToLeaderboard = { navController.navigate("leaderboard") },
                onContinue = {
                    navController.previousBackStackEntry?.savedStateHandle?.remove<ArrayList<String>>("missionUnlockedRewards")
                    val poppedToHome = navController.popBackStack("home", inclusive = false)
                    if (!poppedToHome) navigateToHome()
                }
            )
        }

        composable("leaderboard") {
            LeaderboardScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable("rewards") {
            ProfileRewardsScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable("profile") {
            ProfileScreen(
                onNavigateBack = { navController.popBackStack() },
                onNavigateToFaqs = { navController.navigate("faqs") },
                onLogoutSuccess = {
                    navController.navigate("welcome") {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }

        composable("forgot_password") {
            ForgotPasswordScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable("news") {
            CyberNewsScreen(onNavigateBack = { navController.popBackStack() })
        }

        composable("faqs") {
            FaqScreen(onNavigateBack = { navController.popBackStack() })
        }
    }
}
