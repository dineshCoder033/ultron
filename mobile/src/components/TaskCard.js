import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { THEME } from '../constants/theme';

const STATUS_COLORS = {
  completed: THEME.success,
  awaiting_confirmation: THEME.warning,
  executing: THEME.primary,
  failed: THEME.danger,
};

export default function TaskCard({ task, onConfirm }) {
  const color = STATUS_COLORS[task.status] || THEME.muted;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.intent}>{task.intent}</Text>
        <Text style={[styles.badge, { color, borderColor: color }]}>{task.status}</Text>
      </View>
      <Text style={styles.transcript}>“{task.transcript}”</Text>
      {task.voiceResponse ? <Text style={styles.reply}>{task.voiceResponse}</Text> : null}

      {task.status === 'awaiting_confirmation' && onConfirm ? (
        <TouchableOpacity style={styles.confirmBtn} onPress={() => onConfirm(task.taskId)}>
          <Text style={styles.confirmText}>Confirm & Execute</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  intent: { color: THEME.primary, fontWeight: '700', fontSize: 13 },
  badge: { fontSize: 11, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  transcript: { color: THEME.text, fontSize: 14, marginTop: 8 },
  reply: { color: THEME.muted, fontSize: 13, marginTop: 6 },
  confirmBtn: {
    marginTop: 10,
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  confirmText: { color: '#090D16', fontWeight: '700' },
});
