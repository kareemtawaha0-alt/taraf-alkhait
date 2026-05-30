import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { tap, warning } from '../utils/haptics';

const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const CREAM = '#FFF0CF';
const ORANGE_LIGHT = '#FF8A1F';

function getTypeStyle(type) {
  switch (type) {
    case 'RED':
      return {
        bg: '#C92535',
        border: '#FF6F7C',
        text: '#FFFFFF',
        icon: 'flag-variant',
        iconBg: '#FFF4F5',
        iconColor: '#B31324',
        glow: 'rgba(255,255,255,0.16)'
      };

    case 'BLUE':
      return {
        bg: '#145BE8',
        border: '#72AAFF',
        text: '#FFFFFF',
        icon: 'shield-outline',
        iconBg: '#F3F8FF',
        iconColor: '#1048BE',
        glow: 'rgba(255,255,255,0.16)'
      };

    case 'ASSASSIN':
      return {
        bg: '#050A13',
        border: '#344054',
        text: WHITE,
        icon: 'skull-outline',
        iconBg: 'rgba(255,255,255,0.12)',
        iconColor: WHITE,
        glow: 'rgba(255,255,255,0.08)'
      };

    default:
      return {
        bg: '#A97824',
        border: '#E0B45A',
        text: '#FFFFFF',
        icon: 'circle-outline',
        iconBg: 'rgba(255,255,255,0.18)',
        iconColor: '#FFFFFF',
        glow: 'rgba(255,255,255,0.12)'
      };
  }
}

function typeEmoji(type) {
  if (type === 'ASSASSIN') return '☠️';
  return '';
}

function shouldShowTeamLogo(type) {
  return type === 'RED' || type === 'BLUE' || type === 'ASSASSIN';
}

