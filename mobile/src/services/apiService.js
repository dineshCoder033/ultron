import axios from 'axios';
import { CONFIG, loadApiBaseUrl } from '../constants/config';

const api = axios.create({
  baseURL: CONFIG.API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (reqConfig) => {
  const baseURL = await loadApiBaseUrl();
  reqConfig.baseURL = baseURL;
  return reqConfig;
});

function formatApiError(err) {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === 'ECONNABORTED') return 'Backend request timed out. Check your server URL.';
  if (err?.message === 'Network Error') {
    return 'Cannot reach Ultron backend. Update Backend Server URL in Settings.';
  }
  return err?.message || 'Unexpected network error.';
}

export async function sendAssistantCommand({ transcript, locale = CONFIG.DEFAULT_LOCALE, confirmed = false }) {
  try {
    const { data } = await api.post('/assistant/command', {
      transcript,
      locale,
      source: 'voice',
      confirmed,
    });
    return data.task;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function confirmAssistantTask(taskId) {
  try {
    const { data } = await api.post(`/tasks/${taskId}/confirm`);
    return data.task;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function reportNativeTaskResult(taskId, payload) {
  try {
    const { data } = await api.post(`/tasks/${taskId}/report`, payload);
    return data.task;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function fetchTaskHistory(limit = 30) {
  try {
    const { data } = await api.get('/assistant/history', { params: { limit } });
    return data.tasks || [];
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function fetchIntegrationsStatus() {
  try {
    const { data } = await api.get('/integrations/status');
    return data.integrations || {};
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function fetchDailySummary() {
  try {
    const { data } = await api.get('/reports/daily');
    return data;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function fetchHealth(overrideBaseUrl) {
  try {
    if (overrideBaseUrl) {
      const { data } = await axios.get(`${overrideBaseUrl}/health`, { timeout: 8000 });
      return data;
    }
    const { data } = await api.get('/health', { timeout: 8000 });
    return data;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function fetchMemories() {
  try {
    const { data } = await api.get('/memory');
    return data.memories || [];
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function saveMemoryItem({ category = 'fact', key, value, pinned = false }) {
  try {
    const { data } = await api.post('/memory', { category, key, value, pinned });
    return data.memory;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function deleteMemoryItem(memoryId) {
  try {
    const { data } = await api.delete(`/memory/${memoryId}`);
    return data;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function clearAllMemories() {
  try {
    const { data } = await api.delete('/memory');
    return data;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export async function clearAllConversations() {
  try {
    const { data } = await api.delete('/conversations');
    return data;
  } catch (err) {
    throw new Error(formatApiError(err));
  }
}

export default api;
