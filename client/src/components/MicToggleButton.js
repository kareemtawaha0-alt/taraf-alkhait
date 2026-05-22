import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  leaveVoiceSession,
  subscribeVoiceSession,
  toggleVoiceMic
} from '../services/voiceSession';

const ORANGE_LIGHT = '#FF8A1F';
const NAVY = '#102A63';
const NAVY_DARK = '#081735';
const WHITE = '#FFFFFF';
const BABY_BLUE = '#A7D8FF';

function getPalette(isConnected, micOn, isPreparing) {
  if (isPreparing) {
    return {
      icon: 'timer-sand',
      label: 'دخول...',
      accent: ORANGE_LIGHT,
      background: 'rgba(255,138,31,0.12)',
      border: 'rgba(255,138,31,0.34)'
    };
  }

  if (isConnected && micOn) {
    return {
      icon: 'microphone',
      label: 'مفتوح',
      accent: '#22C55E',
      background: 'rgba(34,197,94,0.13)',
      border: 'rgba(34,197,94,0.34)'
    };
  }

  if (isConnected && !micOn) {
    return {
      icon: 'microphone-off',
      label: 'مكتوم',
      accent: '#D93A3A',
      background: 'rgba(217,58,58,0.14)',
      border: 'rgba(217,58,58,0.36)'
    };
  }

  return {
    icon: 'microphone-plus',
    label: 'الصوت',
    accent: BABY_BLUE,
    background: 'rgba(167,216,255,0.13)',
    border: 'rgba(167,216,255,0.34)'
  };
}

export default function MicToggleButton({ lobbyCode, nickname }) {
  const [voiceState, setVoiceState] = useState({
    status: 'idle',
    micOn: false,
    participantsCount: 0,
    message: 'غير متصل',
    prepared: false
  });

  useEffect(() => {
    return subscribeVoiceSession(setVoiceState);
  }, []);

  const isConnected = voiceState.status === 'connected';
  const isPreparing =
    voiceState.status === 'preparing' ||
    voiceState.status === 'connecting';

  const palette = getPalette(isConnected, voiceState.micOn, isPreparing);

  const handlePress = async () => {
    if (isPreparing) return;

    await toggleVoiceMic({
      lobbyCode,
      nickname: nickname || 'Player'
    });
  };

  const handleLeaveVoice = async () => {
    await leaveVoiceSession();
  };

  const title = isPreparing
    ? 'دخول...'
    : isConnected
      ? voiceState.micOn
        ? 'مفتوح'
        : 'مكتوم'
      : voiceState.prepared
        ? 'جاهز'
        : 'الصوت';

  const subtitle = isConnected
    ? `${voiceState.participantsCount || 1} متصل`
    : isPreparing
      ? 'يحضر الروم'
      : 'دخول الصوت';

  return (
    <View style={styles.panel}>
      <View pointerEvents="none" style={styles.panelGlow} />

      <View style={styles.headerRow}>
        <View style={styles.titleIcon}>
          <MaterialCommunityIcons
            name="account-voice"
            size={19}
            color={ORANGE_LIGHT}
          />
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.title}>روم الصوت</Text>
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
      </View>

      <Pressable
        disabled={isPreparing}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.voiceButton,
          {
            borderColor: palette.border,
            backgroundColor: palette.background
          },
          pressed && !isPreparing && styles.pressed,
          isPreparing && styles.disabled
        ]}
      >
        <View style={[styles.micIconCircle, { backgroundColor: palette.accent }]}>
          <MaterialCommunityIcons
            name={palette.icon}
            size={24}
            color={palette.accent === BABY_BLUE ? NAVY : WHITE}
          />
        </View>

        <Text numberOfLines={1} style={styles.voiceTitle}>
          {title}
        </Text>

        <Text numberOfLines={1} style={styles.voiceSub}>
          {voiceState.message || (isConnected ? 'متصل' : 'غير متصل')}
        </Text>
      </Pressable>

      <View style={styles.statusRow}>
        <View style={[styles.statusBox, isConnected ? styles.statusOn : styles.statusOff]}>
          <View style={[styles.statusDot, { backgroundColor: isConnected ? '#22C55E' : 'rgba(255,255,255,0.32)' }]} />

          <Text numberOfLines={1} style={styles.statusText}>
            {isConnected ? `${voiceState.participantsCount || 1} داخل الروم` : 'اضغط للدخول'}
          </Text>
        </View>

        {isConnected && (
          <Pressable
            onPress={handleLeaveVoice}
            style={({ pressed }) => [
              styles.leaveButton,
              pressed && styles.pressed
            ]}
          >
            <MaterialCommunityIcons name="phone-hangup" size={18} color={WHITE} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 190,
    borderRadius: 26,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: NAVY,
    padding: 12,
    gap: 9,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: NAVY_DARK,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5
  },

  panelGlow: {
    position: 'absolute',
    width: 145,
    height: 145,
    borderRadius: 999,
    backgroundColor: 'rgba(167,216,255,0.11)',
    top: -78,
    left: -70
  },

  headerRow: {
    minHeight: 38,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 9
  },

  titleIcon: {
    width: 40,
    height: 40,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,138,31,0.34)',
    backgroundColor: 'rgba(255,138,31,0.10)',
    alignItems: 'center',
    justifyContent: 'center'
  },

  titleBlock: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 0
  },

  title: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl'
  },

  subtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 1
  },

  voiceButton: {
    minHeight: 88,
    borderRadius: 22,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 3
  },

  micIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2
  },

  voiceTitle: {
    color: WHITE,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  voiceSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  statusRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8
  },

  statusBox: {
    flex: 1,
    minHeight: 38,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8
  },

  statusOn: {
    borderColor: 'rgba(34,197,94,0.28)',
    backgroundColor: 'rgba(34,197,94,0.10)'
  },

  statusOff: {
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.07)'
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999
  },

  statusText: {
    color: WHITE,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl'
  },

  leaveButton: {
    width: 40,
    height: 40,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(217,58,58,0.36)',
    backgroundColor: '#D93A3A',
    alignItems: 'center',
    justifyContent: 'center'
  },

  pressed: {
    transform: [{ scale: 0.985 }]
  },

  disabled: {
    opacity: 0.72
  }
});
