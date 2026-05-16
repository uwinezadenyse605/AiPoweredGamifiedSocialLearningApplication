package com.data.ai.aiquizapp.notification

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import com.data.ai.aiquizapp.data.model.AdminAppSettings
import com.google.firebase.firestore.FirebaseFirestore
import java.util.Calendar
import androidx.core.content.edit

object NotificationScheduler {

    private const val PREFS_NAME = "admin_settings_prefs"
    private const val KEY_ENABLED = "notificationsEnabled"
    private const val KEY_TITLE = "notificationTitle"
    private const val KEY_BODY = "notificationBody"
    private const val KEY_NEXT_REMINDER_AT = "nextReminderAt"
    private const val DAILY_REQUEST_CODE = 0

    fun syncDailyReminder(context: Context) {
        Log.d("NotificationScheduler", "syncDailyReminder called - fetching admin settings")
        val db = FirebaseFirestore.getInstance()
        db.collection("admin").document("settings")
            .get()
            .addOnSuccessListener { snapshot ->
                val settings = snapshot.toObject(AdminAppSettings::class.java) ?: AdminAppSettings()
                Log.d("NotificationScheduler", "Admin settings fetched: enabled=${settings.notificationsEnabled}")
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                prefs.edit {
                    putBoolean(KEY_ENABLED, settings.notificationsEnabled)
                        .putString(KEY_TITLE, settings.notificationTitle)
                        .putString(KEY_BODY, settings.notificationBody)
                }

                if (settings.notificationsEnabled) {
                    Log.d("NotificationScheduler", "Notifications enabled - scheduling daily reminder")
                    scheduleNextDailyReminder(context)
                } else {
                    Log.d("NotificationScheduler", "Notifications disabled - cancelling daily reminder")
                    cancelDailyReminder(context)
                }
            }
            .addOnFailureListener { error ->
                Log.w("NotificationScheduler", "Failed to sync admin settings for notifications", error)
                Log.d("NotificationScheduler", "Fallback: scheduling daily reminder despite sync failure")
                scheduleNextDailyReminder(context)
            }
    }

    fun scheduleNextDailyReminder(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, DailyReminderReceiver::class.java)
        
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            DAILY_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val calendar = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 8)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            if (before(Calendar.getInstance())) {
                add(Calendar.DAY_OF_MONTH, 1)
            }
        }

        val triggerAtMillis = calendar.timeInMillis
        Log.d("NotificationScheduler", "Scheduling reminder for: ${java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date(triggerAtMillis))}")

        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit {
                putLong(KEY_NEXT_REMINDER_AT, triggerAtMillis)
            }

        alarmManager.cancel(pendingIntent)

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
                alarmManager.setAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
                Log.w("NotificationScheduler", "Exact alarm permission missing; scheduled inexact one-shot reminder")
            } else {
                alarmManager.setExactAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
                Log.d("NotificationScheduler", "Scheduled exact one-shot daily reminder for 08:00 AM")
            }
        } catch (e: Exception) {
            Log.w("NotificationScheduler", "Failed to schedule daily reminder", e)
        }
    }

    private fun cancelDailyReminder(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, DailyReminderReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            DAILY_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        alarmManager.cancel(pendingIntent)
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit {
                remove(KEY_NEXT_REMINDER_AT)
            }
        Log.d("NotificationScheduler", "Cancelled daily reminder")
    }

    fun getNextReminderLabel(context: Context): String? {
        val nextReminderAt = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_NEXT_REMINDER_AT, -1L)
        if (nextReminderAt <= 0L) return null

        val formatter = java.text.SimpleDateFormat("EEE, dd MMM yyyy • hh:mm a", java.util.Locale.getDefault())
        return formatter.format(java.util.Date(nextReminderAt))
    }
}
