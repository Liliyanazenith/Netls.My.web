import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function FadeIn({ delay = 0, y = 12, style, children }) {
  const { anim } = useTheme();
  const v = useRef(new Animated.Value(anim ? 0 : 1)).current;
  useEffect(() => {
    if (!anim) return;
    Animated.timing(v, { toValue: 1, duration: 280, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
