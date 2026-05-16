package com.data.ai.aiquizapp.analytics

import android.content.Context
import android.os.Bundle
import android.util.Log
import com.google.firebase.analytics.FirebaseAnalytics
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.File
import java.io.IOException

object MissionAnalytics {

    private var analytics: FirebaseAnalytics? = null
    private var appContext: Context? = null
    private var debugEnabled: Boolean = false
    private val lastEvents: MutableList<Pair<String, Bundle>> = mutableListOf()
    private const val TAG = "MissionAnalytics"

    fun initialize(context: Context) {
        if (analytics == null) {
            analytics = FirebaseAnalytics.getInstance(context.applicationContext)
            appContext = context.applicationContext
        }
    }

    fun logMissionStarted(topic: String, missionId: String) {
        logEvent("mission_started") {
            putString("topic", topic)
            putString("mission_id", missionId)
        }
    }

    fun logMissionChoiceSelected(topic: String, missionId: String, roundId: String, isCorrect: Boolean) {
        logEvent("mission_choice_selected") {
            putString("topic", topic)
            putString("mission_id", missionId)
            putString("round_id", roundId)
            putString("result", if (isCorrect) "correct" else "incorrect")
        }
    }

    fun logMissionCompleted(topic: String, missionId: String, score: Int, hintsUsed: Int) {
        logEvent("mission_completed") {
            putString("topic", topic)
            putString("mission_id", missionId)
            putLong("score", score.toLong())
            putLong("hints_used", hintsUsed.toLong())
        }
    }

    fun logMissionAbandoned(topic: String, missionId: String, currentRoundIndex: Int) {
        logEvent("mission_abandoned") {
            putString("topic", topic)
            putString("mission_id", missionId)
            putLong("current_round_index", currentRoundIndex.toLong())
        }
    }

    private fun logEvent(name: String, builder: Bundle.() -> Unit) {
        val bundle = Bundle().apply(builder)
        val instance = analytics

        // Capture locally when debug mode is enabled
        if (debugEnabled) {
            try {
                synchronized(lastEvents) {
                    lastEvents.add(name to Bundle(bundle))
                }
                Log.d(TAG, "[DEBUG] Event: $name params=${bundle.toString()}")
            } catch (t: Throwable) {
                Log.w(TAG, "Failed to capture debug event: $name", t)
            }
        }

        instance?.logEvent(name, bundle)
    }

    /**
     * Enable or disable local debug capture of analytics events.
     * When enabled, events are stored in memory and can be dumped to a file via [dumpDebugEventsToFile].
     */
    fun setDebugEnabled(enabled: Boolean) {
        debugEnabled = enabled
    }

    /**
     * Returns a snapshot of captured events (name -> params) while debug mode was enabled.
     */
    fun getCapturedEventsSnapshot(): List<Pair<String, Bundle>> {
        synchronized(lastEvents) {
            return lastEvents.toList()
        }
    }

    /**
     * Dump captured events to a JSON file in app files directory. Returns the absolute file path on success.
     */
    fun dumpDebugEventsToFile(): String? {
        val ctx = appContext ?: return null
        val arr = JSONArray()
        try {
            synchronized(lastEvents) {
                for ((name, bundle) in lastEvents) {
                    val obj = JSONObject()
                    obj.put("name", name)
                    val params = JSONObject()
                    for (key in bundle.keySet()) {
                        try {
                            params.put(key, bundle.get(key))
                        } catch (e: JSONException) {
                            params.put(key, bundle.get(key).toString())
                        }
                    }
                    obj.put("params", params)
                    arr.put(obj)
                }
            }

            val outFile = File(ctx.filesDir, "mission_analytics_debug.json")
            outFile.writeText(arr.toString(2))
            Log.i(TAG, "Dumped ${arr.length()} debug events to ${outFile.absolutePath}")
            return outFile.absolutePath
        } catch (e: IOException) {
            Log.w(TAG, "Failed to write debug events file", e)
            return null
        } catch (e: JSONException) {
            Log.w(TAG, "Failed to serialize debug events", e)
            return null
        }
    }
}