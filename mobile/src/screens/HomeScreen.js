import React, { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VoiceOrb from '../components/VoiceOrb';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import {
  confirmAssistantTask,
  fetchDailySummary,
  reportNativeTaskResult,
  sendAssistantCommand,
} from '../services/apiService';
import { destroySpeech, setupSpeechListeners, startListening, stopListening } from '../services/speechService';
import { executeNativeAction } from '../services/nativeBridge';
import { speakText, stopSpeaking } from '../services/ttsService';

const QUICK_COMMANDS = [
  'What is the weather?',
  'Check my battery',
  'Open Chrome',
  'Read my notifications',
  'Give me my daily summary',
];

async function ensureMicPermission() {
  if (Platform.OS !== 'android') return true;
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Ultron Microphone Permission',
    message: 'Ultron needs microphone access to hear your voice commands.',
    buttonPositive: 'Allow',
    buttonNegative: 'Deny',
  });
  return granted === PermissionsAndroid.RESULTS.GRANTED;
}

export default function HomeScreen() {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastTask, setLastTask] = useState(null);
  const [statusMessage, setStatusMessage] = useState('Ultron Core online. Tap the orb to speak.');

  const handleTranscript = async (transcript) => {
    stopSpeaking();
    setListening(false);
    setProcessing(true);
    setStatusMessage(`Heard: "${transcript}"`);

    try {
      let task = await sendAssistantCommand({ transcript });

      if (task.executor === 'native' && task.status === 'executing') {
        const nativeRes = await executeNativeAction(task.intent, task.parameters);
        task = await reportNativeTaskResult(task.taskId, nativeRes);
      }

      setLastTask(task);
      setStatusMessage(task.voiceResponse || 'Done.');
      await speakText(task.voiceResponse);
    } catch (err) {
      const msg = err.message || 'Could not reach Ultron backend.';
      setStatusMessage(msg);
      await speakText(msg);
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    setupSpeechListeners({
      onResult: handleTranscript,
      onError: (msg) => {
        setListening(false);
        setStatusMessage(msg);
      },
      onEnd: () => setListening(false),
    });
    return () => {
      stopSpeaking();
      destroySpeech().catch(() => {});
    };
  }, []);

  const toggleListening = async () => {
    // Immediately interrupt any ongoing TTS speech when user taps the orb
    stopSpeaking();
    try {
      if (listening) {
        await stopListening();
        setListening(false);
        setStatusMessage('Stopped listening.');
      } else {
        const allowed = await ensureMicPermission();
        if (!allowed) {
          setStatusMessage('Microphone permission denied. Enable it in Android Settings.');
          return;
        }
        setListening(true);
        setStatusMessage('Listening...');
        await startListening('en-IN');
      }
    } catch (err) {
      setListening(false);
      setStatusMessage(err.message);
    }
  };

  const handleConfirm = async (taskId) => {
    stopSpeaking();
    setProcessing(true);
    try {
      let task = await confirmAssistantTask(taskId);
      if (task.executor === 'native' && task.status === 'executing') {
        const nativeRes = await executeNativeAction(task.intent, task.parameters);
        task = await reportNativeTaskResult(task.taskId, nativeRes);
      }
      setLastTask(task);
      setStatusMessage(task.voiceResponse);
      await speakText(task.voiceResponse);
    } catch (err) {
      setStatusMessage(err.message || 'Confirmation failed.');
    } finally {
      setProcessing(false);
    }
  };

  const runDailyBriefing = async () => {
    stopSpeaking();
    setProcessing(true);
    try {
      const data = await fetchDailySummary();
      setStatusMessage(data.voiceMessage);
      await speakText(data.voiceMessage);
    } catch (err) {
      setStatusMessage(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>ULTRON</Text>
      <Text style={styles.subtitle}>Autonomous Personal Intelligence</Text>

      <VoiceOrb listening={listening} processing={processing} onPress={toggleListening} />

      <Text style={styles.status}>{statusMessage}</Text>

      <View style={styles.controlRow}>
        <TouchableOpacity style={styles.stopBtn} onPress={stopSpeaking}>
          <Text style={styles.stopBtnText}>Interrupt / Mute Voice</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickGrid}>
        {QUICK_COMMANDS.map((cmd) => (
          <TouchableOpacity key={cmd} style={styles.chip} onPress={() => handleTranscript(cmd)}>
            <Text style={styles.chipText}>{cmd}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={[styles.chip, styles.accentChip]} onPress={runDailyBriefing}>
          <Text style={styles.chipText}>Morning Briefing</Text>
        </TouchableOpacity>
      </View>

      {lastTask ? <TaskCard task={lastTask} onConfirm={handleConfirm} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 20, paddingBottom: 40 },
  title: {
    color: THEME.primary,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 6,
    textAlign: 'center',
    marginTop: 10,
  },
  subtitle: { color: THEME.muted, fontSize: 12, textAlign: 'center', marginTop: 4, letterSpacing: 1 },
  status: { color: THEME.text, fontSize: 13, textAlign: 'center', marginBottom: 12, paddingHorizontal: 8 },
  controlRow: { alignItems: 'center', marginBottom: 16 },
  stopBtn: {
    borderColor: THEME.cardBorder,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  stopBtnText: { color: THEME.muted, fontSize: 11, fontWeight: '600' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 20 },
  chip: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  accentChip: { borderColor: THEME.primary, backgroundColor: '#230C0F' },
  chipText: { color: THEME.text, fontSize: 12 },
});
