import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { THEME } from '../constants/theme';

export default function VoiceOrb({ listening, processing, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (listening || processing) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1.0, duration: 700, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
    scale.setValue(1);
    return undefined;
  }, [listening, processing, scale]);

  const orbColor = listening ? THEME.danger : processing ? THEME.accent : THEME.primary;
  const label = listening ? 'Listening...' : processing ? 'Thinking...' : 'Tap to Speak';

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.ring, { borderColor: orbColor, transform: [{ scale }] }]}>
        <TouchableOpacity activeOpacity={0.85} style={[styles.orb, { backgroundColor: orbColor }]} onPress={onPress}>
          <Text style={styles.icon}>{listening ? '■' : '🎙'}</Text>
        </TouchableOpacity>
      </Animated.View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 24 },
  ring: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orb: {
    width: 136,
    height: 136,
    borderRadius: 68,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  icon: { fontSize: 44, color: '#fff' },
  label: { color: THEME.text, fontSize: 16, fontWeight: '600', marginTop: 14 },
});
