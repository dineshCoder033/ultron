import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { THEME } from '../constants/theme';
import { fetchIntegrationsStatus } from '../services/apiService';

export default function IntegrationsScreen() {
  const [status, setStatus] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    setErrorMsg('');
    try {
      const data = await fetchIntegrationsStatus();
      setStatus(data);
    } catch (err) {
      setErrorMsg(err.message || 'Backend offline. Configure Server URL in Settings.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const entries = Object.entries(status);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={THEME.primary} />}
    >
      <Text style={styles.header}>Connected Integrations</Text>
      {errorMsg ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}
      {entries.length === 0 && !errorMsg ? (
        <Text style={styles.empty}>Loading integration status...</Text>
      ) : null}
      {entries.map(([key, value]) => (
        <View key={key} style={styles.card}>
          <Text style={styles.name}>{key.toUpperCase()}</Text>
          <Text style={[styles.badge, { color: value.configured ? THEME.success : THEME.warning }]}>
            {value.configured ? '● Configured' : '○ Setup Needed'}
          </Text>
          {value.provider ? <Text style={styles.meta}>Provider: {value.provider}</Text> : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 16 },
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
  empty: { color: THEME.muted, fontSize: 13, textAlign: 'center', marginTop: 40 },
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  name: { color: THEME.text, fontWeight: '700', fontSize: 14 },
  badge: { fontSize: 12, marginTop: 4, fontWeight: '600' },
  meta: { color: THEME.muted, fontSize: 12, marginTop: 2 },
});
