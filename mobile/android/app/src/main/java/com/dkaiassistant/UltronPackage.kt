package com.dkaiassistant

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class UltronPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> = listOf(
        PhoneModule(reactContext),
        AlarmModule(reactContext),
        SpeechModule(reactContext),
        NotificationModule(reactContext),
        AppLauncherModule(reactContext)
    )

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
