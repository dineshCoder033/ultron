import axios from 'axios';
import DocumentPicker from 'react-native-document-picker';
import { loadApiBaseUrl } from '../constants/config';

export async function pickVoiceSample() {
  return DocumentPicker.pickSingle({
    type: [DocumentPicker.types.audio, DocumentPicker.types.video],
  });
}

export async function uploadCustomVoiceSample({ file, name = 'My Voice', consentConfirmed = false }) {
  const baseUrl = await loadApiBaseUrl();
  const formData = new FormData();
  formData.append('name', name);
  formData.append('consentConfirmed', String(consentConfirmed));
  formData.append('audio', {
    uri: file.uri,
    type: file.type || 'audio/mpeg',
    name: file.name || 'voice-sample.mp3',
  });

  const { data } = await axios.post(`${baseUrl}/voice/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return data.profile;
}

export async function listVoiceProfiles() {
  const baseUrl = await loadApiBaseUrl();
  const { data } = await axios.get(`${baseUrl}/voice/profiles`);
  return data.profiles || [];
}

export async function deleteVoiceProfile(profileId) {
  const baseUrl = await loadApiBaseUrl();
  const { data } = await axios.delete(`${baseUrl}/voice/${profileId}`);
  return data;
}
