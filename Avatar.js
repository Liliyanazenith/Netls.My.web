import React from 'react';
import { Image, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const PAL = ['#2F6BFF', '#E5384A', '#12A06E', '#F59E0B', '#0EA5E9', '#EC4899', '#14B8A6', '#F97316'];
const num = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

// ring = warna cincin (buat status), online = titik hijau
export default function Avatar({ uri, name = '?', size = 44, ring, online, style }) {
  const { c, comic } = useTheme();
  const pad = ring ? 4 : 0;
  const inner = size - pad * 2;
  const first = Array.from(name)[0] || '?';
  return (
    <View style={[{ width: size, height: size }, style]}>
      {ring ? (
        <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, borderWidth: 2.5, borderColor: ring }} />
      ) : null}
      <View
        style={{
          position: 'absolute', left: pad, top: pad, width: inner, height: inner, borderRadius: inner / 2,
          overflow: 'hidden', backgroundColor: PAL[num(name) % PAL.length], alignItems: 'center', justifyContent: 'center',
          borderWidth: comic ? 2 : 0, borderColor: c.border,
        }}
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: inner, height: inner }} />
        ) : (
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: inner * 0.42 }}>{first.toUpperCase()}</Text>
        )}
      </View>
      {online ? (
        <View
          style={{
            position: 'absolute', right: 0, bottom: 0, width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14,
            backgroundColor: c.ok, borderWidth: 2, borderColor: c.bg,
          }}
        />
      ) : null}
    </View>
  );
}
