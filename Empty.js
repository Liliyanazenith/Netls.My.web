import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Btn from './Btn';
import FadeIn from './FadeIn';
import T from './T';

export default function Empty({ icon = 'chatbubbles-outline', title, sub, action, onAction }) {
  const { c } = useTheme();
  return (
    <FadeIn style={{ alignItems: 'center', paddingHorizontal: 32, paddingVertical: 48 }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Ionicons name={icon} size={38} color={c.sub} />
      </View>
      <T s={18} w="700" style={{ textAlign: 'center' }}>{title}</T>
      {sub ? <T s={14} c={c.sub} style={{ textAlign: 'center', marginTop: 6, lineHeight: 20 }}>{sub}</T> : null}
      {action ? <Btn label={action} onPress={onAction} full={false} wrap={{ marginTop: 18 }} /> : null}
    </FadeIn>
  );
}
