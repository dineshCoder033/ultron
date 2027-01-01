import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { THEME } from '../constants/theme';
import { fetchIntegrationsStatus } from '../services/apiService';

export default function IntegrationsScreen() {
  const [status, setStatus] = useState({});

  useEffect(() => {
    fetchIntegrationsStatus()
      .then(setStatus)
      .catch(() => {});
  }, []);

  const entries = Object.entries(status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Connected Integrations</Text>
      {entries.map(([key, value]) => (
        <View key={key} style={styles.card}>
          <Text style={styles.name}>{key.toUpperCase()}</Text>
          <Text style={[styles.badge, { color: value.configured ? THEME.success : THEME.warning }]}>
            {value.configured ? 'Configured' : 'Setup Needed'}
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
  header: { color: THEME.text, fontSize: 22, fontWeight: '700', marginBottom: 14 },
  card: {
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  name: { color: THEME.text, fontWeight: '700', fontSize: 14 },
  badge: { fontSize: 12, marginTop: 4 },
  meta: { color: THEME.muted, fontSize: 12, marginTop: 2 },
});
