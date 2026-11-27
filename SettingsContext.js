import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeT } from '../lib/i18n';
import { setHaptics } from '../lib/haptic';

const KEY = 'netls.settings';

export const DEFAULTS = {
  scheme: 'dark',        // dark | light | system
  skin: 'default',       // default | comic
  uiMode: 'android',     // android | iphone | desktop
  lang: 'id',
  region: 'ID',
  oneHand: false,
  oneHandSide: 'right',
  fontScale: 1,
  boldText: false,
  highContrast: false,
  reduceMotion: false,
  haptics: true,
  bgm: false,
  bgmTrack: 'santai',    // santai | malam | semangat | custom
  bgmVolume: 0.4,
  bgmCustomUri: null,
  bgmCustomName: null,
  notifOn: true,
  notifSound: 'ding',    // ding | pop | kring | default | silent
  notifVibrate: true,
  notifPreview: true,
  proxy: false,          // mode proxy = jangan ganggu
  autoDl: { photo: true, video: false, audio: true, sticker: true },
};

const Ctx = createContext(null);

export function SettingsProvider({ children }) {
  const [s, setS] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  const ref = useRef(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        const next = { ...DEFAULTS, ...saved, autoDl: { ...DEFAULTS.autoDl, ...(saved.autoDl || {}) } };
        ref.current = next;
        setS(next);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const set = useCallback((patch) => {
    const next = { ...ref.current, ...patch };
    ref.current = next;
    setS(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const reset = useCallback(async () => {
    ref.current = DEFAULTS;
    setS(DEFAULTS);
    await AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  const t = useMemo(() => makeT(s.lang), [s.lang]);

  useEffect(() => { setHaptics(s.haptics); }, [s.haptics]);

  const value = useMemo(() => ({ s, set, t, reset, ready }), [s, set, t, reset, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
