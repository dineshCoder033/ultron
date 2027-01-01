package com.dkaiassistant

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.CopyOnWriteArrayList

data class NotificationItem(val app: String, val title: String, val text: String, val timestamp: Long)

class NotificationListener : NotificationListenerService() {
    companion object {
        val recentNotifications = CopyOnWriteArrayList<NotificationItem>()
        private const val MAX_ITEMS = 25
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        sbn ?: return
        val extras = sbn.notification.extras
        val title = extras.getString("android.title") ?: return
        val text = extras.getCharSequence("android.text")?.toString() ?: ""

        recentNotifications.add(
            0,
            NotificationItem(
                app = sbn.packageName ?: "unknown",
                title = title,
                text = text,
                timestamp = sbn.postTime
            )
        )
        while (recentNotifications.size > MAX_ITEMS) {
            recentNotifications.removeAt(recentNotifications.size - 1)
        }
    }
}
