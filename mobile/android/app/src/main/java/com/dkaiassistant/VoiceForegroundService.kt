package com.dkaiassistant

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.facebook.react.ReactApplication
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import org.vosk.android.StorageService

/**
 * Offline Foreground Microphone Service for "Hey Ultron" wake-word detection.
 * Powered by Vosk (Apache 2.0, 100% local on-device, zero accounts, zero cloud upload).
 */
class VoiceForegroundService : Service(), RecognitionListener {
    companion object {
        const val CHANNEL_ID = "ultron_voice_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_STOP = "com.dkaiassistant.ACTION_STOP_VOICE_SERVICE"
        const val WAKE_EVENT = "UltronWakeWordDetected"
        private const val SAMPLE_RATE = 16000.0f
        private const val COOLDOWN_MS = 3500L
    }

    private var voskModel: Model? = null
    private var speechService: SpeechService? = null
    private var lastTriggerTime: Long = 0L

    override fun onCreate() {
        super.onCreate()
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopWakeWordEngine()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        val stopIntent = Intent(this, VoiceForegroundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(
            this,
            0,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val openAppIntent = packageManager.getLaunchIntentForPackage(packageName)
        val openPendingIntent = if (openAppIntent != null) {
            PendingIntent.getActivity(
                this,
                1,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        } else null

        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Ultron · Listening for \"Hey Ultron\"")
            .setContentText("100% offline wake-word engine active (no cloud audio streaming)")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .setContentIntent(openPendingIntent)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPendingIntent)
            .build()

        startForeground(NOTIFICATION_ID, notification)
        startWakeWordEngine()
        return START_STICKY
    }

    private fun updateNotification(statusText: String) {
        try {
            val stopIntent = Intent(this, VoiceForegroundService::class.java).apply {
                action = ACTION_STOP
            }
            val stopPendingIntent = PendingIntent.getService(
                this,
                0,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val openAppIntent = packageManager.getLaunchIntentForPackage(packageName)
            val openPendingIntent = if (openAppIntent != null) {
                PendingIntent.getActivity(
                    this,
                    1,
                    openAppIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
            } else null

            val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Ultron · Offline Wake-Word")
                .setContentText(statusText)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openPendingIntent)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPendingIntent)
                .build()

            val manager = getSystemService(NotificationManager::class.java)
            manager.notify(NOTIFICATION_ID, notification)
        } catch (_err: Exception) {
        }
    }

    private fun startWakeWordEngine() {
        val micGranted = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (!micGranted) {
            updateNotification("Mic permission missing! Allow Microphone in System tab.")
            return
        }
        if (speechService != null) return

        updateNotification("Loading offline voice model...")

        StorageService.unpack(
            this,
            "vosk-model-en-in",
            "model",
            { model ->
                try {
                    voskModel = model
                    // Full vocabulary recognizer avoids dropping OOV word "ultron"
                    val recognizer = Recognizer(model, SAMPLE_RATE)
                    speechService = SpeechService(recognizer, SAMPLE_RATE).apply {
                        startListening(this@VoiceForegroundService)
                    }
                    updateNotification("Active · Say \"Hey Ultron\"")
                } catch (err: Exception) {
                    updateNotification("Wake-word init error: ${err.message ?: "unknown"}")
                }
            },
            { exception ->
                updateNotification("Model error: ${exception.message ?: "unpack failed"}")
            }
        )
    }

    private fun stopWakeWordEngine() {
        try {
            speechService?.stop()
            speechService?.shutdown()
        } catch (_err: Exception) {
        } finally {
            speechService = null
        }
        try {
            voskModel?.close()
        } catch (_err: Exception) {
        } finally {
            voskModel = null
        }
    }

    private val wakePatterns = listOf(
        "hey ultron",
        "ultron",
        "altron",
        "eltron",
        "ultra on",
        "all tron",
        "old tron",
        "hey ultra",
        "hey tron",
        "hi ultron",
        "ok ultron"
    )

    private fun checkWakePhrase(jsonText: String?, field: String) {
        if (jsonText.isNullOrBlank()) return
        val now = System.currentTimeMillis()
        if (now - lastTriggerTime < COOLDOWN_MS) return

        try {
            val phrase = JSONObject(jsonText).optString(field, "").lowercase().trim()
            if (phrase.isNotEmpty() && field == "partial") {
                updateNotification("Listening... ($phrase)")
            }
            if (wakePatterns.any { phrase.contains(it) }) {
                lastTriggerTime = now
                updateNotification("Wake word detected!")
                triggerWakeAction(phrase)
            }
        } catch (_err: Exception) {
            // Ignore malformed recognition JSON
        }
    }

    private fun triggerWakeAction(phrase: String) {
        // Temporarily pause Vosk mic capture so Android SpeechRecognizer can grab the mic cleanly
        try {
            speechService?.setPause(true)
            Handler(Looper.getMainLooper()).postDelayed({
                try {
                    speechService?.setPause(false)
                } catch (_err: Exception) {
                }
            }, 8000L)
        } catch (_err: Exception) {
        }

        // Show sleek floating Ultron popup overlay when permitted (works even when app is closed)
        try {
            if (android.provider.Settings.canDrawOverlays(this)) {
                val popupIntent = Intent(this, UltronPopupService::class.java).apply {
                    putExtra(UltronPopupService.EXTRA_MESSAGE, "At your service. What do you need?")
                }
                startService(popupIntent)
            }
        } catch (_err: Exception) {
        }

        try {
            val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra("wake_phrase", phrase)
            }
            if (launchIntent != null) startActivity(launchIntent)
        } catch (_err: Exception) {
            // Android 12+ may restrict background starts when locked
        }

        try {
            val app = application as? ReactApplication
            val reactContext = app?.reactNativeHost?.reactInstanceManager?.currentReactContext
            reactContext
                ?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit(WAKE_EVENT, phrase)
        } catch (_err: Exception) {
            // React context may not be mounted yet
        }
    }

    override fun onPartialResult(hypothesis: String?) {
        checkWakePhrase(hypothesis, "partial")
    }

    override fun onResult(hypothesis: String?) {
        checkWakePhrase(hypothesis, "text")
    }

    override fun onFinalResult(hypothesis: String?) {
        checkWakePhrase(hypothesis, "text")
    }

    override fun onError(exception: Exception?) {
        // Safe no-op; avoids crashing the foreground service on audio focus interruptions
    }

    override fun onTimeout() {
        // Safe no-op
    }

    override fun onDestroy() {
        stopWakeWordEngine()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Ultron Offline Wake-Word Service",
                NotificationManager.IMPORTANCE_LOW
            )
            channel.description = "Visible notification while Ultron listens offline for 'Hey Ultron'"
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }
}
