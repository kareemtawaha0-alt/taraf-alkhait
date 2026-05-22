import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export default function AppLogoBadge({ compact = false }) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(glowAnim, {
          toValue: 0.72,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();
  }, [floatAnim, glowAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4]
  });

  const iconSize = compact ? 42 : 58;
  const titleSize = compact ? 16 : 22;
  const subtitleSize = compact ? 10 : 12;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          transform: [{ translateY }],
          opacity: glowAnim
        }
      ]}
    >
      <View style={[styles.iconShell, { width: iconSize, height: iconSize, borderRadius: iconSize / 2 }]}>
        <View style={styles.threadRing} />
        <View style={styles.threadDotRed} />
        <View style={styles.threadDotBlue} />
        <Text style={styles.iconEmoji}>🪢</Text>
      </View>

      <View style={styles.textBlock}>
        <Text style={[styles.title, { fontSize: titleSize }]}></Text>
        <Text style={[styles.subtitle, { fontSize: subtitleSize }]}>
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 10
  },
  iconShell: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    overflow: 'hidden'
  },
  threadRing: {
    position: 'absolute',
    width: '72%',
    height: '72%',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.22)'
  },
  threadDotRed: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#D95B66'
  },
  threadDotBlue: {
    position: 'absolute',
    bottom: 9,
    left: 9,
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#5C95E8'
  },
  iconEmoji: {
    fontSize: 20
  },
  textBlock: {
    alignItems: 'flex-end'
  },
  title: {
    color: COLORS.primary,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },
  subtitle: {
    color: COLORS.muted,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2
  }
});