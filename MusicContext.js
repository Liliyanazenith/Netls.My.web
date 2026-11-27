import React, { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { useSettings } from './SettingsContext';

export const TRACKS = {
  santai: require('../../assets/music/santai.wav'),
  malam: require('../../assets/music/malam.wav'),
  semangat: require('../../assets/music/semangat.wav'),
};

// musik latar: jalan terus selama app kebuka, berhenti pas app ke background
export function MusicProvider({ children }) {
  const { s } = useSettings();

  const src = useMemo(
    () => (s.bgmTrack === 'custom' && s.bgmCustomUri ? { uri: s.bgmCustomUri } : TRACKS[s.bgmTrack] || TRACKS.santai),
    [s.bgmTrack, s.bgmCustomUri]
  );
  const player = useAudioPlayer(src);

  useEffect(() => {
    try { player.loop = true; player.volume = s.bgmVolume; } catch {}
  }, [player, s.bgmVolume]);

  useEffect(() => {
    try { if (s.bgm) player.play(); else player.pause(); } catch {}
  }, [player, s.bgm]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      try {
        if (st !== 'active') player.pause();
        else if (s.bgm) player.play();
      } catch {}
    });
    return () => sub.remove();
  }, [player, s.bgm]);

  return children;
}
