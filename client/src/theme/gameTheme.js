import { COLORS } from './colors';

export const GAME_THEME = {
  radius: {
    sm: 12,
    md: 18,
    lg: 24,
    xl: 30
  },

  border: {
    dark: '#0B1020',
    light: 'rgba(255,255,255,0.16)'
  },

  card: {
    backgroundColor: COLORS.panel,
    borderColor: COLORS.panelBorder,
    borderWidth: 1.6,
    borderRadius: 24
  },

  softButton: {
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#111827',
    overflow: 'hidden'
  },

  shadow: {
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5
  }
};