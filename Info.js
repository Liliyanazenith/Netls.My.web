import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { APP_VERSION, DEV_EMAIL } from '../config';
import { dateLong, mailDev, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { ForceDark, useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Card from '../components/Card';
import FadeIn from '../components/FadeIn';
import T from '../components/T';
import Tap from '../components/Tap';

const BANNER = require('../../assets/info-banner.jpg');

// titik penting di gambar banner (satuan: piksel gambar, lebar 1080).
// ganti gambar? sesuaiin angka ini: titleTop = atas tulisan NETLS, panelTop = atas panel hitam, panelL/panelR = tepi kiri/kanan panel
const IMG = { w: 1080, h: 2520, titleTop: 208, panelTop: 1000, panelL: 65, panelR: 1015 };

const KIND = {
  info: { icon: 'information-circle', label: 'kind_info' },
  update: { icon: 'rocket', label: 'kind_update' },
  promo: { icon: 'gift', label: 'kind_promo' },
};

// isi panel hitam: versi app, kabar dari dev, kontak dev
function Body({ active }) {
  const nav = useNavigation();
  const { isDev } = useAuth();
  const { t, s } = useSettings();
  const { c } = useTheme();
  const live = useLive();
  const [items, setItems] = useState(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('app_info').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(50);
    setItems(data || []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [live.tick]);

  // titik merah ilang pas tab Info dibuka
  useEffect(() => { if (active) live.markInfoSeen(); }, [active, live.markInfoSeen]);

  const openUpdate = () => {
    if (live.cfg.download_url) Linking.openURL(live.cfg.download_url).catch(() => {});
    else toast(t('no_update_link'));
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 4, paddingBottom: 32, gap: 14 }}>
      <FadeIn>
        <Card color={live.outdated ? c.accent : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: live.outdated ? 'rgba(255,255,255,0.2)' : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={live.outdated ? 'cloud-download' : 'checkmark-circle'} size={26} color={live.outdated ? c.onAccent : c.ok} />
            </View>
            <View style={{ flex: 1 }}>
              <T s={16} w="700" c={live.outdated ? c.onAccent : c.text}>{t('version_now', { v: APP_VERSION })}</T>
              <T s={13} c={live.outdated ? c.onAccent : c.sub}>{live.outdated ? t('version_new', { v: live.cfg.latest_version }) : t('version_ok')}</T>
            </View>
          </View>
          {live.outdated ? <Btn label={t('update_btn')} icon="download-outline" onPress={openUpdate} wrap={{ marginTop: 12 }} /> : null}
        </Card>
      </FadeIn>

      {live.cfg.about ? <T s={14} c={c.sub} style={{ lineHeight: 20, paddingHorizontal: 2 }}>{live.cfg.about}</T> : null}

      <T s={13} w="700" c={c.sub} style={{ marginTop: 4, marginLeft: 2 }}>{t('news_title')}</T>
      {items === null ? <ActivityIndicator color={c.accent} /> : null}
      {items && !items.length ? <T c={c.sub} style={{ paddingHorizontal: 2 }}>{t('news_empty')}</T> : null}
      {(items || []).map((x, i) => {
        const k = KIND[x.kind] || KIND.info;
        return (
          <FadeIn key={x.id} delay={Math.min(i, 6) * 50} y={8}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Ionicons name={k.icon} size={18} color={c.link} />
                <T s={12} w="700" c={c.link}>{t(k.label)}</T>
                {x.version ? <T s={12} c={c.sub}>v{x.version}</T> : null}
                {x.pinned ? <Ionicons name="pin" size={13} color={c.sub} /> : null}
                <View style={{ flex: 1 }} />
                <T s={12} c={c.sub}>{dateLong(x.created_at, s.lang)}</T>
              </View>
              <T s={17} w="700">{x.title}</T>
              {x.body ? <T s={14} c={c.sub} style={{ marginTop: 4, lineHeight: 20 }}>{x.body}</T> : null}
            </Card>
          </FadeIn>
        );
      })}

      <T s={13} w="700" c={c.sub} style={{ marginTop: 8, marginLeft: 2 }}>{t('contact_dev')}</T>
      <Tap onPress={() => mailDev('Netls')} onLongPress={() => { Clipboard.setStringAsync(DEV_EMAIL); toast(t('copied')); }} scale={0.99}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="mail-outline" size={24} color={c.link} />
            <View style={{ flex: 1 }}>
              <T s={15} w="600">{DEV_EMAIL}</T>
              <T s={12} c={c.sub}>{t('contact_dev_sub')}</T>
            </View>
          </View>
        </Card>
      </Tap>

      {isDev ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <Btn label={t('dev_panel')} icon="construct-outline" onPress={() => nav.navigate('Dev')} />
          <Btn label={t('write_news')} icon="create-outline" kind="soft" onPress={() => nav.navigate('Dev', { compose: true })} />
        </View>
      ) : null}
    </ScrollView>
  );
}

// tab Info: banner gambar di atas (judul NETLS + tab "Info APK" udah ada di gambar), isi di panel hitam
export default function Info({ active }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const k = w / IMG.w;
  // gambar digeser turun biar tulisan NETLS ga ketutup status bar (bagian atas gambar emang sengaja udah diperpanjang)
  const top = insets.top + 4 - IMG.titleTop * k;

  return (
    <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {active ? <StatusBar style="light" /> : null}
      {k ? (
        <>
          <Image source={BANNER} accessibilityLabel="Netls, info apk" style={{ position: 'absolute', left: 0, top, width: w, height: IMG.h * k }} />
          <View
            style={{
              position: 'absolute', bottom: 0,
              left: (IMG.panelL + 26) * k, right: (IMG.w - IMG.panelR + 26) * k,
              top: top + (IMG.panelTop + 46) * k,
            }}
          >
            <ForceDark>
              <Body active={active} />
            </ForceDark>
          </View>
        </>
      ) : null}
    </View>
  );
}
