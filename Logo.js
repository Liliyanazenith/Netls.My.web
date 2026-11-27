import React, { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// logo Netls: gelembung biru + gelembung kuning kecil
export default function Logo({ size = 76 }) {
  const { c, anim } = useTheme();
  const v = useRef(new Animated.Value(anim ? 0 : 1)).current;
  useEffect(() => {
    if (anim) Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 14 }).start();
  }, []);
  return (
    <Animated.View
      style={{
        width: size * 1.3, height: size * 1.15, marginBottom: 18,
        transform: [{ scale: v }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) }],
      }}
    >
      <View style={{ width: size, height: size, borderRadius: size * 0.3, borderBottomLeftRadius: size * 0.08, backgroundColor: '#2F6BFF', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: size * 0.56, fontWeight: '900' }}>N</Text>
      </View>
      <View
        style={{
          position: 'absolute', right: 0, bottom: 0, width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21,
          borderBottomRightRadius: size * 0.06, backgroundColor: '#FFC83D', borderWidth: 3, borderColor: c.bg,
        }}
      />
    </Animated.View>
  );
}
