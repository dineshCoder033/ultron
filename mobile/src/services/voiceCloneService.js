import axios from 'axios';
import DocumentPicker from 'react-native-document-picker';
import { CONFIG } from '../constants/config';

export async function pickVoiceSample() {
  return DocumentPicker.pickSingle({
    type: [DocumentPicker.types.audio, DocumentPicker.types.video],
  });
}

export async function uploadCustomVoiceSample({ file, name = 'My Voice', consentConfirmed = false }) {
  const formData = new FormData();
  formData.append('name', name);
  formData.append('consentConfirmed', String(consentConfirmed));
  formData.append('audio', {
    uri: file.uri,
    type: file.type || 'audio/mpeg',
    name: file.name || 'voice-sample.mp3',
  });

  const { data } = await axios.post(`${CONFIG.API_BASE_URL}/voice/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return data.profile;
}

export async function listVoiceProfiles() {
  const { data } = await axios.get(`${CONFIG.API_BASE_URL}/voice/profiles`);
  return data.profiles || [];
}

export async function deleteVoiceProfile(profileId) {
  const { data } = await axios.delete(`${CONFIG.API_BASE_URL}/voice/${profileId}`);
  return data;
}
