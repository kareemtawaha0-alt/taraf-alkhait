import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { COLORS } from '../../theme/colors';

function Glow({ style, color = '#FFD24D' }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.glow,
        { backgroundColor: color },
        style
      ]}
    />
  );
}

function Thread({ style, color = 'rgba(255,210,77,0.22)' }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.thread,
        { borderColor: color },
        style
      ]}
    />
  );
}

function Dot({ style, color = 'rgba(255,210,77,0.55)' }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.dot,
        { backgroundColor: color },
        style
      ]}
    />
  );
}

export default function HuntHero({
  lobbyCode,
  isDisplayMode = false
}) {
  return (
    <View style={styles.hero}>
      <Glow style={styles.goldGlow} />
      <Glow color="#1E88E5" style={styles.blueGlow} />
      <Glow color="#E63946" style={styles.redGlow} />

      <Thread style={styles.threadOne} />
      <Thread color="rgba(30,136,229,0.20)" style={styles.threadTwo} />
      <Thread color="rgba(230,57,70,0.18)" style={styles.threadThree} />

      <Dot style={styles.dotOne} />
      <Dot color="rgba(30,136,229,0.65)" style={styles.dotTwo} />
      <Dot color="rgba(230,57,70,0.55)" style={styles.dotThree} />

      <View style={styles.leftDecorCard}>
        <MaterialCommunityIcons name="lightbulb-on-outline" size={28} color="#FFD24D" />
      </View>

      <View style={styles.mainContent}>
<View style={styles.logoLockup}>
  <Text style={styles.logoArabic}>طرف الخيط</Text>
  <View style={styles.logoUnderline} />
  <Text style={styles.logoEnglish}>راس براس</Text>
  <Text style={styles.logoTagline}>كل تلميح يقرّبكم من طرف الخيط</Text>
</View>

        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <MaterialCommunityIcons name="key-variant" size={13} color="#FFD24D" />
            <Text style={styles.metaText}>{lobbyCode}</Text>
          </View>

          {isDisplayMode && (
            <View style={styles.tvPill}>
              <MaterialCommunityIcons name="television-play" size={13} color="#061527" />
              <Text style={styles.tvText}>شاشة عرض</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.rightStack}>
        <View style={styles.miniCardTop}>
          <Text style={styles.miniCardIcon}>؟</Text>
        </View>

        <View style={styles.miniCardBottom}>
          <MaterialCommunityIcons name="link-variant" size={22} color="rgba(255,255,255,0.75)" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 128,
    borderRadius: 30,
    borderWidth: 1.3,
    borderColor: 'rgba(255,255,255,0.13)',
    backgroundColor: 'rgba(16,28,44,0.96)',
    overflow: 'hidden',
    position: 'relative',
    padding: 15,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },

  glow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 999,
    opacity: 0.13
  },
  logoLockup: {
  width: '100%',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 4
},

logoArabic: {
  color: '#D9B45B',
  fontSize: 34,
  fontWeight: '800',
  textAlign: 'center',
  writingDirection: 'rtl',
  includeFontPadding: false
},
logoUnderline: {
  width: 190,
  height: 2,
  borderRadius: 999,
  backgroundColor: 'rgba(217,180,91,0.55)',
  marginTop: 7,
  marginBottom: 10
},

logoEnglish: {
  color: '#D9B45B',
  fontSize: 18,
  fontWeight: '900',
  textAlign: 'center',
  letterSpacing: 7
},

logoTagline: {
  color: 'rgba(255,255,255,0.82)',
  fontSize: 14,
  fontWeight: '900',
  textAlign: 'center',
  writingDirection: 'rtl',
  marginTop: 9
},
  goldGlow: {
    top: -80,
    right: -55
  },

  blueGlow: {
    bottom: -95,
    left: -65,
    opacity: 0.11
  },

  redGlow: {
    top: 20,
    left: 80,
    opacity: 0.07
  },

  thread: {
    position: 'absolute',
    width: 150,
    height: 70,
    borderTopWidth: 1.4,
    borderRightWidth: 1.4,
    borderTopRightRadius: 999
  },

  threadOne: {
    top: 18,
    left: 58,
    transform: [{ rotate: '-18deg' }]
  },

  threadTwo: {
    bottom: 14,
    right: 82,
    transform: [{ rotate: '156deg' }]
  },

  threadThree: {
    top: 66,
    right: -18,
    transform: [{ rotate: '24deg' }]
  },

  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 999
  },

  dotOne: {
    top: 31,
    left: 79
  },

  dotTwo: {
    bottom: 28,
    right: 105
  },

  dotThree: {
    top: 72,
    right: 38,
    width: 6,
    height: 6
  },

  leftDecorCard: {
    width: 58,
    height: 58,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255,210,77,0.34)',
    backgroundColor: 'rgba(255,210,77,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  mainContent: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  titleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8
  },

  titleIcon: {
    width: 31,
    height: 31,
    borderRadius: 12,
    backgroundColor: '#FFD24D',
    alignItems: 'center',
    justifyContent: 'center'
  },

  title: {
    color: COLORS.text || '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  subtitle: {
    color: COLORS.muted || 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 3
  },

metaRow: {
  flexDirection: 'row-reverse',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  marginTop: 14,
  alignSelf: 'center',
  flexWrap: 'wrap',
  transform: [{ translateX: -130 }]
},

  metaPill: {
    minHeight: 27,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,210,77,0.22)',
    backgroundColor: 'rgba(255,210,77,0.08)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9
  },

  metaText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  tvPill: {
    minHeight: 27,
    borderRadius: 999,
    backgroundColor: '#FFD24D',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9
  },

  tvText: {
    color: '#061527',
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl'
  },

  rightStack: {
    width: 42,
    gap: 8,
    alignItems: 'center'
  },

  miniCardTop: {
    width: 40,
    height: 40,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '8deg' }]
  },

  miniCardIcon: {
    color: '#FFD24D',
    fontSize: 24,
    fontWeight: '900'
  },

  miniCardBottom: {
    width: 36,
    height: 36,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }]
  }
});