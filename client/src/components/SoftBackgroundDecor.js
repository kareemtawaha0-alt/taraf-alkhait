import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/colors';

function Blob({ style, color }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.blob,
        { backgroundColor: color },
        style
      ]}
    />
  );
}

function Ring({ style, color = 'rgba(255,255,255,0.18)' }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.ring,
        { borderColor: color },
        style
      ]}
    />
  );
}

function Dot({ style, color = 'rgba(255,255,255,0.34)' }) {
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

function Thread({ style, color = 'rgba(255,255,255,0.20)' }) {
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

export default function SoftBackgroundDecor() {
  return (
    <View pointerEvents="none" style={styles.root}>
      <View style={styles.orangeBase} />

      <Blob color="rgba(16,42,99,0.96)" style={styles.navyBlobTop} />
      <Blob color="rgba(16,42,99,0.88)" style={styles.navyBlobBottom} />
      <Blob color="rgba(255,255,255,0.18)" style={styles.whiteGlowOne} />
      <Blob color="rgba(255,255,255,0.12)" style={styles.whiteGlowTwo} />

      <Ring style={styles.ringOne} />
      <Ring style={styles.ringTwo} color="rgba(16,42,99,0.20)" />
      <Ring style={styles.ringThree} color="rgba(255,255,255,0.15)" />

      <Thread style={styles.threadOne} />
      <Thread style={styles.threadTwo} color="rgba(16,42,99,0.20)" />
      <Thread style={styles.threadThree} color="rgba(255,255,255,0.16)" />

      <Dot style={styles.dotOne} />
      <Dot style={styles.dotTwo} color="rgba(16,42,99,0.34)" />
      <Dot style={styles.dotThree} />
      <Dot style={styles.dotFour} color="rgba(16,42,99,0.30)" />
      <Dot style={styles.dotFive} />

      <View style={styles.cardShapeOne} />
      <View style={styles.cardShapeTwo} />
      <View style={styles.cardShapeThree} />

      <View style={styles.waveOne} />
      <View style={styles.waveTwo} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    backgroundColor: COLORS.background || '#FF7B08'
  },

  orangeBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background || '#FF7B08'
  },

  blob: {
    position: 'absolute',
    borderRadius: 999
  },

  navyBlobTop: {
    width: 310,
    height: 310,
    top: -155,
    right: -95,
    transform: [{ rotate: '-16deg' }]
  },

  navyBlobBottom: {
    width: 360,
    height: 360,
    bottom: -205,
    left: -145,
    transform: [{ rotate: '18deg' }]
  },

  whiteGlowOne: {
    width: 210,
    height: 210,
    top: 130,
    left: -95
  },

  whiteGlowTwo: {
    width: 170,
    height: 170,
    bottom: 160,
    right: -80
  },

  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 999
  },

  ringOne: {
    width: 120,
    height: 120,
    top: 86,
    right: 22
  },

  ringTwo: {
    width: 86,
    height: 86,
    top: 205,
    left: 26
  },

  ringThree: {
    width: 150,
    height: 150,
    bottom: 90,
    right: -45
  },

  thread: {
    position: 'absolute',
    width: 170,
    height: 86,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 999
  },

  threadOne: {
    top: 165,
    right: 38,
    transform: [{ rotate: '-22deg' }]
  },

  threadTwo: {
    bottom: 176,
    left: 18,
    transform: [{ rotate: '150deg' }]
  },

  threadThree: {
    top: 360,
    right: -28,
    transform: [{ rotate: '24deg' }]
  },

  dot: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 999
  },

  dotOne: {
    top: 154,
    right: 78
  },

  dotTwo: {
    top: 245,
    left: 66,
    width: 11,
    height: 11
  },

  dotThree: {
    top: 390,
    right: 35,
    width: 7,
    height: 7
  },

  dotFour: {
    bottom: 190,
    left: 58,
    width: 8,
    height: 8
  },

  dotFive: {
    bottom: 116,
    right: 48,
    width: 10,
    height: 10
  },

  cardShapeOne: {
    position: 'absolute',
    width: 74,
    height: 92,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: 118,
    left: 24,
    transform: [{ rotate: '-12deg' }]
  },

  cardShapeTwo: {
    position: 'absolute',
    width: 62,
    height: 78,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(16,42,99,0.24)',
    backgroundColor: 'rgba(16,42,99,0.10)',
    bottom: 245,
    right: 28,
    transform: [{ rotate: '14deg' }]
  },

  cardShapeThree: {
    position: 'absolute',
    width: 52,
    height: 64,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: 72,
    left: 28,
    transform: [{ rotate: '9deg' }]
  },

  waveOne: {
    position: 'absolute',
    width: 260,
    height: 70,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.10)',
    top: 282,
    left: -110,
    transform: [{ rotate: '-18deg' }]
  },

  waveTwo: {
    position: 'absolute',
    width: 300,
    height: 84,
    borderRadius: 999,
    backgroundColor: 'rgba(16,42,99,0.13)',
    bottom: 318,
    right: -140,
    transform: [{ rotate: '20deg' }]
  }
});