import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  setSoundEnabled,
  subscribeSoundEnabled
} from '../services/gameSounds';

const ORANGE = '#F26A00';
const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const WHITE = '#FFFFFF';

export default function SoundToggleButton() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    return subscribeSoundEnabled(setEnabled);
  }, []);

  const toggle = async () => {
    await setSoundEnabled(!enabled);
  };

  return (
    <Pressable
      onPress={toggle}
      style={({ pressed }) => [
        styles.button,
        !enabled && styles.buttonOff,
        pressed && styles.pressed
      ]}
    >
      <View pointerEvents="none" style={styles.softGlow} />

      <MaterialCommunityIcons
        name={enabled ? 'volume-high' : 'volume-off'}
        size={26}
        color={enabled ? ORANGE : NAVY}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 54,
    height: 54,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.34)',
    backgroundColor: 'rgba(255,245,229,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#9A3B00',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },

  buttonOff: {
    backgroundColor: 'rgba(255,255,255,0.38)',
    borderColor: 'rgba(255,255,255,0.26)'
  },

  softGlow: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.20)',
    top: -38,
    right: -30
  },

  pressed: {
    transform: [{ scale: 0.94 }]
  }
});
