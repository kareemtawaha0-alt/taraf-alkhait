import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';

function TeamCard({ name, score, active, side }) {
  const isRed = side === 'red';

  const palette = isRed
    ? {
        main: '#D93A3A',
        soft: 'rgba(217,58,58,0.18)',
        icon: 'flag-variant',
        label: 'الأحمر'
      }
    : {
        main: '#2E6BFF',
        soft: 'rgba(46,107,255,0.18)',
        icon: 'shield-outline',
        label: 'الأزرق'
      };

  return (
    <View
      style={[
        styles.teamCard,
        { borderColor: active ? ORANGE_LIGHT : 'rgba(255,255,255,0.16)' },
        active && styles.teamCardActive
      ]}
    >
      <View pointerEvents="none" style={[styles.teamAccent, { backgroundColor: palette.main }]} />

      <View style={styles.teamTopRow}>
        <View style={[styles.teamIcon, { backgroundColor: palette.main }]}>
          <MaterialCommunityIcons name={palette.icon} size={15} color={WHITE} />
        </View>

        {active && (
          <View style={styles.turnBadge}>
            <Text style={styles.turnBadgeText}>الدور</Text>
          </View>
        )}
      </View>

      <Text style={styles.scoreText}>{score}</Text>
      <Text numberOfLines={1} style={styles.teamName}>{name}</Text>
      <Text style={styles.teamLabel}>{palette.label}</Text>
    </View>
  );
}

function TargetCard({ gameTitle, boardCompleted = 0, boardTotal = 0 }) {
  const cleanTitle = String(gameTitle || '').trim() || 'هنت';
  const completed = Number(boardCompleted || 0);
  const total = Number(boardTotal || 0);
  const remaining = total > 0 ? Math.max(0, total - completed) : 0;

  return (
    <View style={styles.targetCard}>
      <View pointerEvents="none" style={styles.targetGlow} />

      <View style={styles.gameBadge}>
        <MaterialCommunityIcons name="gamepad-variant-outline" size={15} color={NAVY} />
        <Text numberOfLines={1} style={styles.gameBadgeText}>اسم اللعبة</Text>
      </View>

      <Text numberOfLines={2} style={styles.gameTitle}>{cleanTitle}</Text>

      <View style={styles.targetDivider} />

      <View style={styles.targetBottomRow}>
        <MaterialCommunityIcons name="format-list-checks" size={16} color={ORANGE} />
        <Text style={styles.targetLabel}>الأعلى بعد نهاية الأسئلة</Text>
      </View>

      {total > 0 && (
        <Text style={styles.targetValue}>{remaining}/{total}</Text>
      )}
    </View>
  );
}

export default function HintScoreboard({
  redName,
  blueName,
  redScore,
  blueScore,
  currentTurn,
  gameTitle,
  boardCompleted = 0,
  boardTotal = 0,
  redTeamValue,
  blueTeamValue
}) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.headerLine} />
        <Text style={styles.headerText}>لوحة النقاط</Text>
        <View style={styles.headerLine} />
      </View>

      <View style={styles.row}>
        <TeamCard
          name={redName}
          score={redScore}
          active={currentTurn === redTeamValue}
          side="red"
        />

        <TargetCard gameTitle={gameTitle} boardCompleted={boardCompleted} boardTotal={boardTotal} />

        <TeamCard
          name={blueName}
          score={blueScore}
          active={currentTurn === blueTeamValue}
          side="blue"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8
  },

  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 2
  },

  headerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(16,42,99,0.22)'
  },

  headerText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  row: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: 9
  },

  teamCard: {
    flex: 0.82,
    minHeight: 96,
    borderRadius: 24,
    borderWidth: 1.4,
    backgroundColor: NAVY,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 28,
    paddingBottom: 8,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6
  },

  teamCardActive: {
    transform: [{ scale: 1.01 }]
  },


  teamAccent: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    height: 5
  },

  teamTopRow: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  teamIcon: {
    width: 27,
    height: 27,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },

  turnBadge: {
    minHeight: 22,
    borderRadius: 999,
    backgroundColor: ORANGE_LIGHT,
    paddingHorizontal: 7,
    justifyContent: 'center'
  },

  turnBadgeText: {
    color: NAVY,
    fontSize: 8,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  scoreText: {
    color: WHITE,
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 35,
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0,0,0,0.30)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5
  },

  teamName: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 1
  },

  teamLabel: {
    color: 'rgba(255,255,255,0.46)',
    fontSize: 8,
    fontWeight: '900',
    writingDirection: 'rtl',
    marginTop: 1
  },

  targetCard: {
    flex: 1.08,
    minHeight: 96,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.30)',
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    paddingHorizontal: 8,
    paddingVertical: 9,
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5
  },

  targetGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: 'rgba(242,106,0,0.14)',
    top: -82,
    left: -70
  },

  gameBadge: {
    minHeight: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(242,106,0,0.10)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 8,
    marginBottom: 4
  },

  gameBadgeText: {
    color: NAVY,
    fontSize: 9,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  gameTitle: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 20
  },

  targetDivider: {
    width: '72%',
    height: 1,
    backgroundColor: 'rgba(16,42,99,0.14)',
    marginVertical: 6
  },

  targetBottomRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },

  targetLabel: {
    color: NAVY,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  targetValue: {
    color: NAVY,
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'monospace',
    lineHeight: 25
  }
});
