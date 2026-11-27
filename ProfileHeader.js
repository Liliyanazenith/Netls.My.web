import React from 'react';
import { Animated, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { dateLong } from '../lib/tools';
import { regionOf } from '../lib/regions';
import Avatar from './Avatar';
import T from './T';
import VideoBox from './VideoBox';

export const BANNER_H = 170;
const TINT = ['#2F6BFF', '#0EA5E9', '#12A06E', '#F59E0B', '#EC4899', '#14B8A6'];
const num = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

function Info({ icon, children }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Ionicons name={icon} size={16} color={c.sub} />
      <T s={14} c={c.sub} style={{ flexShrink: 1 }}>{children}</T>
    </View>
  );
}

function Pill({ icon, label, color }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 24, borderRadius: 12, backgroundColor: c.surface2 }}>
      <Ionicons name={icon} size={13} color={color || c.sub} />
      <T s={12} w="600" c={color || c.sub}>{label}</T>
    </View>
  );
}

// header profil dipake bareng sama profil sendiri & profil orang lain
// y = Animated.Value dari scroll (buat efek parallax banner)
export default function ProfileHeader({ p, y, isDev, children }) {
  const { c } = useTheme();
  const { t, s } = useSettings();
  const scale = y.interpolate({ inputRange: [-140, 0], outputRange: [1.7, 1], extrapolateRight: 'clamp' });
  const shift = y.interpolate({ inputRange: [0, BANNER_H], outputRange: [0, BANNER_H * 0.35], extrapolateLeft: 'clamp' });
  const reg = p.region ? regionOf(p.region) : null;
  const tint = TINT[num(p.display_name || 'x') % TINT.length];

  return (
    <View>
      <View style={{ height: BANNER_H, overflow: 'hidden', backgroundColor: tint }}>
        <Animated.View style={{ width: '100%', height: BANNER_H, transform: [{ translateY: shift }, { scale }] }}>
          {p.banner_url && p.banner_type === 'video' ? (
            <VideoBox uri={p.banner_url} style={{ width: '100%', height: BANNER_H }} />
          ) : p.banner_url ? (
            <Image source={{ uri: p.banner_url }} style={{ width: '100%', height: BANNER_H }} />
          ) : null}
        </Animated.View>
      </View>

      <View style={{ paddingHorizontal: 18 }}>
        <View style={{ marginTop: -48, width: 104, height: 104, borderRadius: 52, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
          {p.avatar_url && p.avatar_type === 'video' ? (
            <View style={{ width: 96, height: 96, borderRadius: 48, overflow: 'hidden' }}>
              <VideoBox uri={p.avatar_url} style={{ width: 96, height: 96 }} />
            </View>
          ) : (
            <Avatar uri={p.avatar_url} name={p.display_name} size={96} />
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          <T s={24} w="800">{p.display_name}</T>
          {isDev ? <Pill icon="shield-checkmark" label={t('badge_dev')} color={c.link} /> : null}
          {p.is_private ? <Pill icon="lock-closed" label={t('badge_private')} /> : null}
          {p.is_anonymous ? <Pill icon="eye-off" label={t('badge_anon')} /> : null}
        </View>
        <T s={15} c={c.sub}>@{p.username}</T>

        <View style={{ gap: 7, marginTop: 12 }}>
          {p.bio ? <T s={15} style={{ lineHeight: 21 }}>{p.bio}</T> : null}
          {reg ? <Info icon="location-outline">{reg.flag}  {reg.name}</Info> : null}
          {p.birth_date ? <Info icon="gift-outline">{dateLong(p.birth_date, s.lang)}</Info> : null}
          {p.created_at ? <Info icon="calendar-outline">{t('joined', { when: dateLong(p.created_at, s.lang) })}</Info> : null}
        </View>
        {children}
      </View>
    </View>
  );
}
