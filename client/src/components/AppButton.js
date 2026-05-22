import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

function getVariantStyles(variant) {
  switch (variant) {
    case 'danger':
    case 'red':
      return {
        backgroundColor: COLORS.red,
        borderColor: 'rgba(255,255,255,0.14)',
        glowColor: 'rgba(230,57,70,0.20)',
        textColor: '#FFFFFF',
        iconColor: '#FFFFFF'
      };

    case 'blue':
      return {
        backgroundColor: COLORS.blue,
        borderColor: 'rgba(255,255,255,0.14)',
        glowColor: 'rgba(30,136,229,0.20)',
        textColor: '#FFFFFF',
        iconColor: '#FFFFFF'
      };

  case 'navy':
  return {
    backgroundColor: '#102A63',
    borderColor: 'rgba(255,255,255,0.18)',
    glowColor: 'rgba(255,138,31,0.12)',
    textColor: '#FFFFFF',
    iconColor: '#FFFFFF'
  };

case 'ghost':
case 'secondary':
  return {
    backgroundColor: 'rgba(16,28,44,0.92)',
    borderColor: 'rgba(255,255,255,0.16)',
    glowColor: 'rgba(255,255,255,0.04)',
    textColor: '#FFFFFF',
    iconColor: '#FFFFFF'
  };

    case 'gray':
    case 'grey':
      return {
        backgroundColor: '#29384B',
        borderColor: 'rgba(255,255,255,0.14)',
        glowColor: 'rgba(156,163,175,0.12)',
        textColor: '#FFFFFF',
        iconColor: '#FFFFFF'
      };

    case 'gold':
    case 'yellow':
    case 'primary':
    default:
      return {
        backgroundColor: COLORS.gold,
        borderColor: 'rgba(255,255,255,0.20)',
        glowColor: 'rgba(255,210,77,0.20)',
        textColor: COLORS.backgroundDeep,
        iconColor: COLORS.backgroundDeep
      };
  }
}

export default function AppButton({
  title,
  onPress,
  disabled = false,
  variant = 'primary',
  icon,
  style,
  textStyle
}) {
  const palette = getVariantStyles(variant);

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrapper,
        style,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View
        style={[
          styles.mainButton,
          {
            backgroundColor: palette.backgroundColor,
            borderColor: palette.borderColor
          }
        ]}
      >
        <View pointerEvents="none" style={[styles.softGlow, { backgroundColor: palette.glowColor }]} />
        <View pointerEvents="none" style={styles.topLine} />

        <View style={styles.contentRow}>
          {!!icon && (
            <MaterialCommunityIcons
              name={icon}
              size={20}
              color={palette.iconColor}
            />
          )}

          <Text
            numberOfLines={1}
            style={[
              styles.text,
              { color: palette.textColor },
              textStyle
            ]}
          >
            {title}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    minHeight: 54
  },

  mainButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  softGlow: {
    position: 'absolute',
    width: 140,
    height: 56,
    right: -44,
    top: -22,
    borderRadius: 999,
    transform: [{ rotate: '-18deg' }]
  },

  topLine: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.22)'
  },

  contentRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },

  text: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  },

  disabled: {
    opacity: 0.52
  }
});