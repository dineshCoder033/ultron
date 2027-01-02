import React, { useCallback, useState } from 'react';
import { Platform, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import TaskCard from '../components/TaskCard';
import { THEME } from '../constants/theme';
import { confirmAssistantTask, fetchTaskHistory } from '../services/apiService';

export default function HistoryScreen() {
  const [tasks, setTasks] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    setErrorMsg('');
    try {
      const list = await fetchTaskHistory(40);
      setTasks(list);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load task history.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleConfirm = async (taskId) => {
    setErrorMsg('');
    try {
      await confirmAssistantTask(taskId);
      load();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to confirm task.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={THEME.primary} />}
    >
      <Text style={styles.header}>Task History & Reports</Text>
      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}
      {tasks.length === 0 && !errorMsg ? (
        <Text style={styles.empty}>No tasks executed yet. Pull down to refresh.</Text>
      ) : null}
      {tasks.map((task) => (
        <TaskCard key={task.taskId} task={task} onConfirm={handleConfirm} />
      ))}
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
  header: { color: THEME.text, fontSize: 22, fontWeight: '800', marginBottom: 14 },
  errorBox: {
    backgroundColor: '#230C0F',
    borderColor: THEME.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#FCA5A5', fontSize: 12 },
  empty: { color: THEME.muted, fontSize: 14, textAlign: 'center', marginTop: 40 },
});
