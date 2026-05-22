import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fullTeamLabel } from '../utils/labels';

const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';

function getTurnMeta(team) {
  if (team === 'RED') {
    return {
      icon: 'flag-variant',
      label: 'الفريق الأول',
      accent: ORANGE_LIGHT
    };
  }

  return {
    icon: 'shield-outline',
    label: 'الفريق الثاني',
    accent: BABY_BLUE
  };
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export default function TimerBar({ game }) {
  const meta = getTurnMeta(game.currentTurn);

  const waitingForClue = game.status === 'PLAYING' && !game.clue;
  const total = Math.max(1, game.timer || 60);
  const remaining = waitingForClue ? total : Math.max(0, game.remainingTime ?? total);
  const progress = Math.max(0, Math.min(1, remaining / total));

  return (
    <View style={styles.wrapper}>
      <View pointerEvents="none" style={styles.glow} />

      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: meta.accent }]}>
          <MaterialCommunityIcons
            name={meta.icon}
            size={18}
            color={meta.accent === BABY_BLUE ? NAVY : WHITE}
          />
        </View>

        <View style={styles.turnTextBlock}>
          <Text style={styles.smallLabel}>الدور</Text>
          <Text numberOfLines={1} style={styles.teamText}>
            {fullTeamLabel(game.currentTurn, game.teamNames) || meta.label}
          </Text>
        </View>
      </View>

      <Text style={styles.timerNumber}>
        {formatTime(remaining)}
      </Text>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${progress * 100}%`,
              backgroundColor: meta.accent
            }
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    minHeight: 90,
    borderRadius: 24,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    paddingHorizontal: 9,
    paddingVertical: 9,
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.20,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4
  },

  glow: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.11)',
    top: -55,
    right: -45
  },

  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    alignSelf: 'center',
    maxWidth: '92%'
  },

  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },

  turnTextBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    maxWidth: 108
  },

  smallLabel: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 9,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center'
  },

  teamText: {
    color: WHITE,
    fontSize: 10.5,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'center',
    marginTop: 1
  },

  timerNumber: {
    color: WHITE,
    fontSize: 24,
    fontWeight: '900',
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 27,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },

  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden'
  },

  fill: {
    height: '100%',
    borderRadius: 999
  }
});
