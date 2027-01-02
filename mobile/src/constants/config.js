import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL_STORAGE_KEY = '@ultron_api_base_url';
const DEFAULT_API_BASE_URL = 'https://ultron-ai-backend-alxt.onrender.com/api/v1';

let cachedApiBaseUrl = DEFAULT_API_BASE_URL;

export const CONFIG = {
  // Default URL for Android Emulator; override anytime in Settings → Backend Server URL
  API_BASE_URL: DEFAULT_API_BASE_URL,
  DEFAULT_LOCALE: 'en-IN',
  SUPPORTED_LANGUAGES: [
    { code: 'en-IN', label: 'English (India)' },
    { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
    { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  ],
};

export function normalizeApiBaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return DEFAULT_API_BASE_URL;
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
}

export async function loadApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    if (saved) {
      cachedApiBaseUrl = normalizeApiBaseUrl(saved);
    }
  } catch (_err) {
    // Fall back to default URL
  }
  return cachedApiBaseUrl;
}

export function getApiBaseUrlSync() {
  return cachedApiBaseUrl;
}

export async function setApiBaseUrl(rawUrl) {
  const normalized = normalizeApiBaseUrl(rawUrl);
  cachedApiBaseUrl = normalized;
  CONFIG.API_BASE_URL = normalized;
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, normalized);
  return normalized;
}
