import React, { useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { tick } from '../lib/haptic';

// semua tombol lewat sini: mengecil dikit pas dipencet + getar tipis
export default function Tap({ onPress, onLongPress, style, wrap, children, scale = 0.96, disabled, buzz = true, label, hitSlop = 6, ...rest }) {
  const { anim } = useTheme();
  const v = useRef(new Animated.Value(1)).current;
  const to = (n) => {
    if (anim) Animated.spring(v, { toValue: n, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };
  return (
    <Pressable
      {...rest}
      style={wrap}
      hitSlop={hitSlop}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => to(scale)}
      onPressOut={() => to(1)}
      onLongPress={onLongPress}
      onPress={(e) => {
        if (buzz) tick();
        if (onPress) onPress(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale: v }], opacity: disabled ? 0.5 : 1 }]}>{children}</Animated.View>
    </Pressable>
  );
}
