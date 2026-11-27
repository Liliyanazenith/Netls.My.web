import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import T from './T';
import Tap from './Tap';

// gaya header ngikut mode perangkat: iphone = judul di tengah, android/desktop = kiri
export default function Header({ title, sub, onBack, right, titleNode }) {
  const { c, ui, bw } = useTheme();
  const insets = useSafeAreaInsets();
  const iphone = ui === 'iphone';
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg, borderBottomWidth: bw, borderColor: c.border }}>
      <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
        {onBack ? (
          <Tap onPress={onBack} label="kembali" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={iphone ? 'chevron-back' : 'arrow-back'} size={24} color={c.text} />
          </Tap>
        ) : (
          <View style={{ width: 10 }} />
        )}
        <View style={{ flex: 1, alignItems: iphone ? 'center' : 'flex-start', paddingHorizontal: 4 }}>
          {titleNode || (
            <>
              <T s={iphone ? 17 : 21} w="700" numberOfLines={1}>{title}</T>
              {sub ? <T s={12} c={c.sub} numberOfLines={1}>{sub}</T> : null}
            </>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', minWidth: iphone ? 44 : 0 }}>{right}</View>
      </View>
    </View>
  );
}
