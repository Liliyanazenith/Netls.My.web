import React from 'react';
import { Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Card from './Card';
import Chip from './Chip';
import T from './T';
import Tap from './Tap';

// kumpulan baris buat halaman pengaturan

export function Section({ title, children, style }) {
  const { c } = useTheme();
  const kids = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ marginTop: 18 }, style]}>
      {title ? <T s={13} w="700" c={c.sub} style={{ marginBottom: 8, marginLeft: 4 }}>{title}</T> : null}
      <Card pad={0}>{kids.map((k, i) => React.cloneElement(k, { last: i === kids.length - 1 }))}</Card>
    </View>
  );
}

function Line({ icon, last, onPress, children }) {
  const { c, bw } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, gap: 12, borderBottomWidth: last ? 0 : bw, borderColor: c.border }}>
      {icon ? <Ionicons name={icon} size={22} color={c.sub} /> : null}
      {children}
    </View>
  );
  return onPress ? <Tap onPress={onPress} scale={0.99}>{body}</Tap> : body;
}

export function Row({ icon, label, sub, right, onPress, danger, last }) {
  const { c } = useTheme();
  return (
    <Line icon={icon} last={last} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <T s={15} w="500" c={danger ? c.danger : c.text}>{label}</T>
        {sub ? <T s={12} c={c.sub} style={{ marginTop: 2 }}>{sub}</T> : null}
      </View>
      {right !== undefined ? right : onPress ? <Ionicons name="chevron-forward" size={18} color={c.sub} /> : null}
    </Line>
  );
}

export function SwitchRow({ icon, label, sub, value, onChange, last }) {
  const { c } = useTheme();
  return (
    <Line icon={icon} last={last}>
      <View style={{ flex: 1 }}>
        <T s={15} w="500">{label}</T>
        {sub ? <T s={12} c={c.sub} style={{ marginTop: 2 }}>{sub}</T> : null}
      </View>
      <Switch value={!!value} onValueChange={onChange} trackColor={{ false: c.surface2, true: c.accent }} thumbColor="#FFFFFF" />
    </Line>
  );
}

export function ChipsRow({ label, options, value, onChange, last }) {
  const { c, bw } = useTheme();
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: last ? 0 : bw, borderColor: c.border }}>
      <T s={15} w="500" style={{ marginBottom: 10 }}>{label}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <Chip key={String(o.k)} label={o.label} on={value === o.k} onPress={() => onChange(o.k)} />
        ))}
      </View>
    </View>
  );
}
