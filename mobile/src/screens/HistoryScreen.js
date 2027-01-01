import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import { confirmAssistantTask, fetchTaskHistory } from '../services/apiService';

export default function HistoryScreen() {
  const [tasks, setTasks] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await fetchTaskHistory(40);
      setTasks(list);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirm = async (taskId) => {
    await confirmAssistantTask(taskId);
    load();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={THEME.primary} />}
    >
      <Text style={styles.header}>Task History & Reports</Text>
      {tasks.length === 0 ? <Text style={styles.empty}>No tasks executed yet.</Text> : null}
      {tasks.map((task) => (
        <TaskCard key={task.taskId} task={task} onConfirm={handleConfirm} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 16 },
  header: { color: THEME.text, fontSize: 22, fontWeight: '700', marginBottom: 14 },
  empty: { color: THEME.muted, fontSize: 14, textAlign: 'center', marginTop: 40 },
});
