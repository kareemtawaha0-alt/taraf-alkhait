import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export default function SelectorPanel({ game, currentPlayer, onClaimSelector }) {
  const selector = game.players.find(
    (player) => player.clientId === game.selectorClientId
  );

  const isMyTurn = currentPlayer?.team === game.currentTurn;
  const isAgent = currentPlayer?.role === 'AGENT';
  const canClaim =
    isMyTurn &&
    isAgent &&
    !game.selectorClientId &&
    game.status === 'PLAYING';

  const isMeSelector = currentPlayer?.clientId === game.selectorClientId;

  let statusText = 'اختاروا لاعب يكبس البطاقات';

  if (selector) {
    statusText = isMeSelector
      ? 'أنت ماسك الاختيار'
      : `${selector.nickname} ماسك الاختيار`;
  } else if (!isMyTurn) {
    statusText = 'بانتظار الفريق الآخر';
  } else if (!isAgent) {
    statusText = 'اللاعب فقط يقدر يمسك الاختيار';
  }

  return (
    <View style={styles.panel}>
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <MaterialCommunityIcons
            name="gesture-tap-button"
            size={22}
            color={COLORS.primary}
          />
        </View>

        <View style={styles.textBlock}>
          <Text style={styles.title}>ماسك الاختيار</Text>
          <Text numberOfLines={2} style={styles.subtitle}>
            {statusText}
          </Text>
        </View>
      </View>

      {canClaim ? (
        <Pressable
          onPress={onClaimSelector}
          style={({ pressed }) => [
            styles.claimButton,
            pressed && styles.pressed
          ]}
        >
          <Text style={styles.claimText}>أنا ماسك الاختيار</Text>
        </Pressable>
      ) : (
        <View style={styles.statusBox}>
          <MaterialCommunityIcons
            name={selector ? 'check-decagram' : 'information-outline'}
            size={18}
            color={selector ? COLORS.success : COLORS.muted}
          />
          <Text numberOfLines={1} style={styles.statusText}>
            {selector ? 'الكبس محدد' : 'غير محدد بعد'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    height: 128,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(12,16,24,0.96)',
    padding: 12,
    justifyContent: 'space-between'
  },
  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 9
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    backgroundColor: 'rgba(212,175,55,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  textBlock: {
    flex: 1,
    alignItems: 'flex-end'
  },
  title: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
    lineHeight: 16
  },
  claimButton: {
    minHeight: 40,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,224,146,0.45)',
    backgroundColor: '#B89643',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    shadowColor: '#D9B45B',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },
  pressed: {
    transform: [{ scale: 0.985 }]
  },
  claimText: {
    color: '#F8E8B7',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },
  statusBox: {
    minHeight: 38,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 8
  },
  statusText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  }
});