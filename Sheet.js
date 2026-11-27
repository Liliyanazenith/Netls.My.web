import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, KeyboardAvoidingView, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import T from './T';

// bottom sheet "numpang" di layar (bukan Modal), jadi keyboard & layout tetep aman
// taruh di paling bawah JSX layar biar nutupin semuanya
export default function Sheet({ open, onClose, title, children }) {
  const { c, r, anim, comic } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(!!open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      Animated.timing(v, { toValue: 1, duration: anim ? 240 : 0, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (mounted) {
      Animated.timing(v, { toValue: 0, duration: anim ? 180 : 0, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setMounted(false));
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => sub.remove();
  }, [open, onClose]);

  if (!mounted) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)', opacity: v }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="tutup" />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View
          style={{
            transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [height * 0.5, 0] }) }],
            backgroundColor: c.surface, borderTopLeftRadius: r + 8, borderTopRightRadius: r + 8,
            borderWidth: comic ? 2.5 : 0, borderColor: c.border, paddingTop: 10, paddingHorizontal: 18,
            paddingBottom: 16 + insets.bottom, maxHeight: height * 0.85,
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginBottom: 10 }} />
          {title ? <T s={18} w="700" style={{ marginBottom: 12 }}>{title}</T> : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}
