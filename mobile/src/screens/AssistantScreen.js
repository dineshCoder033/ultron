import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import { confirmAssistantTask, reportNativeTaskResult, sendAssistantCommand } from '../services/apiService';
import { executeNativeAction } from '../services/nativeBridge';
import { speakText } from '../services/ttsService';

export default function AssistantScreen() {
  const [input, setInput] = useState('');
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const submitCommand = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput('');
    setErrorMsg('');
    setLoading(true);
    try {
      let task = await sendAssistantCommand({ transcript: trimmed });
      if (task.executor === 'native' && task.status === 'executing') {
        const nativeRes = await executeNativeAction(task.intent, task.parameters);
        task = await reportNativeTaskResult(task.taskId, nativeRes);
      }
      setTasks((prev) => [task, ...prev]);
      await speakText(task.voiceResponse);
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach Ultron backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (taskId) => {
    setErrorMsg('');
    setLoading(true);
    try {
      let updated = await confirmAssistantTask(taskId);
      if (updated.executor === 'native' && updated.status === 'executing') {
        const nativeRes = await executeNativeAction(updated.intent, updated.parameters);
        updated = await reportNativeTaskResult(updated.taskId, nativeRes);
      }
      setTasks((prev) => prev.map((t) => (t.taskId === taskId ? updated : t)));
      await speakText(updated.voiceResponse);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to confirm task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Ultron Command Console</Text>
      <Text style={styles.hint}>Send typed instructions anytime (voice-first core remains on Home).</Text>

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="e.g. Set alarm at 6 AM"
          placeholderTextColor={THEME.muted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={submitCommand}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.btn} onPress={submitCommand} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={THEME.onPrimary} size="small" />
          ) : (
            <Text style={styles.btnText}>Run</Text>
          )}
        </TouchableOpacity>
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <ScrollView>
        {tasks.length === 0 && !errorMsg ? (
          <Text style={styles.empty}>No commands executed in this session yet.</Text>
        ) : null}
        {tasks.map((task) => (
          <TaskCard key={task.taskId} task={task} onConfirm={handleConfirm} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg, padding: 16 },
  header: { color: THEME.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  hint: { color: THEME.muted, fontSize: 12, marginBottom: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  input: {
    flex: 1,
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  btn: {
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
    minWidth: 66,
    alignItems: 'center',
  },
  btnText: { color: THEME.onPrimary, fontWeight: '700' },
  errorBox: {
    backgroundColor: '#230C0F',
    borderColor: THEME.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#FCA5A5', fontSize: 12 },
  empty: { color: THEME.muted, fontSize: 13, textAlign: 'center', marginTop: 40 },
});
