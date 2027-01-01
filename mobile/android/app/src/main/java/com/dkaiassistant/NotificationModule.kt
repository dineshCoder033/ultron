package com.dkaiassistant

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class NotificationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "NotificationModule"

    @ReactMethod
    fun getRecentNotifications(limit: Int, promise: Promise) {
        try {
            val arr = Arguments.createArray()
            val items = NotificationListener.recentNotifications.take(limit)
            for (item in items) {
                val map = Arguments.createMap().apply {
                    putString("app", item.app)
                    putString("title", item.title)
                    putString("text", item.text)
                    putDouble("timestamp", item.timestamp.toDouble())
                }
                arr.pushMap(map)
            }
            promise.resolve(arr)
        } catch (e: Exception) {
            promise.reject("NOTIFICATION_ERROR", e.message, e)
        }
    }
}
