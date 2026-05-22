import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { COLORS } from '../theme/colors';

export default function AppInput({ style, ...props }) {
  return (
    <TextInput
      placeholderTextColor={COLORS.muted}
      textAlign="right"
      style={[styles.input, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    color: COLORS.text,
    backgroundColor: 'rgba(255,255,255,0.045)',
    fontSize: 16,
    writingDirection: 'rtl'
  }
});
