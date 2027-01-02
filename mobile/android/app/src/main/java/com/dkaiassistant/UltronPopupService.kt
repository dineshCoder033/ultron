package com.dkaiassistant

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Compact Google Assistant-style floating popup overlay in Ultron black/crimson theme.
 * Displays over other apps when "Hey Ultron" is detected while the app is closed.
 * Requires user-granted SYSTEM_ALERT_WINDOW ("Display over other apps") permission.
 */
class UltronPopupService : Service() {
    companion object {
        const val EXTRA_MESSAGE = "popup_message"
        private const val AUTO_DISMISS_MS = 10000L
    }

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private val handler = Handler(Looper.getMainLooper())
    private val dismissRunnable = Runnable { stopSelf() }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return START_NOT_STICKY
        }

        val message = intent?.getStringExtra(EXTRA_MESSAGE)
            ?: "At your service. Listening for your command..."

        showOverlay(message)
        handler.removeCallbacks(dismissRunnable)
        handler.postDelayed(dismissRunnable, AUTO_DISMISS_MS)
        return START_NOT_STICKY
    }

    private fun dp(value: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP,
        value.toFloat(),
        resources.displayMetrics
    ).toInt()

    private fun showOverlay(message: String) {
        removeOverlay()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(16), dp(18), dp(16))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F50B0B0F"))
                cornerRadius = dp(20).toFloat()
                setStroke(dp(2), Color.parseColor("#FF1E2D"))
            }
            elevation = dp(12).toFloat()
        }

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val titleView = TextView(this).apply {
            text = "●  ULTRON"
            setTextColor(Color.parseColor("#FF1E2D"))
            textSize = 14f
            letterSpacing = 0.22f
            paint.isFakeBoldText = true
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }

        val closeBtn = TextView(this).apply {
            text = "✕"
            setTextColor(Color.parseColor("#A1A1AA"))
            textSize = 16f
            setPadding(dp(10), dp(2), dp(4), dp(2))
            setOnClickListener { stopSelf() }
        }

        headerRow.addView(titleView)
        headerRow.addView(closeBtn)

        val msgView = TextView(this).apply {
            text = message
            setTextColor(Color.parseColor("#F5F5F7"))
            textSize = 14f
            setPadding(0, dp(10), 0, dp(12))
        }

        val openBtn = TextView(this).apply {
            text = "OPEN ULTRON"
            setTextColor(Color.WHITE)
            textSize = 12f
            letterSpacing = 0.14f
            gravity = Gravity.CENTER
            paint.isFakeBoldText = true
            setPadding(dp(12), dp(10), dp(12), dp(10))
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF1E2D"))
                cornerRadius = dp(10).toFloat()
            }
            setOnClickListener {
                val launch = packageManager.getLaunchIntentForPackage(packageName)?.apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                }
                if (launch != null) startActivity(launch)
                stopSelf()
            }
        }

        container.addView(headerRow)
        container.addView(msgView)
        container.addView(openBtn)

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM
            y = dp(24)
            horizontalMargin = 0.04f
        }

        overlayView = container
        try {
            windowManager?.addView(container, params)
        } catch (_err: Exception) {
            stopSelf()
        }
    }

    private fun removeOverlay() {
        overlayView?.let { view ->
            try {
                windowManager?.removeView(view)
            } catch (_err: Exception) {
            }
        }
        overlayView = null
    }

    override fun onDestroy() {
        handler.removeCallbacks(dismissRunnable)
        removeOverlay()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
