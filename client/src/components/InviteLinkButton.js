import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shareInviteLink } from '../utils/inviteLink';

export default function InviteLinkButton({ lobbyCode }) {
  const [status, setStatus] = useState('');

  const handlePress = async () => {
    try {
      const result = await shareInviteLink(lobbyCode);

      if (result.type === 'shared') {
        setStatus('تم فتح المشاركة');
      } else if (result.type === 'copied') {
        setStatus('تم نسخ رابط الدعوة');
      } else if (result.type === 'manual') {
        setStatus(result.link);
      } else if (result.type === 'invalid') {
        setStatus('كود الغرفة غير صالح');
      } else {
        setStatus('');
      }

      if (result.type !== 'manual') {
        setTimeout(() => setStatus(''), 2500);
      }
    } catch (_) {
      setStatus('تعذر مشاركة الرابط');
      setTimeout(() => setStatus(''), 2500);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed
        ]}
      >
        <MaterialCommunityIcons
          name={Platform.OS === 'web' ? 'share-variant' : 'share-outline'}
          size={21}
          color="#F8E8B7"
        />
        <Text style={styles.buttonText}>مشاركة رابط الدعوة</Text>
      </Pressable>

      {!!status && (
        <Text selectable={Platform.OS === 'web'} style={styles.status}>
          {status}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%'
  },
  button: {
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1.1,
    borderColor: 'rgba(212,175,55,0.30)',
    backgroundColor: 'rgba(212,175,55,0.09)',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 14
  },
  pressed: {
    transform: [{ scale: 0.985 }]
  },
  buttonText: {
    color: '#F8E8B7',
    fontSize: 15,
    fontWeight: '900',
    writingDirection: 'rtl'
  },
  status: {
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    writingDirection: 'rtl',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6
  }
});