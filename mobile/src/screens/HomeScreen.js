import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import { speakText } from '../services/ttsService';

const QUICK_COMMANDS = [
  'What is the weather?',
  'Check my battery',
  'Read my notifications',
  'Give me my daily summary',
];

export default function HomeScreen() {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastTask, setLastTask] = useState(null);
  const [statusMessage, setStatusMessage] = useState('Ready for your voice command.');

  const handleTranscript = async (transcript) => {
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
      const msg = err.message || 'Could not reach assistant backend';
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
      destroySpeech().catch(() => {});
    };
  }, []);

  const toggleListening = async () => {
    try {
      if (listening) {
        await stopListening();
        setListening(false);
      } else {
        setListening(true);
        await startListening('en-IN');
      }
    } catch (err) {
      setListening(false);
      setStatusMessage(err.message);
    }
  };

  const handleConfirm = async (taskId) => {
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
    } finally {
      setProcessing(false);
    }
  };

  const runDailyBriefing = async () => {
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
      <Text style={styles.title}>DK AI Assistant</Text>
      <Text style={styles.subtitle}>Your voice. Your commands. Your assistant.</Text>

      <VoiceOrb listening={listening} processing={processing} onPress={toggleListening} />

      <Text style={styles.status}>{statusMessage}</Text>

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
  title: { color: THEME.text, fontSize: 28, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  subtitle: { color: THEME.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  status: { color: THEME.primary, fontSize: 14, textAlign: 'center', marginBottom: 18 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 20 },
  chip: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  accentChip: { borderColor: THEME.accent },
  chipText: { color: THEME.text, fontSize: 12 },
});
