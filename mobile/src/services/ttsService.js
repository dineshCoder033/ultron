import Tts from 'react-native-tts';
import RNFS from 'react-native-fs';
import Sound from 'react-native-sound';
import { CONFIG, loadApiBaseUrl } from '../constants/config';

Sound.setCategory('Playback', true);

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes) {
  let output = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;
    const triple = (b1 << 16) | (b2 << 8) | b3;
    output += BASE64_CHARS[(triple >> 18) & 0x3f];
    output += BASE64_CHARS[(triple >> 12) & 0x3f];
    output += i + 1 < len ? BASE64_CHARS[(triple >> 6) & 0x3f] : '=';
    output += i + 2 < len ? BASE64_CHARS[triple & 0x3f] : '=';
  }
  return output;
}

let useCustomVoice = true;
let activeProfileId = null;
let voiceRate = 0.46; // Measured, confident Ultron pace
let voicePitch = 0.82; // Deeper original AI tone
let activeSound = null;
let isSpeakingNow = false;

export function configureTts({
  customVoiceEnabled = true,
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
    // Ignore if idle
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

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.ok && contentType.includes('audio/') && isSpeakingNow) {
        const buffer = await response.arrayBuffer();
        const base64 = bytesToBase64(new Uint8Array(buffer));
        const targetPath = `${RNFS.CachesDirectoryPath}/ultron_reply_${Date.now()}.mp3`;
        await RNFS.writeFile(targetPath, base64, 'base64');

        await new Promise((resolve, reject) => {
          if (!isSpeakingNow) return resolve();
          const sound = new Sound(targetPath, '', (err) => {
            if (err) return reject(err);
            activeSound = sound;
            sound.setVolume(1.0);
            sound.play((ok) => {
              sound.release();
              RNFS.unlink(targetPath).catch(() => {});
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
      Tts.getInitStatus()
        .then(() => {
          Tts.setDefaultLanguage(language).catch(() => {});
          Tts.setDefaultRate(voiceRate, true).catch(() => {});
          Tts.setDefaultPitch(voicePitch).catch(() => {});
          Tts.speak(text);
        })
        .catch(() => {
          Tts.speak(text);
        });
    } catch (_err) {
      cleanup();
    }
  });
}
