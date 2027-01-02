import React, { useEffect, useState } from 'react';
import {
  Alert,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CONFIG, loadApiBaseUrl, setApiBaseUrl } from '../constants/config';
import { THEME } from '../constants/theme';
import { fetchHealth } from '../services/apiService';
import {
  deleteVoiceProfile,
  listVoiceProfiles,
  pickVoiceSample,
  uploadCustomVoiceSample,
} from '../services/voiceCloneService';
import { configureTts, speakText, stopSpeaking } from '../services/ttsService';
import {
  openAndroidSettings,
  openBatteryOptimizationSettings,
  startBackgroundVoiceService,
  stopBackgroundVoiceService,
} from '../services/nativeBridge';

const VOICE_PRESETS = [
  { id: 'ultron_deep', label: 'Deep Ultron', rate: 0.46, pitch: 0.82 },
  { id: 'balanced', label: 'Balanced', rate: 0.5, pitch: 0.95 },
  { id: 'fast', label: 'Fast', rate: 0.58, pitch: 0.95 },
];

export default function SettingsScreen() {
  const [serverUrl, setServerUrl] = useState(CONFIG.API_BASE_URL);
  const [connectionState, setConnectionState] = useState({ status: 'idle', message: '' });
  const [language, setLanguage] = useState(CONFIG.DEFAULT_LOCALE);
  const [voicePreset, setVoicePreset] = useState(VOICE_PRESETS[0]);
  const [customVoiceEnabled, setCustomVoiceEnabled] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [backgroundMode, setBackgroundMode] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [permStatus, setPermStatus] = useState({ mic: 'unknown', contacts: 'unknown' });

  const checkPermissions = async () => {
    if (Platform.OS !== 'android') return;
    try {
      const mic = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      const contacts = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS);
      setPermStatus({ mic: mic ? 'granted' : 'denied', contacts: contacts ? 'granted' : 'denied' });
    } catch (_err) {
      // Ignore check failure
    }
  };

  const requestPermission = async (permKey, permission, title, message) => {
    if (Platform.OS !== 'android') return;
    const res = await PermissionsAndroid.request(permission, {
      title,
      message,
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    });
    setPermStatus((prev) => ({
      ...prev,
      [permKey]: res === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied',
    }));
  };

  const loadProfiles = async () => {
    try {
      const list = await listVoiceProfiles();
      setProfiles(list);
    } catch (_err) {
      // Backend may be offline during initial setup
    }
  };

  useEffect(() => {
    loadApiBaseUrl().then((url) => setServerUrl(url));
    loadProfiles();
    checkPermissions();
  }, []);

  useEffect(() => {
    const active = profiles.find((p) => p.isActive);
    configureTts({
      customVoiceEnabled,
      profileId: active?.profileId || null,
      language,
      rate: voicePreset.rate,
      pitch: voicePreset.pitch,
    });
  }, [customVoiceEnabled, profiles, language, voicePreset]);

  const handleSaveAndTestUrl = async () => {
    setConnectionState({ status: 'testing', message: 'Testing connection...' });
    try {
      const savedUrl = await setApiBaseUrl(serverUrl);
      setServerUrl(savedUrl);
      const health = await fetchHealth(savedUrl);
      setConnectionState({
        status: 'connected',
        message: `Connected (${health.aiProvider || 'online'} · DB: ${health.dbConnected ? 'MongoDB' : 'Memory'})`,
      });
      loadProfiles();
    } catch (err) {
      setConnectionState({
        status: 'error',
        message: err.message || 'Could not reach backend server.',
      });
    }
  };

  const handleUploadVoice = async () => {
    if (!consentChecked) {
      Alert.alert('Consent Required', 'Please confirm you own or have permission to use this voice sample.');
      return;
    }
    try {
      const file = await pickVoiceSample();
      setUploading(true);
      const profile = await uploadCustomVoiceSample({
        file,
        name: file.name || 'Custom Voice',
        consentConfirmed: true,
      });
      await loadProfiles();
      setCustomVoiceEnabled(true);
      Alert.alert('Uploaded', `Custom voice "${profile.name}" saved (${profile.provider}).`);
    } catch (err) {
      if (err?.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert('Upload Failed', err.message || 'Could not upload audio sample.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (profileId) => {
    try {
      await deleteVoiceProfile(profileId);
      loadProfiles();
    } catch (err) {
      Alert.alert('Delete Failed', err.message || 'Could not delete voice profile.');
    }
  };

  const toggleBackground = async (val) => {
    setBackgroundMode(val);
    if (val) await startBackgroundVoiceService();
    else await stopBackgroundVoiceService();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Ultron Settings</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Server URL</Text>
        <Text style={styles.desc}>
          Use your hosted HTTPS URL or PC LAN IP (e.g. http://192.168.1.10:4000/api/v1). Saved on device — no APK
          rebuild needed.
        </Text>
        <TextInput
          style={styles.input}
          value={serverUrl}
          onChangeText={setServerUrl}
          placeholder="http://192.168.1.10:4000/api/v1"
          placeholderTextColor={THEME.muted}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveAndTestUrl}>
          <Text style={styles.primaryBtnText}>
            {connectionState.status === 'testing' ? 'Testing...' : 'Save & Test Connection'}
          </Text>
        </TouchableOpacity>
        {connectionState.message ? (
          <Text
            style={[
              styles.connStatus,
              {
                color:
                  connectionState.status === 'connected'
                    ? THEME.success
                    : connectionState.status === 'error'
                      ? THEME.danger
                      : THEME.muted,
              },
            ]}
          >
            {connectionState.message}
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Custom 10s Voice Cloning</Text>
        <Text style={styles.desc}>
          Upload a clear 10-second audio clip (.mp3, .wav, .m4a, .mp4). When enabled, replies stream from your
          backend voice engine with automatic fallback to Android TTS.
        </Text>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>Use Custom Cloned Voice</Text>
          <Switch
            value={customVoiceEnabled}
            onValueChange={setCustomVoiceEnabled}
            trackColor={{ false: '#27272A', true: THEME.primaryDark }}
            thumbColor={customVoiceEnabled ? THEME.primary : '#71717A'}
          />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>This is my voice / I have permission</Text>
          <Switch
            value={consentChecked}
            onValueChange={setConsentChecked}
            trackColor={{ false: '#27272A', true: THEME.primaryDark }}
            thumbColor={consentChecked ? THEME.primary : '#71717A'}
          />
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleUploadVoice} disabled={uploading}>
          <Text style={styles.primaryBtnText}>{uploading ? 'Uploading...' : 'Upload 10s Voice Sample'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => speakText('At your service. Ultron is online and ready.', language)}
        >
          <Text style={styles.secondaryBtnText}>Test Voice Output</Text>
        </TouchableOpacity>

        {profiles.map((p) => (
          <View key={p.profileId} style={styles.profileRow}>
            <View>
              <Text style={styles.label}>{p.name}</Text>
              <Text style={styles.meta}>Provider: {p.provider}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(p.profileId)}>
              <Text style={{ color: THEME.danger, fontWeight: '600' }}>Delete</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Voice Language</Text>
        <View style={styles.langRow}>
          {CONFIG.SUPPORTED_LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.langChip, language === l.code && styles.langChipActive]}
              onPress={() => setLanguage(l.code)}
            >
              <Text style={styles.langText}>{l.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ultron Voice Tone (Original AI TTS)</Text>
        <Text style={styles.desc}>Deep, clear, interruptible Android TTS without copyrighted movie clips.</Text>
        <View style={styles.langRow}>
          {VOICE_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset.id}
              style={[styles.langChip, voicePreset.id === preset.id && styles.langChipActive]}
              onPress={() => setVoicePreset(preset)}
            >
              <Text style={styles.langText}>{preset.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={[styles.secondaryBtn, { marginTop: 10 }]}
          onPress={() => speakText('At your service. Ultron is online and ready.', language)}
        >
          <Text style={styles.secondaryBtnText}>Test Voice Output</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryBtn, { borderColor: THEME.cardBorder }]} onPress={stopSpeaking}>
          <Text style={[styles.secondaryBtnText, { color: THEME.muted }]}>Stop Speaking</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.sectionTitle}>Background Voice Mode</Text>
            <Text style={styles.desc}>
              Starts Kotlin Foreground Microphone Service with Stop button notification & START_STICKY recovery.
            </Text>
          </View>
          <Switch
            value={backgroundMode}
            onValueChange={toggleBackground}
            trackColor={{ false: '#27272A', true: THEME.primaryDark }}
            thumbColor={backgroundMode ? THEME.primary : '#71717A'}
          />
        </View>
        <TouchableOpacity
          style={[styles.secondaryBtn, { marginTop: 10, borderColor: THEME.cardBorder }]}
          onPress={openBatteryOptimizationSettings}
        >
          <Text style={styles.secondaryBtnText}>Battery Optimization Settings</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Permissions & Privacy</Text>
        <Text style={styles.desc}>
          Ultron never secretly records audio. Manage every Android permission explicitly below.
        </Text>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>Microphone ({permStatus.mic})</Text>
          <TouchableOpacity
            onPress={() =>
              requestPermission(
                'mic',
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                'Microphone Access',
                'Used only when listening to your voice commands.'
              )
            }
          >
            <Text style={{ color: THEME.primary, fontWeight: '700', fontSize: 12 }}>
              {permStatus.mic === 'granted' ? 'Granted' : 'Request'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>Contacts ({permStatus.contacts})</Text>
          <TouchableOpacity
            onPress={() =>
              requestPermission(
                'contacts',
                PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
                'Contacts Access',
                'Used to dial or message contacts you name.'
              )
            }
          >
            <Text style={{ color: THEME.primary, fontWeight: '700', fontSize: 12 }}>
              {permStatus.contacts === 'granted' ? 'Granted' : 'Request'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.secondaryBtn, { marginTop: 8, borderColor: THEME.cardBorder }]}
          onPress={() => openAndroidSettings('notifications')}
        >
          <Text style={styles.secondaryBtnText}>Notification Reader Access</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryBtn, { marginTop: 8, borderColor: THEME.cardBorder }]}
          onPress={() => openAndroidSettings('apps')}
        >
          <Text style={styles.secondaryBtnText}>Manage App Permissions</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 16, paddingBottom: 40 },
  header: { color: THEME.text, fontSize: 22, fontWeight: '800', marginBottom: 14 },
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: { color: THEME.text, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  desc: { color: THEME.muted, fontSize: 12, marginBottom: 10 },
  input: {
    backgroundColor: THEME.bg,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  connStatus: { fontSize: 12, marginTop: 8, fontWeight: '600' },
  label: { color: THEME.text, fontSize: 13 },
  meta: { color: THEME.muted, fontSize: 11 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  primaryBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtnText: { color: THEME.onPrimary, fontWeight: '700' },
  secondaryBtn: {
    borderColor: THEME.primary,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryBtnText: { color: THEME.text, fontWeight: '600' },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.cardBorder,
  },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  langChip: {
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  langChipActive: { borderColor: THEME.primary, backgroundColor: '#2A1014' },
  langText: { color: THEME.text, fontSize: 12 },
});
