import React, { useEffect, useState } from 'react';
import {
  DeviceEventEmitter,
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import VoiceOrb from '../components/VoiceOrb';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import {
  confirmAssistantTask,
  reportNativeTaskResult,
  sendAssistantCommand,
} from '../services/apiService';
import { destroySpeech, setupSpeechListeners, startListening, stopListening } from '../services/speechService';
import { executeNativeAction } from '../services/nativeBridge';
import { speakText, stopSpeaking } from '../services/ttsService';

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

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : 16;

export default function HomeScreen() {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastTask, setLastTask] = useState(null);
  const [typedInput, setTypedInput] = useState('');
  const [statusMessage, setStatusMessage] = useState('Speak naturally or type any command.');

  const handleTranscript = async (transcript) => {
    const clean = String(transcript || '').trim();
    if (!clean) return;
    stopSpeaking();
    setListening(false);
    setProcessing(true);
    setStatusMessage(`“${clean}”`);

    try {
      let task = await sendAssistantCommand({ transcript: clean });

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

    const wakeSub = DeviceEventEmitter.addListener('UltronWakeWordDetected', async () => {
      stopSpeaking();
      setStatusMessage('Hey Ultron detected.');
      const allowed = await ensureMicPermission();
      if (!allowed) return;
      try {
        await speakText('At your service. What do you need?');
        await new Promise((r) => setTimeout(r, 300));
        setListening(true);
        setStatusMessage('Listening for your command...');
        await startListening('en-IN');
      } catch (err) {
        setListening(false);
        setStatusMessage(err.message);
      }
    });

    return () => {
      wakeSub.remove();
      stopSpeaking();
      destroySpeech().catch(() => {});
    };
  }, []);

  const toggleListening = async () => {
    stopSpeaking();
    try {
      if (listening) {
        await stopListening();
        setListening(false);
        setStatusMessage('Ready.');
      } else {
        const allowed = await ensureMicPermission();
        if (!allowed) {
          setStatusMessage('Allow Microphone in System tab.');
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

  const submitTyped = () => {
    const clean = typedInput.trim();
    if (!clean || processing) return;
    setTypedInput('');
    handleTranscript(clean);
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

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>ULTRON</Text>
            <Text style={styles.subBrand}>AUTONOMOUS CORE</Text>
          </View>
          <TouchableOpacity style={styles.muteBtn} onPress={stopSpeaking}>
            <Text style={styles.muteText}>MUTE</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.coreSection}>
          <VoiceOrb listening={listening} processing={processing} onPress={toggleListening} />
          <Text style={styles.status} numberOfLines={3}>
            {statusMessage}
          </Text>
        </View>

        {lastTask ? (
          <View style={styles.resultWrap}>
            <TaskCard task={lastTask} onConfirm={handleConfirm} />
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask or command Ultron..."
          placeholderTextColor={THEME.muted}
          value={typedInput}
          onChangeText={setTypedInput}
          onSubmitEditing={submitTyped}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={submitTyped} disabled={processing}>
          <Text style={styles.sendText}>GO</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.bg },
  container: { flex: 1 },
  content: { paddingTop: TOP_PAD, paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  brand: {
    color: THEME.primary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 5,
  },
  subBrand: {
    color: THEME.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2.4,
    marginTop: 2,
  },
  muteBtn: {
    borderColor: THEME.cardBorder,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  muteText: {
    color: THEME.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  coreSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  status: {
    color: THEME.text,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 14,
    marginTop: 6,
    opacity: 0.9,
  },
  resultWrap: {
    marginTop: 12,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#09090C',
    borderTopColor: THEME.cardBorder,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: {
    color: THEME.onPrimary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
});
