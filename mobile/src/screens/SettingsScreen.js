import React, { useEffect, useState } from 'react';
import {
  PermissionsAndroid,
  Platform,
  ScrollView,
  StatusBar,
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
import { configureTts, speakText, stopSpeaking } from '../services/ttsService';
import {
  openAndroidSettings,
  openBatteryOptimizationSettings,
  openOverlaySettings,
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
  const [backgroundMode, setBackgroundMode] = useState(false);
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

  useEffect(() => {
    loadApiBaseUrl().then((url) => setServerUrl(url));
    checkPermissions();
  }, []);

  useEffect(() => {
    configureTts({
      customVoiceEnabled: true,
      profileId: null,
      language,
      rate: voicePreset.rate,
      pitch: voicePreset.pitch,
    });
  }, [language, voicePreset]);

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
    } catch (err) {
      setConnectionState({
        status: 'error',
        message: err.message || 'Could not reach backend server.',
      });
    }
  };

  const toggleBackground = async (val) => {
    if (val && Platform.OS === 'android') {
      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone Permission',
        message: 'Required for offline "Hey Ultron" wake-word detection.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      });
      const granted = res === PermissionsAndroid.RESULTS.GRANTED;
      setPermStatus((prev) => ({ ...prev, mic: granted ? 'granted' : 'denied' }));
      if (!granted) {
        setBackgroundMode(false);
        return;
      }
    }
    setBackgroundMode(val);
    if (val) await startBackgroundVoiceService();
    else await stopBackgroundVoiceService();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>System</Text>
      <Text style={styles.sub}>Core configuration, offline wake-word & privacy.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backend Server</Text>
        <TextInput
          style={styles.input}
          value={serverUrl}
          onChangeText={setServerUrl}
          placeholder="https://ultron-ai-backend-alxt.onrender.com/api/v1"
          placeholderTextColor={THEME.muted}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveAndTestUrl}>
          <Text style={styles.primaryBtnText}>
            {connectionState.status === 'testing' ? 'Testing...' : 'Save & Test'}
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
        <Text style={styles.sectionTitle}>Voice Output</Text>
        <Text style={styles.desc}>
          Uses bundled backend Ultron voice automatically when online, with deep Android TTS fallback offline.
        </Text>
        <View style={styles.chipRow}>
          {VOICE_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset.id}
              style={[styles.chip, voicePreset.id === preset.id && styles.chipActive]}
              onPress={() => setVoicePreset(preset)}
            >
              <Text style={styles.chipText}>{preset.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.chipRow}>
          {CONFIG.SUPPORTED_LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.chip, language === l.code && styles.chipActive]}
              onPress={() => setLanguage(l.code)}
            >
              <Text style={styles.chipText}>{l.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1 }]}
            onPress={() => speakText('At your service. Ultron is online and ready.', language)}
          >
            <Text style={styles.secondaryBtnText}>Test Voice</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1, borderColor: THEME.cardBorder }]}
            onPress={stopSpeaking}
          >
            <Text style={[styles.secondaryBtnText, { color: THEME.muted }]}>Stop</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.sectionTitle}>Offline “Hey Ultron”</Text>
            <Text style={styles.desc}>Local Vosk wake-word service. Zero cloud audio streaming.</Text>
          </View>
          <Switch
            value={backgroundMode}
            onValueChange={toggleBackground}
            trackColor={{ false: '#27272A', true: THEME.primaryDark }}
            thumbColor={backgroundMode ? THEME.primary : '#71717A'}
          />
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1, borderColor: THEME.cardBorder }]}
            onPress={openBatteryOptimizationSettings}
          >
            <Text style={styles.secondaryBtnText}>Battery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1, borderColor: THEME.primary }]}
            onPress={openOverlaySettings}
          >
            <Text style={styles.secondaryBtnText}>Popup Overlay</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Permissions</Text>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Microphone ({permStatus.mic})</Text>
          <TouchableOpacity
            onPress={() =>
              requestPermission(
                'mic',
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                'Microphone Access',
                'Used only for voice commands and offline wake-word detection.'
              )
            }
          >
            <Text style={{ color: THEME.primary, fontWeight: '700', fontSize: 12 }}>
              {permStatus.mic === 'granted' ? 'Granted' : 'Allow'}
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
                'Used when dialing or messaging contacts you name.'
              )
            }
          >
            <Text style={{ color: THEME.primary, fontWeight: '700', fontSize: 12 }}>
              {permStatus.contacts === 'granted' ? 'Granted' : 'Allow'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1, borderColor: THEME.cardBorder }]}
            onPress={() => openAndroidSettings('notifications')}
          >
            <Text style={styles.secondaryBtnText}>Notifications</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1, borderColor: THEME.cardBorder }]}
            onPress={() => openAndroidSettings('apps')}
          >
            <Text style={styles.secondaryBtnText}>App Info</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: {
    padding: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : 16,
    paddingBottom: 40,
  },
  header: { color: THEME.text, fontSize: 22, fontWeight: '800' },
  sub: { color: THEME.muted, fontSize: 12, marginTop: 2, marginBottom: 14 },
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: { color: THEME.text, fontSize: 14, fontWeight: '700', marginBottom: 6 },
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  primaryBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtnText: { color: THEME.onPrimary, fontWeight: '800', fontSize: 12, letterSpacing: 0.6 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  secondaryBtn: {
    borderColor: THEME.primary,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: THEME.text, fontWeight: '600', fontSize: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  chip: {
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipActive: { borderColor: THEME.primary, backgroundColor: '#230C0F' },
  chipText: { color: THEME.text, fontSize: 11, fontWeight: '600' },
});
