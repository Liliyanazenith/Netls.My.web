import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// bayangan keras buat mode komik (di Android shadow offset ga bisa berwarna, jadi dibikin manual)
export function Hard({ r, style, children }) {
  const { c, off } = useTheme();
  if (!off) return <View style={style}>{children}</View>;
  return (
    <View style={[{ paddingRight: off, paddingBottom: off }, style]}>
      <View style={{ position: 'absolute', left: off, top: off, right: 0, bottom: 0, borderRadius: r, backgroundColor: c.ink }} />
      {children}
    </View>
  );
}

export default function Card({ children, style, wrap, pad = 14, color }) {
  const { c, r, bw } = useTheme();
  return (
    <Hard r={r} style={wrap}>
      <View style={[{ backgroundColor: color || c.surface, borderRadius: r, borderWidth: bw, borderColor: c.border, padding: pad, overflow: 'hidden' }, style]}>
        {children}
      </View>
    </Hard>
  );
}
