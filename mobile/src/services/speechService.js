import Voice from '@react-native-voice/voice';
import { CONFIG } from '../constants/config';

export function setupSpeechListeners({ onResult, onError, onEnd }) {
  Voice.onSpeechResults = (event) => {
    const text = event?.value?.[0] || '';
    if (text && onResult) onResult(text);
  };
  Voice.onSpeechError = (event) => {
    if (onError) onError(event?.error?.message || 'Speech recognition error');
  };
  Voice.onSpeechEnd = () => {
    if (onEnd) onEnd();
  };
}

export async function startListening(locale = CONFIG.DEFAULT_LOCALE) {
  await Voice.start(locale);
}

export async function stopListening() {
  await Voice.stop();
}

export async function destroySpeech() {
  await Voice.destroy();
  Voice.removeAllListeners();
}
