import Tts from 'react-native-tts';
import RNFS from 'react-native-fs';
import Sound from 'react-native-sound';
import { CONFIG, loadApiBaseUrl } from '../constants/config';

Sound.setCategory('Playback');

let useCustomVoice = true;
let activeProfileId = null;
let voiceRate = 0.46; // Measured, confident Ultron pace
let voicePitch = 0.85; // Slightly deeper original AI tone
let activeSound = null;
let isSpeakingNow = false;

export function configureTts({
  customVoiceEnabled = false,
  profileId = null,
  language = CONFIG.DEFAULT_LOCALE,
  rate = voiceRate,
  pitch = voicePitch,
}) {
  useCustomVoice = customVoiceEnabled;
  activeProfileId = profileId;
  voiceRate = rate;
  voicePitch = pitch;
  Tts.setDefaultLanguage(language).catch(() => {});
  Tts.setDefaultRate(voiceRate, true).catch(() => {});
  Tts.setDefaultPitch(voicePitch).catch(() => {});
}

export function stopSpeaking() {
  isSpeakingNow = false;
  try {
    Tts.stop();
  } catch (_err) {
    // Ignore stop error if idle
  }
  if (activeSound) {
    try {
      activeSound.stop(() => {
        activeSound?.release();
        activeSound = null;
      });
    } catch (_err) {
      activeSound = null;
    }
  }
}

export function getIsSpeaking() {
  return isSpeakingNow;
}

export async function speakText(text, language = CONFIG.DEFAULT_LOCALE) {
  if (!text) return;
  stopSpeaking();
  isSpeakingNow = true;

  if (useCustomVoice) {
    try {
      const baseUrl = await loadApiBaseUrl();
      const response = await fetch(`${baseUrl}/voice/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, profileId: activeProfileId, language }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('audio/') && isSpeakingNow) {
        const buffer = await response.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i += 1) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = global.btoa(binary);
        const targetPath = `${RNFS.CachesDirectoryPath}/ultron_reply.mp3`;
        await RNFS.writeFile(targetPath, base64, 'base64');

        await new Promise((resolve, reject) => {
          if (!isSpeakingNow) return resolve();
          const sound = new Sound(targetPath, '', (err) => {
            if (err) return reject(err);
            activeSound = sound;
            sound.play((ok) => {
              sound.release();
              if (activeSound === sound) activeSound = null;
              isSpeakingNow = false;
              if (ok) resolve();
              else reject(new Error('Playback failed'));
            });
          });
        });
        return;
      }
    } catch (_err) {
      // Automatic fallback to local Android TTS when offline or provider unavailable
    }
  }

  return new Promise((resolve) => {
    let settled = false;
    let finishSub = null;
    let cancelSub = null;
    let errorSub = null;
    let timeoutId = null;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      isSpeakingNow = false;
      if (timeoutId) clearTimeout(timeoutId);
      finishSub?.remove?.();
      cancelSub?.remove?.();
      errorSub?.remove?.();
      resolve();
    };

    try {
      finishSub = Tts.addEventListener('tts-finish', cleanup);
      cancelSub = Tts.addEventListener('tts-cancel', cleanup);
      errorSub = Tts.addEventListener('tts-error', cleanup);
      timeoutId = setTimeout(cleanup, 6000);
      Tts.setDefaultLanguage(language).catch(() => {});
      Tts.setDefaultRate(voiceRate, true).catch(() => {});
      Tts.setDefaultPitch(voicePitch).catch(() => {});
      Tts.speak(text);
    } catch (_err) {
      cleanup();
    }
  });
}
