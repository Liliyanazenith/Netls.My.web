import React, { useEffect } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LiveProvider } from './src/context/LiveContext';
import { MusicProvider } from './src/context/MusicContext';
import { SettingsProvider, useSettings } from './src/context/SettingsContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import Root from './src/navigation/Root';
import T from './src/components/T';

SplashScreen.preventAutoHideAsync().catch(() => {});

// pembungkus: nutup splash kalau udah siap + mode satu tangan
function Shell() {
  const { s, set, t, ready } = useSettings();
  const { c, isDark } = useTheme();
  const { loading } = useAuth();
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (ready && !loading) SplashScreen.hideAsync().catch(() => {});
  }, [ready, loading]);

  if (!ready) return null;

  // mode satu tangan: seluruh app dikecilin & ditempel ke pojok bawah (kiri/kanan) biar gampang dijangkau jempol.
  // struktur pohonnya sengaja selalu sama, jadi pas mode ini dinyalain/dimatiin layar yang lagi kebuka ga ke-reset
  const k = 0.8;
  const dx = ((width * (1 - k)) / 2) * (s.oneHandSide === 'left' ? -1 : 1);
  const dy = (height * (1 - k)) / 2;
  const one = s.oneHand;
  return (
    <View style={{ flex: 1, backgroundColor: one ? c.surface2 : c.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {one ? (
        <Pressable
          onPress={() => set({ oneHand: false })}
          style={{ position: 'absolute', top: height * 0.07, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: c.surface }}
        >
          <T s={13} c={c.sub}>{t('onehand_off')}</T>
        </Pressable>
      ) : null}
      <View
        style={
          one
            ? { position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden', borderRadius: 18, transform: [{ translateX: dx }, { translateY: dy }, { scale: k }] }
            : { flex: 1 }
        }
      >
        <Root />
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ThemeProvider>
          <AuthProvider>
            <LiveProvider>
              <MusicProvider>
                <Shell />
              </MusicProvider>
            </LiveProvider>
          </AuthProvider>
        </ThemeProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
