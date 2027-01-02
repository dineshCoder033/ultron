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
  const label = String(task.intent || 'TASK').replace(/_/g, ' ');

  return (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <View style={styles.header}>
        <Text style={styles.intent} numberOfLines={1}>
          {label}
          {task.riskLevel && task.riskLevel !== 'low' ? ` · ${task.riskLevel.toUpperCase()}` : ''}
        </Text>
        <View style={[styles.statusWrap, { borderColor: color }]}>
          <Text style={[styles.badge, { color }]}>{String(task.status || '').replace(/_/g, ' ')}</Text>
        </View>
      </View>

      <Text style={styles.transcript}>{task.transcript}</Text>
      {task.summary ? <Text style={styles.summary}>{task.summary}</Text> : null}
      {task.voiceResponse ? <Text style={styles.reply}>{task.voiceResponse}</Text> : null}

      {task.status === 'awaiting_confirmation' && onConfirm ? (
        <TouchableOpacity style={styles.confirmBtn} onPress={() => onConfirm(task.taskId)}>
          <Text style={styles.confirmText}>CONFIRM & EXECUTE</Text>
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
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  intent: { flex: 1, color: THEME.primary, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  statusWrap: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  badge: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  transcript: { color: THEME.text, fontSize: 14, fontWeight: '600', marginTop: 8 },
  summary: { color: THEME.muted, fontSize: 11, marginTop: 4, fontStyle: 'italic' },
  reply: { color: '#D4D4D8', fontSize: 13, lineHeight: 19, marginTop: 8 },
  confirmBtn: {
    marginTop: 12,
    backgroundColor: THEME.primary,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  confirmText: { color: THEME.onPrimary, fontWeight: '800', fontSize: 11, letterSpacing: 1.2 },
});
