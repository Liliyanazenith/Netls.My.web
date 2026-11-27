import React from 'react';
import { FlatList, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { BULAN } from '../lib/tools';
import Sheet from './Sheet';
import T from './T';
import Tap from './Tap';

const seq = (a, b) => {
  const out = [];
  const step = a <= b ? 1 : -1;
  for (let i = a; i !== b + step; i += step) out.push(i);
  return out;
};

// tiga kolom: hari / bulan / tahun. isi value = { d, m, y }
export function DatePick({ value, onPress, err }) {
  const { c, r, bw } = useTheme();
  const { t, s } = useSettings();
  const box = (k, label, shown, flex) => (
    <Tap
      key={k}
      onPress={() => onPress(k)}
      wrap={{ flex }}
      style={{ height: 50, borderRadius: r, borderWidth: bw, borderColor: err ? c.danger : c.border, backgroundColor: c.surface, justifyContent: 'center', paddingHorizontal: 12 }}
    >
      <T s={15} c={shown ? c.text : c.sub} numberOfLines={1}>{shown || label}</T>
    </Tap>
  );
  const mName = value.m ? BULAN[s.lang === 'en' ? 'en' : 'id'][value.m - 1] : '';
  return (
    <View style={{ marginBottom: 12 }}>
      <T s={13} w="600" c={c.sub} style={{ marginBottom: 6 }}>{t('dob')}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {box('d', t('day'), value.d ? String(value.d) : '', 0.8)}
        {box('m', t('month'), mName, 1.5)}
        {box('y', t('year'), value.y ? String(value.y) : '', 1)}
      </View>
      {err ? <T s={12} c={c.danger} style={{ marginTop: 4 }}>{err}</T> : null}
    </View>
  );
}

// taruh di root layar, bukan di dalam ScrollView
export function DateSheet({ field, value, onClose, onPick }) {
  const { c } = useTheme();
  const { t, s } = useSettings();
  const now = new Date().getFullYear();
  const items = field === 'd' ? seq(1, 31) : field === 'm' ? seq(1, 12) : seq(now, now - 100);
  const label = (n) => (field === 'm' ? BULAN[s.lang === 'en' ? 'en' : 'id'][n - 1] : String(n));
  const title = field === 'd' ? t('day') : field === 'm' ? t('month') : t('year');
  return (
    <Sheet open={!!field} onClose={onClose} title={title}>
      <FlatList
        data={items}
        keyExtractor={(n) => String(n)}
        style={{ maxHeight: 360 }}
        renderItem={({ item }) => (
          <Tap onPress={() => onPick(field, item)} scale={0.99} style={{ paddingVertical: 13, paddingHorizontal: 6 }}>
            <T s={16} w={field && value[field] === item ? '700' : '400'} c={field && value[field] === item ? c.link : c.text}>{label(item)}</T>
          </Tap>
        )}
      />
    </Sheet>
  );
}
