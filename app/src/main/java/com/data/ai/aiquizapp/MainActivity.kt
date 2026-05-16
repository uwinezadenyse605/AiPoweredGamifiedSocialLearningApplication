package com.data.ai.aiquizapp

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.Modifier
import com.data.ai.aiquizapp.analytics.MissionAnalytics
import com.data.ai.aiquizapp.notification.AppExpiryManager
import com.data.ai.aiquizapp.notification.NotificationScheduler
import com.data.ai.aiquizapp.notification.MissionNotificationManager
import com.data.ai.aiquizapp.ui.ExpiredScreen
import com.data.ai.aiquizapp.ui.SuspendedScreen
import com.data.ai.aiquizapp.ui.navigation.AppNavGraph
import com.data.ai.aiquizapp.ui.theme.AIQuizAppTheme
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        
        MissionNotificationManager.createNotificationChannel(this)
        MissionAnalytics.initialize(this)
        MissionAnalytics.setDebugEnabled(BuildConfig.DEBUG)
        
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            requestPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }

        NotificationScheduler.syncDailyReminder(this)

        setContent {
            AIQuizAppTheme {
                val context = LocalContext.current
                var isExpired by remember { mutableStateOf<Boolean?>(null) }
                var expiryEnabled by remember { mutableStateOf(false) }
                var expiryAt by remember { mutableStateOf(0L) }
                var suspensionChecked by remember { mutableStateOf(false) }
                var isSuspended by remember { mutableStateOf(false) }

                LaunchedEffect(Unit) {
                    AppExpiryManager.syncAdminExpiry(context)
                    isExpired = AppExpiryManager.shouldExpire(context)
                    val (enabled, at) = AppExpiryManager.getCachedExpiryConfig(context)
                    expiryEnabled = enabled
                    expiryAt = at
                }

                DisposableEffect(context) {
                    val auth = FirebaseAuth.getInstance()
                    val db = FirebaseFirestore.getInstance()
                    var suspendedUserListener: ListenerRegistration? = null

                    val authStateListener = FirebaseAuth.AuthStateListener { firebaseAuth ->
                        suspendedUserListener?.remove()
                        suspendedUserListener = null

                        val currentUser = firebaseAuth.currentUser
                        if (currentUser == null) {
                            isSuspended = false
                            suspensionChecked = true
                            return@AuthStateListener
                        }

                        suspensionChecked = false
                        suspendedUserListener = db.collection("users").document(currentUser.uid)
                            .addSnapshotListener { snapshot, error ->
                                if (error != null) {
                                    isSuspended = error is FirebaseFirestoreException &&
                                        error.code == FirebaseFirestoreException.Code.PERMISSION_DENIED
                                    suspensionChecked = true
                                    return@addSnapshotListener
                                }

                                isSuspended = snapshot?.getBoolean("isSuspended") == true
                                suspensionChecked = true
                            }
                    }

                    auth.addAuthStateListener(authStateListener)

                    val registration = AppExpiryManager.observeAdminExpiry(context) { enabled, at ->
                        expiryEnabled = enabled
                        expiryAt = at
                        isExpired = AppExpiryManager.shouldExpire(context)
                    }

                    onDispose {
                        suspendedUserListener?.remove()
                        auth.removeAuthStateListener(authStateListener)
                        registration.remove()
                    }
                }

                LaunchedEffect(expiryEnabled, expiryAt) {
                    if (!expiryEnabled || expiryAt <= 0L) {
                        isExpired = AppExpiryManager.shouldExpire(context)
                        return@LaunchedEffect
                    }

                    val now = System.currentTimeMillis()
                    if (now >= expiryAt) {
                        isExpired = true
                        return@LaunchedEffect
                    }

                    isExpired = false
                    delay(expiryAt - now)
                    isExpired = true
                }
                
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        when {
                            !suspensionChecked -> CircularProgressIndicator()
                            isSuspended -> SuspendedScreen(onSignOut = { FirebaseAuth.getInstance().signOut() })
                            isExpired == null -> CircularProgressIndicator()
                            isExpired == true -> ExpiredScreen()
                            else -> AppNavGraph()
                        }
                    }
                }
            }
        }
    }
}
