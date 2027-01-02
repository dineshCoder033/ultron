package com.dkaiassistant

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

/**
 * Foreground Microphone Service for Ultron background voice mode.
 *
 * Wake-word integration note:
 * This service provides the compliant Android foreground notification,
 * privacy stop action, and START_STICKY recovery lifecycle. It does NOT
 * secretly record or stream audio to the cloud.
 *
 * Plug in Picovoice Porcupine (.ppn model + AccessKey) or an offline ONNX
 * wake-word detector inside `startWakeWordEngine()` when credentials/model
 * assets are supplied.
 */
class VoiceForegroundService : Service() {
    companion object {
        const val CHANNEL_ID = "ultron_voice_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_STOP = "com.dkaiassistant.ACTION_STOP_VOICE_SERVICE"
    }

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
            .setContentTitle("Ultron Voice Service")
            .setContentText("Background mode active · Local wake-word ready (no cloud audio streaming)")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .setContentIntent(openPendingIntent)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPendingIntent)
            .build()

        startForeground(NOTIFICATION_ID, notification)
        startWakeWordEngine()
        return START_STICKY
    }

    private fun startWakeWordEngine() {
        // Offline wake-word engine hook (Porcupine / openWakeWord).
        // Intentionally does not upload microphone audio to any cloud API.
    }

    private fun stopWakeWordEngine() {
        // Cleanly release local wake-word audio resources when connected.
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
                "Ultron Background Voice Mode",
                NotificationManager.IMPORTANCE_LOW
            )
            channel.description = "Visible notification while Ultron background voice mode is enabled"
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }
}
