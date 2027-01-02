import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { THEME } from '../constants/theme';

const BAR_BASE = [0.38, 0.72, 1.0, 0.65, 0.42];

export default function VoiceOrb({ listening, processing, onPress }) {
  const glowScale = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0.35)).current;
  const bars = useRef(BAR_BASE.map((v) => new Animated.Value(v))).current;

  useEffect(() => {
    const active = listening || processing;

    const haloAnim = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(glowScale, {
            toValue: active ? 1.18 : 1.06,
            duration: active ? 650 : 1800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowScale, {
            toValue: 1,
            duration: active ? 650 : 1800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: active ? 0.8 : 0.35,
            duration: active ? 650 : 1800,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: active ? 0.3 : 0.16,
            duration: active ? 650 : 1800,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    haloAnim.start();

    const barLoops = bars.map((bar, i) => {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(bar, {
            toValue: active ? (i % 2 === 0 ? 1.0 : 0.35) : BAR_BASE[i],
            duration: active ? 240 + i * 75 : 900,
            useNativeDriver: true,
          }),
          Animated.timing(bar, {
            toValue: active ? (i % 2 === 0 ? 0.28 : 0.95) : BAR_BASE[i] * 0.72,
            duration: active ? 240 + i * 75 : 900,
            useNativeDriver: true,
          }),
        ])
      );
      anim.start();
      return anim;
    });

    return () => {
      haloAnim.stop();
      barLoops.forEach((l) => l.stop());
    };
  }, [listening, processing, glowScale, glowOpacity, bars]);

  const accent = listening ? THEME.primaryGlow : processing ? '#FF6B6B' : THEME.primary;
  const stateLabel = listening ? 'LISTENING' : processing ? 'THINKING' : 'STANDBY';

  return (
    <View style={styles.wrap}>
      <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.touchArea}>
        <Animated.View
          style={[
            styles.halo,
            {
              borderColor: accent,
              opacity: glowOpacity,
              transform: [{ scale: glowScale }],
            },
          ]}
        />
        <View style={[styles.core, { borderColor: accent }]}>
          <View style={styles.waveform}>
            {bars.map((val, idx) => (
              <Animated.View
                key={idx}
                style={[
                  styles.bar,
                  {
                    backgroundColor: accent,
                    transform: [{ scaleY: val }],
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.pill}>
        <View style={[styles.dot, { backgroundColor: listening || processing ? THEME.primaryGlow : THEME.muted }]} />
        <Text style={styles.pillText}>{stateLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginTop: 14, marginBottom: 16 },
  touchArea: {
    width: 196,
    height: 196,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 192,
    height: 192,
    borderRadius: 96,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,30,45,0.06)',
  },
  core: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: '#0C0607',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 18,
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 22,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    gap: 8,
  },
  bar: {
    width: 6,
    height: 46,
    borderRadius: 3,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 16,
    backgroundColor: THEME.card,
    borderColor: THEME.cardBorder,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  pillText: {
    color: THEME.text,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
});
