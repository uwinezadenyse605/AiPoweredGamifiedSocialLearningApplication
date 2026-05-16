package com.data.ai.aiquizapp.notification

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class DailyReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Log.d("DailyReminderReceiver", "onReceive called - alarm fired!")

        MissionNotificationManager.createNotificationChannel(context)

        val prefs = context.getSharedPreferences("admin_settings_prefs", Context.MODE_PRIVATE)
        val notificationsEnabled = prefs.getBoolean("notificationsEnabled", true)
        Log.d("DailyReminderReceiver", "notificationsEnabled=$notificationsEnabled")
        if (!notificationsEnabled) {
            Log.d("DailyReminderReceiver", "Notifications disabled, returning early")
            return
        }

        NotificationScheduler.scheduleNextDailyReminder(context)

        val title = prefs.getString("notificationTitle", "Daily Challenge!") ?: "Daily Challenge!"
        val body = prefs.getString(
            "notificationBody",
            "Your custom cipher mission is ready for you. Come and earn some points!"
        ) ?: "Your custom cipher mission is ready for you. Come and earn some points!"

        Log.d("DailyReminderReceiver", "Showing daily notification: $title")
        MissionNotificationManager.showNotification(
            context,
            title,
            body,
            1001
        )
        
        Log.d("DailyReminderReceiver", "onReceive completed")
    }
}

