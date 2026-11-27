import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import T from './T';
import Tap from './Tap';

export default function Chip({ label, on, onPress, icon }) {
  const { c, comic } = useTheme();
  return (
    <Tap
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38, borderRadius: 19,
        backgroundColor: on ? c.accent : c.surface2, borderWidth: comic ? 2 : 0, borderColor: c.border,
      }}
    >
      {icon ? <Ionicons name={icon} size={16} color={on ? c.onAccent : c.text} /> : null}
      <T s={14} w={on ? '700' : '500'} c={on ? c.onAccent : c.text}>{label}</T>
    </Tap>
  );
}
