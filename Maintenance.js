import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import T from '../components/T';

// kalau dev nyalain mode perawatan, user biasa liat layar ini
export default function Maintenance() {
  const { c } = useTheme();
  const { t } = useSettings();
  const { cfg, refresh } = useLive();
  const { signOut } = useAuth();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
        <Ionicons name="construct" size={44} color={c.warm} />
      </View>
      <T s={24} w="800" style={{ textAlign: 'center' }}>{t('maint_title')}</T>
      <T s={15} c={c.sub} style={{ textAlign: 'center', marginTop: 8, marginBottom: 26, lineHeight: 22 }}>{cfg.maintenance_msg || t('maint_sub')}</T>
      <Btn label={t('retry')} icon="refresh" onPress={refresh} wrap={{ alignSelf: 'stretch' }} />
      <Btn label={t('logout')} kind="ghost" onPress={signOut} wrap={{ alignSelf: 'stretch', marginTop: 10 }} />
    </View>
  );
}
