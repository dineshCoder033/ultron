import axios from 'axios';
import { CONFIG } from '../constants/config';

const api = axios.create({
  baseURL: CONFIG.API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export async function sendAssistantCommand({ transcript, locale = CONFIG.DEFAULT_LOCALE, confirmed = false }) {
  const { data } = await api.post('/assistant/command', {
    transcript,
    locale,
    source: 'voice',
    confirmed,
  });
  return data.task;
}

export async function confirmAssistantTask(taskId) {
  const { data } = await api.post(`/tasks/${taskId}/confirm`);
  return data.task;
}

export async function reportNativeTaskResult(taskId, payload) {
  const { data } = await api.post(`/tasks/${taskId}/report`, payload);
  return data.task;
}

export async function fetchTaskHistory(limit = 30) {
  const { data } = await api.get('/assistant/history', { params: { limit } });
  return data.tasks || [];
}

export async function fetchIntegrationsStatus() {
  const { data } = await api.get('/integrations/status');
  return data.integrations || {};
}

export async function fetchDailySummary() {
  const { data } = await api.get('/reports/daily');
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export default api;
