package com.dkaiassistant

import android.content.Intent
import android.provider.AlarmClock
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AlarmModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AlarmModule"

    @ReactMethod
    fun setAlarm(timeStr: String, label: String, promise: Promise) {
        try {
            val parts = timeStr.lowercase().trim()
            val isPm = parts.contains("pm")
            val isAm = parts.contains("am")
            val clean = parts.replace("am", "").replace("pm", "").trim()
            val split = clean.split(":")
            var hour = split[0].toIntOrNull() ?: 6
            val minute = if (split.size > 1) split[1].toIntOrNull() ?: 0 else 0

            if (isPm && hour < 12) hour += 12
            if (isAm && hour == 12) hour = 0

            val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
                putExtra(AlarmClock.EXTRA_HOUR, hour)
                putExtra(AlarmClock.EXTRA_MINUTES, minute)
                putExtra(AlarmClock.EXTRA_MESSAGE, label)
                putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ALARM_ERROR", e.message, e)
        }
    }
}
