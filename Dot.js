import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// titik merah (berdenyut pelan) atau badge angka kalau n diisi
export default function Dot({ n = 0, size = 11, style }) {
  const { c, anim } = useTheme();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!anim || n) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1.25, duration: 700, useNativeDriver: true }),
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, n]);

  if (n) {
    return (
      <View style={[{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: c.dot, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{n > 99 ? '99+' : n}</Text>
      </View>
    );
  }
  return (
    <Animated.View
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.dot, borderWidth: 2, borderColor: c.bg, transform: [{ scale: v }] }, style]}
    />
  );
}
