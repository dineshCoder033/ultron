import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import { confirmAssistantTask, sendAssistantCommand } from '../services/apiService';
import { speakText } from '../services/ttsService';

export default function AssistantScreen() {
  const [input, setInput] = useState('');
  const [tasks, setTasks] = useState([]);

  const submitCommand = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    const task = await sendAssistantCommand({ transcript: trimmed });
    setTasks((prev) => [task, ...prev]);
    await speakText(task.voiceResponse);
  };

  const handleConfirm = async (taskId) => {
    const updated = await confirmAssistantTask(taskId);
    setTasks((prev) => prev.map((t) => (t.taskId === taskId ? updated : t)));
    await speakText(updated.voiceResponse);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Assistant Console</Text>
      <Text style={styles.hint}>Test commands without a mic (voice-first remains primary on Home).</Text>

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="e.g. Set alarm at 6 AM"
          placeholderTextColor={THEME.muted}
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity style={styles.btn} onPress={submitCommand}>
          <Text style={styles.btnText}>Run</Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        {tasks.map((task) => (
          <TaskCard key={task.taskId} task={task} onConfirm={handleConfirm} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg, padding: 16 },
  header: { color: THEME.text, fontSize: 22, fontWeight: '700', marginBottom: 4 },
  hint: { color: THEME.muted, fontSize: 12, marginBottom: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 16 },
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
  },
  btnText: { color: '#090D16', fontWeight: '700' },
});
