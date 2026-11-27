import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// Text bawaan app: ikut ukuran huruf, teks tebal, dan mode komik dari pengaturan
export default function T({ s = 15, w = '400', c, style, children, ...rest }) {
  const { c: col, fs, bold, comic } = useTheme();
  let weight = String(w);
  if (bold && Number(weight) < 600) weight = '600';
  if (comic && Number(weight) >= 600) weight = '900';
  return (
    <Text {...rest} style={[{ fontSize: fs(s), color: c || col.text, fontWeight: weight }, style]}>
      {children}
    </Text>
  );
}
