import Tts from 'react-native-tts';
import RNFS from 'react-native-fs';
import Sound from 'react-native-sound';
import { CONFIG } from '../constants/config';

Sound.setCategory('Playback');

let useCustomVoice = false;
let activeProfileId = null;

export function configureTts({ customVoiceEnabled = false, profileId = null, language = CONFIG.DEFAULT_LOCALE }) {
  useCustomVoice = customVoiceEnabled;
  activeProfileId = profileId;
  Tts.setDefaultLanguage(language).catch(() => {});
  Tts.setDefaultRate(0.5);
}

export async function speakText(text, language = CONFIG.DEFAULT_LOCALE) {
  if (!text) return;

  if (useCustomVoice) {
    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}/voice/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, profileId: activeProfileId, language }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('audio/')) {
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
          const sound = new Sound(targetPath, '', (err) => {
            if (err) return reject(err);
            sound.play((ok) => {
              sound.release();
              if (ok) resolve();
              else reject(new Error('Playback failed'));
            });
          });
        });
        return;
      }
    } catch (_err) {
      // Automatic fallback to fast Android TTS when offline or provider is mock
    }
  }

  Tts.stop();
  Tts.speak(text);
}
