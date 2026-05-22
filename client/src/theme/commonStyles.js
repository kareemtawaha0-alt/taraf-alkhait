import { StyleSheet } from 'react-native';
import { COLORS } from './colors';

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 16,
    backgroundColor: COLORS.background
  },
  title: {
    color: COLORS.primary,
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1.2,
    writingDirection: 'rtl'
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    writingDirection: 'rtl'
  },
  mono: {
    fontFamily: 'monospace',
    letterSpacing: 1
  }
});
