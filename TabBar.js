import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import Dot from './Dot';
import T from './T';
import Tap from './Tap';

export const TABS = [
  { k: 'Home', icon: 'chatbubbles', label: 'tab_home' },
  { k: 'Status', icon: 'aperture', label: 'tab_status' },
  { k: 'Info', icon: 'information-circle', label: 'tab_info' },
  { k: 'Profile', icon: 'person-circle', label: 'tab_profile' },
];

function Item({ x, on, onPress, badge, rail, ui }) {
  const { c, anim } = useTheme();
  const { t } = useSettings();
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;

  useEffect(() => {
    if (anim) Animated.spring(v, { toValue: on ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: 10 }).start();
    else v.setValue(on ? 1 : 0);
  }, [on]);

  const pill = ui === 'android' || rail;
  const color = on ? (pill ? c.onAccent : c.link) : c.sub;
  const icon = on ? x.icon : x.icon + '-outline';
  return (
    <Tap
      onPress={onPress}
      label={t(x.label)}
      scale={0.92}
      wrap={rail ? { width: '100%' } : { flex: 1 }}
      style={{ alignItems: 'center', paddingVertical: rail ? 12 : 4 }}
    >
      <View style={{ width: 62, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        {pill ? (
          <Animated.View
            style={{
              position: 'absolute', width: 62, height: 32, borderRadius: 16, backgroundColor: c.accent, opacity: v,
              transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
            }}
          />
        ) : null}
        <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
          <Ionicons name={icon} size={24} color={color} />
        </Animated.View>
        {badge ? (
          <View style={{ position: 'absolute', top: 0, right: 6 }}>
            <Dot n={typeof badge === 'number' ? badge : 0} />
          </View>
        ) : null}
      </View>
      <T s={11} w={on ? '700' : '500'} c={on ? c.text : c.sub} style={{ marginTop: 2 }}>{t(x.label)}</T>
    </Tap>
  );
}

// bawah (android/iphone) atau samping kiri (mode desktop)
export default function TabBar({ tab, onChange, badges }) {
  const { c, ui, bw, rail } = useTheme();
  const insets = useSafeAreaInsets();
  const style = rail
    ? { width: 92, paddingTop: insets.top + 10, backgroundColor: c.surface, borderRightWidth: bw, borderColor: c.border, alignItems: 'center' }
    : { flexDirection: 'row', backgroundColor: c.surface, borderTopWidth: bw, borderColor: c.border, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6) };
  return (
    <View style={style}>
      {TABS.map((x) => (
        <Item key={x.k} x={x} on={tab === x.k} badge={badges[x.k]} rail={rail} ui={ui} onPress={() => onChange(x.k)} />
      ))}
    </View>
  );
}
