import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function StatusPill({ label, tone = 'blue' }) {
  const isRed = tone === 'red';

  return (
    <View style={[styles.pill, isRed ? styles.redPill : styles.bluePill]}>
      <View style={styles.shine} />
      <Text numberOfLines={1} style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 38,
    maxWidth: 180,
    borderRadius: 16,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5
  },

  redPill: {
    borderColor: '#FF9B91',
    backgroundColor: '#8E1E31'
  },

  bluePill: {
    borderColor: '#8ED0FF',
    backgroundColor: '#16468A'
  },

  shine: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 4,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)'
  },

  text: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2
  }
});
