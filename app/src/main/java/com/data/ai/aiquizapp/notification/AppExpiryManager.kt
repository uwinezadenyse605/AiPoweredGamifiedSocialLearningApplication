package com.data.ai.aiquizapp.notification

import android.content.Context
import android.util.Log
import androidx.core.content.edit
import com.data.ai.aiquizapp.data.model.AdminAppSettings
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.tasks.await

object AppExpiryManager {

    private const val PREFS_NAME = "test_prefs"
    private const val KEY_FIRST_LAUNCH = "first_launch"
    private const val KEY_EXPIRY_ENABLED = "app_expiry_enabled"
    private const val KEY_EXPIRY_AT = "app_expiry_at"

    suspend fun syncAdminExpiry(context: Context) {
        try {
            val snapshot = FirebaseFirestore.getInstance()
                .collection("admin")
                .document("settings")
                .get()
                .await()

            val settings = snapshot.toObject(AdminAppSettings::class.java) ?: AdminAppSettings()
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit {
                    putBoolean(KEY_EXPIRY_ENABLED, settings.appExpiryEnabled)
                        .putLong(KEY_EXPIRY_AT, settings.appExpiryAt)
                }
        } catch (error: Exception) {
            Log.w("AppExpiryManager", "Failed to sync admin expiry settings", error)
        }
    }

    fun observeAdminExpiry(
        context: Context,
        onChanged: (enabled: Boolean, expiryAt: Long) -> Unit
    ): ListenerRegistration {
        return FirebaseFirestore.getInstance()
            .collection("admin")
            .document("settings")
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    Log.w("AppExpiryManager", "Realtime expiry listener failed", error)
                    return@addSnapshotListener
                }

                val settings = snapshot?.toObject(AdminAppSettings::class.java) ?: AdminAppSettings()
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit {
                        putBoolean(KEY_EXPIRY_ENABLED, settings.appExpiryEnabled)
                            .putLong(KEY_EXPIRY_AT, settings.appExpiryAt)
                    }

                onChanged(settings.appExpiryEnabled, settings.appExpiryAt)
            }
    }

    fun getCachedExpiryConfig(context: Context): Pair<Boolean, Long> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean(KEY_EXPIRY_ENABLED, false) to prefs.getLong(KEY_EXPIRY_AT, 0L)
    }

    fun shouldExpire(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val hasOverride = prefs.contains(KEY_EXPIRY_ENABLED) || prefs.contains(KEY_EXPIRY_AT)
        val expiryEnabled = prefs.getBoolean(KEY_EXPIRY_ENABLED, false)
        val expiryAt = prefs.getLong(KEY_EXPIRY_AT, 0L)

        if (hasOverride) {
            if (!expiryEnabled) {
                return false
            }

            if (expiryAt > 0L) {
                return System.currentTimeMillis() >= expiryAt
            }
        }

        return legacyExpiry(context)
    }

    private fun legacyExpiry(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        var firstLaunchTime = prefs.getLong(KEY_FIRST_LAUNCH, -1L)

        if (firstLaunchTime == -1L) {
            firstLaunchTime = System.currentTimeMillis()
            prefs.edit { putLong(KEY_FIRST_LAUNCH, firstLaunchTime) }
        }

        val threeHoursInMillis = 3L * 60L * 60L * 1000L
        return System.currentTimeMillis() - firstLaunchTime > threeHoursInMillis
    }
}