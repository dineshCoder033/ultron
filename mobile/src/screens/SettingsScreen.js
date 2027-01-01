import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { CONFIG } from '../constants/config';
import { THEME } from '../constants/theme';
import {
  deleteVoiceProfile,
  listVoiceProfiles,
  pickVoiceSample,
  uploadCustomVoiceSample,
} from '../services/voiceCloneService';
import { configureTts, speakText } from '../services/ttsService';
import { startBackgroundVoiceService, stopBackgroundVoiceService } from '../services/nativeBridge';

export default function SettingsScreen() {
  const [language, setLanguage] = useState(CONFIG.DEFAULT_LOCALE);
  const [customVoiceEnabled, setCustomVoiceEnabled] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [backgroundMode, setBackgroundMode] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const loadProfiles = async () => {
    try {
      const list = await listVoiceProfiles();
      setProfiles(list);
    } catch (_err) {
      // Backend may be offline during initial setup
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    const active = profiles.find((p) => p.isActive);
    configureTts({
      customVoiceEnabled,
      profileId: active?.profileId || null,
      language,
    });
  }, [customVoiceEnabled, profiles, language]);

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
    await deleteVoiceProfile(profileId);
    loadProfiles();
  };

  const toggleBackground = async (val) => {
    setBackgroundMode(val);
    if (val) await startBackgroundVoiceService();
    else await stopBackgroundVoiceService();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Settings & Custom Voice</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Custom 10s Voice Cloning</Text>
        <Text style={styles.desc}>
          Upload a clear 10-second audio clip (.mp3, .wav, .m4a, .mp4). When enabled, replies stream from your
          backend voice engine with automatic fallback to Android TTS.
        </Text>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>Use Custom Cloned Voice</Text>
          <Switch value={customVoiceEnabled} onValueChange={setCustomVoiceEnabled} />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.label}>This is my voice / I have permission</Text>
          <Switch value={consentChecked} onValueChange={setConsentChecked} />
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleUploadVoice} disabled={uploading}>
          <Text style={styles.primaryBtnText}>{uploading ? 'Uploading...' : 'Upload 10s Voice Sample'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => speakText('Hello! DK AI Assistant is ready to help you.', language)}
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
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.sectionTitle}>Background Voice Mode</Text>
            <Text style={styles.desc}>Starts Kotlin Foreground Microphone Service with persistent notification.</Text>
          </View>
          <Switch value={backgroundMode} onValueChange={toggleBackground} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 16, paddingBottom: 40 },
  header: { color: THEME.text, fontSize: 22, fontWeight: '700', marginBottom: 14 },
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
  primaryBtnText: { color: '#090D16', fontWeight: '700' },
  secondaryBtn: {
    borderColor: THEME.accent,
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
  langChipActive: { borderColor: THEME.primary, backgroundColor: '#1E293B' },
  langText: { color: THEME.text, fontSize: 12 },
});
