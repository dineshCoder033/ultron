import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { THEME } from '../constants/theme';

export default function VoiceOrb({ listening, processing, onPress }) {
  const pulse = useRef(new Animated.Value(1)).current;
  const outerPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (listening || processing) {
      const innerLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.12, duration: listening ? 500 : 750, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1.0, duration: listening ? 500 : 750, useNativeDriver: true }),
        ])
      );
      const outerLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(outerPulse, { toValue: 1.24, duration: listening ? 700 : 1000, useNativeDriver: true }),
          Animated.timing(outerPulse, { toValue: 1.0, duration: listening ? 700 : 1000, useNativeDriver: true }),
        ])
      );
      innerLoop.start();
      outerLoop.start();
      return () => {
        innerLoop.stop();
        outerLoop.stop();
      };
    }
    pulse.setValue(1);
    outerPulse.setValue(1);
    return undefined;
  }, [listening, processing, pulse, outerPulse]);

  const coreColor = listening ? THEME.primaryGlow : processing ? THEME.primaryDark : THEME.primary;
  const label = listening ? 'LISTENING...' : processing ? 'ANALYSING...' : 'TAP TO SPEAK';
  const subLabel = listening ? 'Tap to stop' : processing ? 'Ultron Brain active' : 'Voice Core Ready';

  return (
    <View style={styles.container}>
      <View style={styles.coreStage}>
        <Animated.View
          style={[
            styles.outerRing,
            { borderColor: listening ? THEME.primaryGlow : 'rgba(239,68,68,0.35)', transform: [{ scale: outerPulse }] },
          ]}
        />
        <Animated.View style={[styles.midRing, { borderColor: coreColor, transform: [{ scale: pulse }] }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.orb, { backgroundColor: '#1A0709', borderColor: coreColor }]}
            onPress={onPress}
          >
            <View style={[styles.innerCore, { backgroundColor: coreColor }]}>
              <Text style={styles.icon}>{listening ? '■' : '◉'}</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
      <Text style={[styles.label, { color: listening ? THEME.primaryGlow : THEME.text }]}>{label}</Text>
      <Text style={styles.subLabel}>{subLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 20 },
  coreStage: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
  },
  midRing: {
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239,68,68,0.06)',
  },
  orb: {
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 16,
    shadowColor: THEME.primaryGlow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 20,
  },
  innerCore: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 30, color: '#FFFFFF', fontWeight: '700' },
  label: { fontSize: 15, fontWeight: '800', letterSpacing: 2, marginTop: 12 },
  subLabel: { color: THEME.muted, fontSize: 12, marginTop: 4 },
});
