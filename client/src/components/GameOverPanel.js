import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fullTeamLabel } from '../utils/labels';

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';

function getWinnerMeta(winner) {
  if (winner === 'RED') {
    return {
      icon: 'flag-variant',
      label: 'الفريق الأول',
      accent: ORANGE_LIGHT,
      soft: 'rgba(255,138,31,0.13)'
    };
  }

  if (winner === 'BLUE') {
    return {
      icon: 'shield-outline',
      label: 'الفريق الثاني',
      accent: BABY_BLUE,
      soft: 'rgba(167,216,255,0.13)'
    };
  }

  return {
    icon: 'trophy-outline',
    label: 'الفائز',
    accent: ORANGE_LIGHT,
    soft: 'rgba(255,138,31,0.13)'
  };
}

export default function GameOverPanel({ game }) {
  const winnerName = fullTeamLabel(game.winner, game.teamNames);
  const pulse = useRef(new Animated.Value(0.85)).current;
  const float = useRef(new Animated.Value(0)).current;

  const winnerMeta = getWinnerMeta(game.winner);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulse, {
          toValue: 0.82,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    ).start();
  }, [pulse, float]);

  const translateY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5]
  });

  return (
    <View style={styles.wrapper}>
      <View pointerEvents="none" style={styles.orangeGlow} />
      <View pointerEvents="none" style={styles.blueGlow} />
      <View pointerEvents="none" style={styles.cornerRing} />

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.confettiDot, styles.dotOne, { backgroundColor: winnerMeta.accent }]} />
        <View style={[styles.confettiDot, styles.dotTwo, { backgroundColor: BABY_BLUE }]} />
        <View style={[styles.confettiDot, styles.dotThree, { backgroundColor: ORANGE_LIGHT }]} />
        <View style={[styles.confettiLine, styles.lineOne, { backgroundColor: winnerMeta.accent }]} />
        <View style={[styles.confettiLine, styles.lineTwo, { backgroundColor: BABY_BLUE }]} />
      </View>

      <Animated.View
        style={[
          styles.trophyCircle,
          {
            opacity: pulse,
            transform: [{ translateY }]
          }
        ]}
      >
        <MaterialCommunityIcons name="trophy-award" size={42} color={ORANGE_LIGHT} />
      </Animated.View>

      <Text style={styles.overTitle}>انتهت الجولة</Text>

      <View style={styles.winnerCard}>
        <View style={[styles.winnerIcon, { backgroundColor: winnerMeta.soft, borderColor: `${winnerMeta.accent}66` }]}>
          <MaterialCommunityIcons name={winnerMeta.icon} size={22} color={winnerMeta.accent} />
        </View>

        <View style={styles.winnerTextBlock}>
          <Text style={styles.winnerLabel}>الفائز</Text>
          <Text numberOfLines={1} style={styles.winnerText}>
            {winnerName}
          </Text>
        </View>
      </View>

      {!!game.reason && (
        <Text style={styles.reasonText}>
          {game.reason}
        </Text>
      )}

      <View style={styles.bottomBadge}>
        <MaterialCommunityIcons name="flag-checkered" size={18} color={NAVY} />
        <Text style={styles.bottomBadgeText}>تم حسم الجولة</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderRadius: 30,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 11,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.34,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 11 },
    elevation: 10
  },

  orangeGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.17)',
    top: -112,
    right: -92
  },

  blueGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: 'rgba(167,216,255,0.10)',
    bottom: -92,
    left: -76
  },

  cornerRing: {
    position: 'absolute',
    width: 115,
    height: 115,
    borderRadius: 999,
    borderWidth: 14,
    borderColor: 'rgba(255,255,255,0.045)',
    bottom: -55,
    right: -46
  },

  trophyCircle: {
    width: 86,
    height: 86,
    borderRadius: 999,
    borderWidth: 1.4,
    borderColor: 'rgba(255,138,31,0.42)',
    backgroundColor: 'rgba(255,138,31,0.11)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },

  overTitle: {
    color: WHITE,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  winnerCard: {
    width: '100%',
    minHeight: 70,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.075)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10
  },

  winnerIcon: {
    width: 46,
    height: 46,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },

  winnerTextBlock: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  winnerLabel: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  winnerText: {
    color: ORANGE_LIGHT,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2
  },

  reasonText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 22,
    maxWidth: 360
  },

  bottomBadge: {
    minHeight: 38,
    borderRadius: 999,
    backgroundColor: BABY_BLUE,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 2
  },

  bottomBadgeText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  confettiDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 999,
    opacity: 0.62
  },

  dotOne: {
    top: 24,
    right: 32
  },

  dotTwo: {
    top: 62,
    left: 38
  },

  dotThree: {
    bottom: 28,
    right: 58
  },

  confettiLine: {
    position: 'absolute',
    width: 26,
    height: 4,
    borderRadius: 999,
    opacity: 0.36
  },

  lineOne: {
    top: 36,
    left: 76,
    transform: [{ rotate: '-22deg' }]
  },

  lineTwo: {
    bottom: 46,
    left: 44,
    transform: [{ rotate: '18deg' }]
  }
});
