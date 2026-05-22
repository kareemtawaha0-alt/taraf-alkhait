import React from 'react';
import { StyleSheet, View } from 'react-native';

export default function TeamCardShell({
  team = 'RED',
  style,
  children
}) {
  const isRed = team === 'RED';

  return (
    <View
      style={[
        styles.base,
        isRed ? styles.redBase : styles.blueBase,
        style
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.glowCircle,
          isRed ? styles.redGlowCircle : styles.blueGlowCircle
        ]}
      />

      <View
        pointerEvents="none"
        style={[
          styles.diagonalBandOne,
          isRed ? styles.redBand : styles.blueBand
        ]}
      />

      <View
        pointerEvents="none"
        style={[
          styles.diagonalBandTwo,
          isRed ? styles.redBandSoft : styles.blueBandSoft
        ]}
      />

      <View
        pointerEvents="none"
        style={styles.topHighlight}
      />

      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    position: 'relative',
    overflow: 'hidden'
  },

  content: {
    position: 'relative',
    zIndex: 2
  },

  redBase: {
    backgroundColor: '#8E1E31',
    borderColor: '#FF6B78'
  },

  blueBase: {
    backgroundColor: '#16468A',
    borderColor: '#6AA7FF'
  },

  glowCircle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 999,
    top: -30,
    left: -30,
    opacity: 0.18,
    zIndex: 0
  },

  redGlowCircle: {
    backgroundColor: '#FF9DA8'
  },

  blueGlowCircle: {
    backgroundColor: '#8EC1FF'
  },

  diagonalBandOne: {
    position: 'absolute',
    width: 180,
    height: 42,
    right: -40,
    top: 12,
    borderRadius: 20,
    transform: [{ rotate: '-24deg' }],
    opacity: 0.18,
    zIndex: 0
  },

  diagonalBandTwo: {
    position: 'absolute',
    width: 160,
    height: 34,
    left: -30,
    bottom: 8,
    borderRadius: 20,
    transform: [{ rotate: '-24deg' }],
    opacity: 0.14,
    zIndex: 0
  },

  redBand: {
    backgroundColor: '#FFB1BA'
  },

  blueBand: {
    backgroundColor: '#B9D7FF'
  },

  redBandSoft: {
    backgroundColor: '#FFD4DA'
  },

  blueBandSoft: {
    backgroundColor: '#DCEBFF'
  },

  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    zIndex: 1
  }
});