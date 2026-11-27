import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { useSettings } from './SettingsContext';

// palet bawaan: biru laut + kuning jagung
const BASE = {
  dark: {
    bg: '#0B1220', surface: '#121B2E', surface2: '#1A2540', border: '#25324F',
    text: '#EAF0FF', sub: '#8EA0C4', accent: '#2F6BFF', onAccent: '#FFFFFF', link: '#6FA0FF',
    mine: '#2F6BFF', onMine: '#FFFFFF', other: '#1A2540', onOther: '#EAF0FF',
    warm: '#FFC83D', danger: '#FF4D5E', dot: '#FF3B4E', ink: '#000000', ok: '#34D399',
  },
  light: {
    bg: '#F3F6FC', surface: '#FFFFFF', surface2: '#E7EDF8', border: '#D5DDEE',
    text: '#0E1A33', sub: '#5B6B8C', accent: '#2F6BFF', onAccent: '#FFFFFF', link: '#2457E0',
    mine: '#2F6BFF', onMine: '#FFFFFF', other: '#FFFFFF', onOther: '#0E1A33',
    warm: '#E5A100', danger: '#E5384A', dot: '#FF3B4E', ink: '#0E1A33', ok: '#12A06E',
  },
};

// mode komik: garis tebal, warna rata, bayangan keras
const COMIC = {
  light: {
    bg: '#FFF6C9', surface: '#FFFFFF', surface2: '#FFE79A', border: '#111111',
    text: '#111111', sub: '#4A4A55', accent: '#3A86FF', onAccent: '#FFFFFF', link: '#1D4ED8',
    mine: '#FFD60A', onMine: '#111111', other: '#FFFFFF', onOther: '#111111',
    warm: '#FF006E', danger: '#E5384A', dot: '#FF2D55', ink: '#111111', ok: '#12A06E',
  },
  dark: {
    bg: '#14161F', surface: '#222639', surface2: '#2E3350', border: '#F2F2F2',
    text: '#F6F6F6', sub: '#B6B9CC', accent: '#FFD60A', onAccent: '#111111', link: '#FFD60A',
    mine: '#FFD60A', onMine: '#111111', other: '#2E3350', onOther: '#F6F6F6',
    warm: '#FF5FA2', danger: '#FF6B7A', dot: '#FF2D55', ink: '#000000', ok: '#34D399',
  },
};

const Ctx = createContext(null);

function palette(isDark, comic, highContrast) {
  let c = (comic ? COMIC : BASE)[isDark ? 'dark' : 'light'];
  if (highContrast) {
    c = {
      ...c,
      text: isDark ? '#FFFFFF' : '#000000',
      sub: isDark ? '#D6DDF0' : '#27304A',
      border: isDark ? '#9FB0D4' : '#0E1A33',
    };
  }
  return c;
}

export function ThemeProvider({ children }) {
  const { s } = useSettings();
  const sys = useColorScheme();

  const value = useMemo(() => {
    const isDark = s.scheme === 'system' ? sys !== 'light' : s.scheme === 'dark';
    const comic = s.skin === 'comic';
    return {
      c: palette(isDark, comic, s.highContrast),
      isDark,
      comic,
      ui: s.uiMode,
      rail: s.uiMode === 'desktop',
      r: comic ? 10 : s.uiMode === 'iphone' ? 22 : s.uiMode === 'desktop' ? 10 : 18,
      bw: comic ? 2.5 : s.highContrast ? 1.5 : StyleSheet.hairlineWidth,
      off: comic ? 3 : 0,
      fs: (n) => Math.round(n * s.fontScale),
      bold: s.boldText,
      anim: !s.reduceMotion,
    };
  }, [s.scheme, s.skin, s.uiMode, s.fontScale, s.boldText, s.highContrast, s.reduceMotion, sys]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// paksa palet gelap buat bagian tertentu (misal panel hitam di tab Info), apa pun tema yang dipilih
export function ForceDark({ children }) {
  const base = useContext(Ctx);
  const { s } = useSettings();
  const value = useMemo(
    () => ({ ...base, isDark: true, c: palette(true, s.skin === 'comic', s.highContrast) }),
    [base, s.skin, s.highContrast]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
