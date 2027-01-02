package com.dkaiassistant

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.Uri
import android.provider.MediaStore
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.net.URLEncoder

class AppLauncherModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AppLauncherModule"

    private val knownPackages = mapOf(
        "chrome" to "com.android.chrome",
        "google chrome" to "com.android.chrome",
        "youtube" to "com.google.android.youtube",
        "whatsapp" to "com.whatsapp",
        "spotify" to "com.spotify.music",
        "instagram" to "com.instagram.android",
        "gmail" to "com.google.android.gm",
        "mail" to "com.google.android.gm",
        "maps" to "com.google.android.apps.maps",
        "google maps" to "com.google.android.apps.maps",
        "calendar" to "com.google.android.calendar",
        "play store" to "com.android.vending",
        "telegram" to "org.telegram.messenger",
        "calculator" to "com.google.android.calculator",
        "clock" to "com.google.android.deskclock"
    )

    @ReactMethod
    fun openApp(appName: String, packageHint: String?, promise: Promise) {
        try {
            val pm = reactContext.packageManager
            val cleanName = appName.trim().lowercase()
            val candidatePkg = packageHint?.takeIf { it.isNotBlank() } ?: knownPackages[cleanName]

            var launchIntent: Intent? = null
            var resolvedPkg: String? = null

            if (candidatePkg != null) {
                launchIntent = pm.getLaunchIntentForPackage(candidatePkg)
                if (launchIntent != null) resolvedPkg = candidatePkg
            }

            if (launchIntent == null) {
                val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
                    addCategory(Intent.CATEGORY_LAUNCHER)
                }
                val resolvedApps = pm.queryIntentActivities(mainIntent, 0)
                val match = resolvedApps.firstOrNull { info ->
                    val label = info.loadLabel(pm).toString().lowercase()
                    label == cleanName || label.contains(cleanName)
                }
                if (match != null) {
                    resolvedPkg = match.activityInfo.packageName
                    launchIntent = pm.getLaunchIntentForPackage(resolvedPkg)
                }
            }

            val result = Arguments.createMap()
            if (launchIntent != null && resolvedPkg != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(launchIntent)
                result.putBoolean("opened", true)
                result.putString("packageName", resolvedPkg)
                result.putString("appName", appName)
                promise.resolve(result)
            } else {
                result.putBoolean("opened", false)
                result.putBoolean("notInstalled", true)
                result.putString("appName", appName)
                promise.resolve(result)
            }
        } catch (e: Exception) {
            promise.reject("OPEN_APP_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openPlayStore(query: String, promise: Promise) {
        try {
            val encoded = URLEncoder.encode(query.trim(), "UTF-8")
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/search?q=$encoded&c=apps")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("PLAY_STORE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openUrl(url: String, promise: Promise) {
        try {
            val trimmed = url.trim()
            val normalized = if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                trimmed
            } else {
                "https://$trimmed"
            }
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(normalized)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(normalized)
        } catch (e: Exception) {
            promise.reject("OPEN_URL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun webSearch(query: String, promise: Promise) {
        try {
            val encoded = URLEncoder.encode(query.trim(), "UTF-8")
            val url = "https://www.google.com/search?q=$encoded"
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(url)
        } catch (e: Exception) {
            promise.reject("WEB_SEARCH_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openSettings(section: String, promise: Promise) {
        try {
            val action = when (section.trim().lowercase()) {
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
                "sound" -> Settings.ACTION_SOUND_SETTINGS
                "battery" -> Settings.ACTION_BATTERY_SAVER_SETTINGS
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "notifications", "notification" -> Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
                "apps" -> Settings.ACTION_APPLICATION_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            val intent = Intent(action).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(action)
        } catch (e: Exception) {
            promise.reject("OPEN_SETTINGS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun toggleFlashlight(enabled: Boolean, promise: Promise) {
        try {
            val cameraManager = reactContext.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val cameraId = cameraManager.cameraIdList.firstOrNull { id ->
                val chars = cameraManager.getCameraCharacteristics(id)
                chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            }
            if (cameraId == null) {
                promise.reject("NO_FLASH", "No flashlight hardware available on this device")
                return
            }
            cameraManager.setTorchMode(cameraId, enabled)
            promise.resolve(enabled)
        } catch (e: Exception) {
            promise.reject("FLASHLIGHT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openCamera(promise: Promise) {
        try {
            val intent = Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("OPEN_CAMERA_ERROR", e.message, e)
        }
    }
}
