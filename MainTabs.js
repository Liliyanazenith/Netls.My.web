import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useLive } from '../context/LiveContext';
import { useTheme } from '../context/ThemeContext';
import TabBar, { TABS } from '../components/TabBar';
import Home from '../screens/Home';
import Info from '../screens/Info';
import Profile from '../screens/Profile';
import StatusTab from '../screens/Status';

const SCREENS = { Home, Status: StatusTab, Info, Profile };

// satu panel tab: muncul dengan fade tipis pas dibuka
function Pane({ on, children }) {
  const { anim } = useTheme();
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!on || !anim) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [on]);
  return (
    <Animated.View
      style={{ flex: 1, display: on ? 'flex' : 'none', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}
    >
      {children}
    </Animated.View>
  );
}

// 4 tab (Home, Status, Info, Profile). tab baru dimuat pas pertama dibuka, abis itu tetep hidup di belakang
export default function MainTabs() {
  const { c, rail } = useTheme();
  const live = useLive();
  const [tab, setTab] = useState('Home');
  const [opened, setOpened] = useState({ Home: true });

  const go = useCallback((k) => {
    setOpened((p) => ({ ...p, [k]: true }));
    setTab(k);
  }, []);

  // tombol back di tab lain balik ke Home dulu
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (tab !== 'Home') { go('Home'); return true; }
        return false;
      });
      return () => sub.remove();
    }, [tab, go])
  );

  const badges = { Home: live.unread, Status: false, Info: live.infoNew, Profile: false };
  const bar = <TabBar tab={tab} onChange={go} badges={badges} />;

  return (
    <View style={{ flex: 1, flexDirection: rail ? 'row' : 'column', backgroundColor: c.bg }}>
      {rail ? bar : null}
      <View style={{ flex: 1 }}>
        {TABS.map(({ k }) => {
          const Screen = SCREENS[k];
          return opened[k] ? (
            <Pane key={k} on={tab === k}>
              <Screen active={tab === k} />
            </Pane>
          ) : null;
        })}
      </View>
      {rail ? null : bar}
    </View>
  );
}
