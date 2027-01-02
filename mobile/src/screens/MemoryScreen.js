import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { THEME } from '../constants/theme';
import {
  clearAllConversations,
  clearAllMemories,
  deleteMemoryItem,
  fetchMemories,
  saveMemoryItem,
} from '../services/apiService';

export default function MemoryScreen() {
  const [memories, setMemories] = useState([]);
  const [keyInput, setKeyInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    setErrorMsg('');
    try {
      const list = await fetchMemories();
      setMemories(list);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load Ultron memory.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    const key = keyInput.trim();
    const value = valueInput.trim();
    if (!key || !value) return;
    setErrorMsg('');
    try {
      await saveMemoryItem({ key, value, category: 'fact', pinned: true });
      setKeyInput('');
      setValueInput('');
      load();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save memory.');
    }
  };

  const handleDelete = async (memoryId) => {
    try {
      await deleteMemoryItem(memoryId);
      setMemories((prev) => prev.filter((m) => m.memoryId !== memoryId));
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete memory.');
    }
  };

  const handleClearConversations = () => {
    Alert.alert('Clear Short-Term Context?', 'This clears recent conversation history used by Ultron.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearAllConversations();
            Alert.alert('Cleared', 'Recent conversation context cleared.');
          } catch (err) {
            setErrorMsg(err.message);
          }
        },
      },
    ]);
  };

  const handleClearMemories = () => {
    Alert.alert('Delete All Long-Term Memory?', 'Ultron will forget all saved facts and preferences.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete All',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearAllMemories();
            setMemories([]);
          } catch (err) {
            setErrorMsg(err.message);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={THEME.primary} />}
    >
      <Text style={styles.header}>Ultron Memory</Text>
      <Text style={styles.sub}>Persistent facts, identity & preferences under your full control.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Add Memory</Text>
        <TextInput
          style={styles.input}
          placeholder="Key (e.g. profession, city, goal)"
          placeholderTextColor={THEME.muted}
          value={keyInput}
          onChangeText={setKeyInput}
        />
        <TextInput
          style={[styles.input, { marginTop: 8 }]}
          placeholder="Value (e.g. Full Stack Developer)"
          placeholderTextColor={THEME.muted}
          value={valueInput}
          onChangeText={setValueInput}
        />
        <TouchableOpacity style={styles.primaryBtn} onPress={handleAdd}>
          <Text style={styles.primaryBtnText}>Save to Long-Term Memory</Text>
        </TouchableOpacity>
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {memories.length === 0 && !errorMsg ? (
        <Text style={styles.empty}>No long-term memories saved yet.</Text>
      ) : null}

      {memories.map((mem) => (
        <View key={mem.memoryId} style={styles.memCard}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.memKey}>
              {mem.key} · {mem.category.toUpperCase()}
            </Text>
            <Text style={styles.memValue}>{mem.value}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(mem.memoryId)}>
            <Text style={{ color: THEME.danger, fontWeight: '700', fontSize: 12 }}>Delete</Text>
          </TouchableOpacity>
        </View>
      ))}

      <View style={styles.privacyRow}>
        <TouchableOpacity style={styles.outlineBtn} onPress={handleClearConversations}>
          <Text style={styles.outlineBtnText}>Clear Context</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dangerBtn} onPress={handleClearMemories}>
          <Text style={styles.dangerBtnText}>Wipe Memories</Text>
        </TouchableOpacity>
      </View>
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
  header: { color: THEME.text, fontSize: 22, fontWeight: '800' },
  sub: { color: THEME.muted, fontSize: 12, marginTop: 2, marginBottom: 14 },
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: { color: THEME.text, fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: THEME.bg,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  primaryBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
  },
  primaryBtnText: { color: THEME.onPrimary, fontWeight: '700', fontSize: 13 },
  memCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  memKey: { color: THEME.primary, fontSize: 11, fontWeight: '700' },
  memValue: { color: THEME.text, fontSize: 14, marginTop: 2 },
  errorBox: {
    backgroundColor: '#230C0F',
    borderColor: THEME.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#FCA5A5', fontSize: 12 },
  empty: { color: THEME.muted, fontSize: 13, textAlign: 'center', marginVertical: 20 },
  privacyRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  outlineBtn: {
    flex: 1,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  outlineBtnText: { color: THEME.text, fontWeight: '600', fontSize: 12 },
  dangerBtn: {
    flex: 1,
    borderColor: THEME.danger,
    backgroundColor: '#230C0F',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  dangerBtnText: { color: THEME.danger, fontWeight: '700', fontSize: 12 },
});
