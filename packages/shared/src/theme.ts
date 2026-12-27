import type { FontScaleMode } from './types';

export const palette = {
  primary: '#1B5E3A',
  primaryDark: '#124229',
  primaryLight: '#E6F2EB',
  primarySoft: '#CFE6D8',
  accent: '#D96B27',
  accentLight: '#FDEEE4',
  gold: '#B8860B',
  goldLight: '#FAF3DC',
  bg: '#F6F7F2',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF2EA',
  text: '#14211A',
  textMuted: '#4A5B52',
  textSubtle: '#687A70',
  border: '#D6DDD4',
  borderStrong: '#B6C3B3',
  success: '#1E7A46',
  successBg: '#E4F5EB',
  warning: '#B55D12',
  warningBg: '#FDF0E2',
  danger: '#B42318',
  dangerBg: '#FCE8E6',
  info: '#175CD3',
  infoBg: '#E8F1FD',
} as const;

export const fontScaleMultiplier: Record<FontScaleMode, number> = {
  normal: 1,
  large: 1.14,
  xlarge: 1.28,
};

export const fontScaleLabels: Record<FontScaleMode, string> = {
  normal: '보통',
  large: '크게',
  xlarge: '아주 크게',
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const touchTarget = {
  minHeight: 52,
  largeHeight: 60,
} as const;
