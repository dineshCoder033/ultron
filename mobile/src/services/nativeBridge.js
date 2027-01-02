import { NativeModules, Platform } from 'react-native';

const { PhoneModule, AlarmModule, SpeechModule, NotificationModule, AppLauncherModule } = NativeModules;

export async function executeNativeAction(action, params = {}) {
  if (Platform.OS !== 'android') {
    return { status: 'failed', voiceResponse: 'Native phone actions are supported on Android only.' };
  }

  switch (action) {
    case 'OPEN_APP': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      const res = await AppLauncherModule.openApp(params.app_name || '', params.package_name || null);
      if (res?.opened) {
        return {
          status: 'completed',
          result: res,
          voiceResponse: `Opening ${params.app_name}.`,
        };
      }
      return {
        status: 'failed',
        result: res,
        error: 'APP_NOT_INSTALLED',
        voiceResponse: `${params.app_name} is not installed on this device.`,
      };
    }

    case 'OPEN_URL': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      const url = await AppLauncherModule.openUrl(params.url);
      return {
        status: 'completed',
        result: { url },
        voiceResponse: `Opening ${url}.`,
      };
    }

    case 'WEB_SEARCH': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      const url = await AppLauncherModule.webSearch(params.query);
      return {
        status: 'completed',
        result: { query: params.query, url },
        voiceResponse: `Searching the web for ${params.query}.`,
      };
    }

    case 'OPEN_SETTINGS': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      const section = params.section || 'general';
      await AppLauncherModule.openSettings(section);
      return {
        status: 'completed',
        result: { section },
        voiceResponse: `Opening ${section} settings.`,
      };
    }

    case 'TOGGLE_FLASHLIGHT': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      const enabled = params.enabled !== false;
      await AppLauncherModule.toggleFlashlight(enabled);
      return {
        status: 'completed',
        result: { enabled },
        voiceResponse: enabled ? 'Flashlight turned on.' : 'Flashlight turned off.',
      };
    }

    case 'OPEN_CAMERA': {
      if (!AppLauncherModule) throw new Error('AppLauncherModule not linked');
      await AppLauncherModule.openCamera();
      return {
        status: 'completed',
        result: { opened: true },
        voiceResponse: 'Opening camera.',
      };
    }

    case 'MAKE_CALL':
      if (!PhoneModule) throw new Error('PhoneModule not linked');
      await PhoneModule.dialNumber(params.phone || params.contact_name);
      return {
        status: 'completed',
        voiceResponse: `Opening dialer for ${params.contact_name}.`,
      };

    case 'SEND_SMS':
      if (!PhoneModule) throw new Error('PhoneModule not linked');
      await PhoneModule.sendSms(params.phone || params.contact_name, params.message);
      return {
        status: 'completed',
        voiceResponse: `SMS composer opened for ${params.contact_name}.`,
      };

    case 'SET_ALARM':
      if (!AlarmModule) throw new Error('AlarmModule not linked');
      await AlarmModule.setAlarm(params.time, params.label || 'Ultron Alarm');
      return {
        status: 'completed',
        voiceResponse: `Your alarm has been scheduled for ${params.time}.`,
      };

    case 'GET_BATTERY':
      if (!PhoneModule) throw new Error('PhoneModule not linked');
      const battery = await PhoneModule.getBatteryInfo();
      return {
        status: 'completed',
        result: battery,
        voiceResponse: `Your battery is at ${battery.level} percent${battery.isCharging ? ' and charging' : ''}.`,
      };

    case 'READ_NOTIFICATIONS':
      if (!NotificationModule) {
        return {
          status: 'failed',
          voiceResponse: 'Notification access listener is not linked yet.',
        };
      }
      const list = await NotificationModule.getRecentNotifications(params.limit || 5);
      return {
        status: 'completed',
        result: { notifications: list },
        voiceResponse: list.length
          ? `You have ${list.length} recent notifications. Latest: ${list[0].title} — ${list[0].text}`
          : 'You have no recent notifications.',
      };

    default:
      throw new Error(`Unknown native action: ${action}`);
  }
}

export async function startBackgroundVoiceService() {
  if (SpeechModule?.startForegroundService) {
    return SpeechModule.startForegroundService();
  }
  return false;
}

export async function stopBackgroundVoiceService() {
  if (SpeechModule?.stopForegroundService) {
    return SpeechModule.stopForegroundService();
  }
  return false;
}

export async function openBatteryOptimizationSettings() {
  if (SpeechModule?.openBatteryOptimizationSettings) {
    return SpeechModule.openBatteryOptimizationSettings();
  }
  return false;
}

export async function openAndroidSettings(section = 'general') {
  if (AppLauncherModule?.openSettings) {
    return AppLauncherModule.openSettings(section);
  }
  return false;
}

export async function openOverlaySettings() {
  if (SpeechModule?.openOverlaySettings) {
    return SpeechModule.openOverlaySettings();
  }
  return false;
}
