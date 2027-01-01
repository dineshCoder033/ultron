import { NativeModules, Platform } from 'react-native';

const { PhoneModule, AlarmModule, SpeechModule, NotificationModule } = NativeModules;

export async function executeNativeAction(action, params = {}) {
  if (Platform.OS !== 'android') {
    return { status: 'failed', voiceResponse: 'Native phone actions are supported on Android only.' };
  }

  switch (action) {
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