export default function CardTile({
  word,
  size,
  width,
  height,
  isSpymaster,
  canSelect,
  onSelect
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const flip = useRef(new Animated.Value(isSpymaster || word.isRevealed ? 1 : 0)).current;

  const tileWidth = width || size || 72;
  const tileHeight = height || size || 72;
  const cleanText = String(word.text || '').trim();
  const textLength = cleanText.replace(/\s+/g, '').length;
  const compactText = tileWidth < 70;
  const longText = textLength >= 5;
  const veryLongText = textLength >= 8;
  const tinyText = textLength >= 12;

  const frontDynamicWordStyle = compactText
    ? tinyText
      ? styles.frontWordTiny
      : veryLongText
        ? styles.frontWordVeryLong
        : longText
          ? styles.frontWordLong
          : null
    : veryLongText
      ? styles.frontWordLongDesktop
      : null;

  const backDynamicWordStyle = compactText
    ? tinyText
      ? styles.backWordTiny
      : veryLongText
        ? styles.backWordVeryLong
        : longText
          ? styles.backWordLong
          : null
    : veryLongText
      ? styles.backWordLongDesktop
      : null;

  const palette = getTypeStyle(word.type);
  const showEmoji = false;
  const showNeutralIcon = word.type === 'NEUTRAL';
  const showTeamLogo = shouldShowTeamLogo(word.type);
  const showSpymasterRevealedMark = isSpymaster && word.isRevealed;

  useEffect(() => {
    Animated.timing(flip, {
      toValue: isSpymaster || word.isRevealed ? 1 : 0,
      duration: 420,
      useNativeDriver: false
    }).start();
  }, [word.isRevealed, isSpymaster, flip]);

  const frontRotate = flip.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg']
  });

  const backRotate = flip.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg']
  });

  const frontOpacity = flip.interpolate({
    inputRange: [0, 0.48, 0.52, 1],
    outputRange: [1, 1, 0, 0]
  });

  const backOpacity = flip.interpolate({
    inputRange: [0, 0.48, 0.52, 1],
    outputRange: [0, 0, 1, 1]
  });

  return (
    <Pressable
      disabled={!canSelect || word.isRevealed}
      onPressIn={() =>
        Animated.spring(scale, {
          toValue: 0.96,
          useNativeDriver: false
        }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: false
        }).start()
      }
      onPress={async () => {
        if (!canSelect) {
          await warning();
          return;
        }

        await tap();
        onSelect(word.id);
      }}
    >
      <Animated.View
        style={[
          styles.tileShell,
          {
            width: tileWidth,
            height: tileHeight,
            transform: [{ scale }]
          }
        ]}
      >
        <Animated.View
          style={[
            styles.face,
            styles.frontFace,
            {
              opacity: frontOpacity,
              transform: [
                { perspective: 900 },
                { rotateY: frontRotate }
              ]
            }
          ]}
        >
          <View pointerEvents="none" style={styles.frontGlow} />
          <View pointerEvents="none" style={styles.frontCorner} />

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.25}
            ellipsizeMode="clip"
            style={[
              styles.frontWord,
              compactText && styles.frontWordCompact,
              frontDynamicWordStyle
            ]}
          >
            {cleanText}
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.face,
            styles.backFace,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              opacity: backOpacity,
              transform: [
                { perspective: 900 },
                { rotateY: backRotate }
              ]
            }
          ]}
        >
          <View pointerEvents="none" style={[styles.backGlow, { backgroundColor: palette.glow }]} />
          <View pointerEvents="none" style={styles.backTopLine} />

          {showTeamLogo && (
            <View style={[
              styles.teamLogo,
              compactText && styles.teamLogoCompact,
              { backgroundColor: palette.iconBg }
            ]}>
              <MaterialCommunityIcons
                name={palette.icon}
                size={compactText ? 12 : 15}
                color={palette.iconColor}
              />
            </View>
          )}

          {showNeutralIcon && (
            <View style={[styles.neutralMark, compactText && styles.neutralMarkCompact]}>
              <MaterialCommunityIcons
                name="dots-horizontal"
                size={17}
                color="#FFFFFF"
              />
            </View>
          )}

          {showEmoji && (
            <Text style={styles.typeEmoji}>
              {typeEmoji(word.type)}
            </Text>
          )}

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.38}
            ellipsizeMode="clip"
            style={[
              styles.backWord,
              compactText && styles.backWordCompact,
              backDynamicWordStyle,
              { color: palette.text }
            ]}
          >
            {cleanText}
          </Text>

          {showSpymasterRevealedMark && (
            <View pointerEvents="none" style={styles.spymasterRevealedOverlay} />
          )}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tileShell: {
    position: 'relative'
  },

  face: {
    position: 'absolute',
    inset: 0,
    borderRadius: 16,
    borderWidth: 1.7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    paddingVertical: 6,
    overflow: 'hidden',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.28,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    backfaceVisibility: 'hidden'
  },

  frontFace: {
    backgroundColor: CREAM,
    borderColor: '#FFC76F'
  },

  backFace: {
    backgroundColor: '#A97824',
    borderColor: '#E0B45A'
  },

  frontGlow: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 999,
    backgroundColor: 'rgba(255,138,31,0.18)',
    top: -46,
    right: -38
  },

  frontCorner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'rgba(16,42,99,0.08)',
    bottom: -16,
    left: -13,
    transform: [{ rotate: '16deg' }]
  },

  backGlow: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 999,
    top: -48,
    right: -40
  },

  backTopLine: {
    position: 'absolute',
    top: 0,
    left: 9,
    right: 9,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.42)'
  },

  spymasterRevealedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8,23,53,0.68)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.34)',
    zIndex: 25
  },

  teamLogo: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 24,
    height: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    borderColor: 'rgba(16,42,99,0.22)',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4
  },

  teamLogoCompact: {
    top: 3,
    left: 3,
    width: 20,
    height: 20,
    borderRadius: 8,
    borderWidth: 1
  },

  neutralMark: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 20,
    height: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  neutralMarkCompact: {
    top: 3,
    left: 3,
    width: 18,
    height: 18
  },

  typeEmoji: {
    fontSize: 21,
    marginBottom: 3,
    textAlign: 'center'
  },

  frontWord: {
    width: '100%',
    minWidth: 0,
    color: NAVY,
    fontSize: 12.8,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 16.5,
    maxWidth: '100%',
    includeFontPadding: false
  },

  frontWordCompact: {
    fontSize: 8.4,
    lineHeight: 10.5,
    maxWidth: '100%',
    paddingHorizontal: 1
  },

  frontWordLong: {
    fontSize: 7.6,
    lineHeight: 9.6,
    maxWidth: '100%',
    paddingHorizontal: 0
  },

  frontWordVeryLong: {
    fontSize: 6.7,
    lineHeight: 8.8,
    maxWidth: '100%',
    paddingHorizontal: 0
  },

  frontWordTiny: {
    fontSize: 5.8,
    lineHeight: 7.8,
    maxWidth: '100%',
    paddingHorizontal: 0
  },

  frontWordLongDesktop: {
    fontSize: 10.2,
    lineHeight: 13,
    maxWidth: '100%'
  },

  backWord: {
    width: '100%',
    minWidth: 0,
    fontSize: 12.5,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    lineHeight: 16,
    maxWidth: '100%',
    includeFontPadding: false,
    textShadowColor: 'rgba(0,0,0,0.26)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2
  },

  backWordCompact: {
    fontSize: 8.2,
    lineHeight: 10.4,
    maxWidth: '100%',
    marginTop: 8,
    paddingHorizontal: 1
  },

  backWordLong: {
    fontSize: 7.4,
    lineHeight: 9.5,
    maxWidth: '100%',
    marginTop: 8,
    paddingHorizontal: 0
  },

  backWordVeryLong: {
    fontSize: 6.5,
    lineHeight: 8.6,
    maxWidth: '100%',
    marginTop: 8,
    paddingHorizontal: 0
  },

  backWordTiny: {
    fontSize: 5.7,
    lineHeight: 7.7,
    maxWidth: '100%',
    marginTop: 8,
    paddingHorizontal: 0
  },

  backWordLongDesktop: {
    fontSize: 10,
    lineHeight: 12.8,
    maxWidth: '100%'
  }
});
