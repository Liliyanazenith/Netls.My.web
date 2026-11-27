import React from 'react';
import { ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Hard } from './Card';
import T from './T';
import Tap from './Tap';

export default function Btn({ label, onPress, kind = 'solid', icon, busy, disabled, wrap, small, full = true }) {
  const { c, r, bw, comic } = useTheme();
  const bg = kind === 'solid' ? c.accent : kind === 'danger' ? c.danger : kind === 'soft' ? c.surface2 : 'transparent';
  const fg = kind === 'solid' ? c.onAccent : kind === 'danger' ? '#FFFFFF' : c.text;
  return (
    <Hard r={r} style={[{ alignSelf: full ? 'stretch' : 'flex-start' }, wrap]}>
      <Tap
        onPress={onPress}
        disabled={disabled || busy}
        label={label}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          height: small ? 40 : 50, paddingHorizontal: 20, borderRadius: r, backgroundColor: bg,
          borderWidth: comic || kind === 'ghost' ? Math.max(bw, 1) : 0, borderColor: c.border,
        }}
      >
        {busy ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
            <T s={15} w="700" c={fg}>{label}</T>
          </>
        )}
      </Tap>
    </Hard>
  );
}
