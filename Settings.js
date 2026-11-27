import React, { useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_VERSION, DEV_EMAIL } from '../config';
import { clearDownloads, downloadsSize, pickAudio } from '../lib/media';
import { pushLocal } from '../lib/notify';
import { REGIONS } from '../lib/regions';
import { ask, bytes, mailDev, rid, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Card from '../components/Card';
import Header from '../components/Header';
import Logo from '../components/Logo';
import { ChipsRow, Row, Section, SwitchRow } from '../components/Rows';
import Sheet from '../components/Sheet';
import T from '../components/T';
import Tap from '../components/Tap';

const PAGES = [
  { k: 'privasi', icon: 'lock-closed-outline', label: 's_privacy' },
  { k: 'tampilan', icon: 'color-palette-outline', label: 's_display' },
  { k: 'notif', icon: 'notifications-outline', label: 's_notif' },
  { k: 'musik', icon: 'musical-notes-outline', label: 's_music' },
  { k: 'aksesibilitas', icon: 'accessibility-outline', label: 's_a11y' },
  { k: 'bahasa', icon: 'globe-outline', label: 's_lang' },
  { k: 'data', icon: 'server-outline', label: 's_data' },
  { k: 'tentang', icon: 'information-circle-outline', label: 's_about' },
];

// ---------- halaman utama pengaturan ----------
export function SettingsHome({ navigation }) {
  const { profile, uid, isDev, signOut, addAccount, switchTo, listAccounts } = useAuth();
  const { t } = useSettings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [accs, setAccs] = useState(null);

  const openAccs = async () => setAccs(await listAccounts());

  async function pick(a) {
    if (a.id === uid) return setAccs(null);
    setAccs(null);
    const err = await switchTo(a);
    if (err) toast(t('switch_fail'));
  }

  const logout = () =>
    ask({ title: t('logout_q'), msg: t('logout_sub'), ok: t('logout'), cancel: t('cancel'), onOk: signOut });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('settings')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        {profile ? (
          <Tap onPress={() => navigation.navigate('EditProfile')} scale={0.99}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Avatar uri={profile.avatar_thumb} name={profile.display_name} size={60} />
                <View style={{ flex: 1 }}>
                  <T s={18} w="700" numberOfLines={1}>{profile.display_name}</T>
                  <T s={14} c={c.sub}>@{profile.username}</T>
                </View>
                <Ionicons name="chevron-forward" size={20} color={c.sub} />
              </View>
            </Card>
          </Tap>
        ) : null}

        <Section>
          {PAGES.map((p) => (
            <Row key={p.k} icon={p.icon} label={t(p.label)} onPress={() => navigation.navigate('SettingsPage', { page: p.k })} />
          ))}
        </Section>

        <Section title={t('s_account')}>
          {isDev ? <Row icon="construct-outline" label={t('dev_panel')} onPress={() => navigation.navigate('Dev')} /> : null}
          <Row icon="swap-horizontal-outline" label={t('switch_acc')} onPress={openAccs} />
          <Row icon="log-out-outline" label={t('logout')} danger onPress={logout} right={null} />
        </Section>
      </ScrollView>

      <Sheet open={accs !== null} onClose={() => setAccs(null)} title={t('switch_acc')}>
        <FlatList
          data={accs || []}
          keyExtractor={(a) => a.id}
          style={{ maxHeight: 300 }}
          renderItem={({ item }) => (
            <Tap onPress={() => pick(item)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <Avatar uri={item.avatar} name={item.name || '?'} size={46} />
              <View style={{ flex: 1 }}>
                <T s={15} w="700" numberOfLines={1}>{item.name}</T>
                <T s={12} c={c.sub} numberOfLines={1}>{item.email}</T>
              </View>
              {item.id === uid ? <Ionicons name="checkmark-circle" size={22} color={c.ok} /> : null}
            </Tap>
          )}
        />
        <Row icon="person-add-outline" label={t('add_acc')} onPress={() => { setAccs(null); addAccount(); }} last />
      </Sheet>
    </View>
  );
}

// ---------- isi tiap halaman ----------
function PagePrivasi() {
  const { profile, updateProfile } = useAuth();
  const { t } = useSettings();
  const { c } = useTheme();
  if (!profile) return null;
  const save = async (patch) => {
    const { error } = await updateProfile(patch);
    if (error) toast(t('err_generic'));
  };
  const vis = profile.is_anonymous ? 'anon' : profile.is_private ? 'private' : 'public';
  const hint = { public: t('acc_public_hint'), private: t('acc_private_hint'), anon: t('acc_anon_hint') }[vis];
  return (
    <>
      <Section title={t('p_visibility')}>
        <ChipsRow
          label={t('p_account_type')}
          value={vis}
          onChange={(k) => save({ is_private: k === 'private', is_anonymous: k === 'anon' })}
          options={[{ k: 'public', label: t('acc_public') }, { k: 'private', label: t('acc_private') }, { k: 'anon', label: t('acc_anon') }]}
        />
      </Section>
      <T s={13} c={c.sub} style={{ marginTop: 8, marginHorizontal: 4, lineHeight: 19 }}>{hint}</T>
      <Section title={t('p_chat')}>
        <ChipsRow
          label={t('p_chat_who')}
          value={profile.chat_scope}
          onChange={(k) => save({ chat_scope: k })}
          options={[{ k: 'all', label: t('chat_all') }, { k: 'friends', label: t('chat_friends') }]}
        />
      </Section>
      <Section title={t('p_public_info')}>
        <SwitchRow icon="gift-outline" label={t('show_birth')} value={profile.show_birth} onChange={(v) => save({ show_birth: v })} />
        <SwitchRow icon="location-outline" label={t('show_region')} value={profile.show_region} onChange={(v) => save({ show_region: v })} />
        <SwitchRow icon="information-circle-outline" label={t('show_bio')} value={profile.show_bio} onChange={(v) => save({ show_bio: v })} />
        <SwitchRow icon="radio-outline" label={t('hide_online')} sub={t('hide_online_sub')} value={profile.hide_online} onChange={(v) => save({ hide_online: v })} />
      </Section>
      <T s={12} c={c.sub} style={{ marginTop: 8, marginHorizontal: 4, lineHeight: 18 }}>{t('p_public_note')}</T>
    </>
  );
}

function PageTampilan() {
  const { s, set, t } = useSettings();
  const { c } = useTheme();
  return (
    <>
      <Section title={t('d_look')}>
        <ChipsRow
          label={t('d_theme')}
          value={s.scheme}
          onChange={(k) => set({ scheme: k })}
          options={[{ k: 'dark', label: t('dark') }, { k: 'light', label: t('light') }, { k: 'system', label: t('system') }]}
        />
        <ChipsRow
          label={t('d_skin')}
          value={s.skin}
          onChange={(k) => set({ skin: k })}
          options={[{ k: 'default', label: t('skin_default') }, { k: 'comic', label: t('skin_comic') }]}
        />
      </Section>
      <Section title={t('d_device')}>
        <ChipsRow
          label={t('d_device_mode')}
          value={s.uiMode}
          onChange={(k) => set({ uiMode: k })}
          options={[{ k: 'android', label: 'Android' }, { k: 'iphone', label: 'iPhone' }, { k: 'desktop', label: 'Desktop' }]}
        />
      </Section>
      <T s={12} c={c.sub} style={{ marginTop: 8, marginHorizontal: 4, lineHeight: 18 }}>{t('d_device_hint')}</T>
      <Section title={t('d_onehand')}>
        <SwitchRow icon="hand-left-outline" label={t('d_onehand')} sub={t('d_onehand_sub')} value={s.oneHand} onChange={(v) => set({ oneHand: v })} />
        <ChipsRow
          label={t('d_onehand_side')}
          value={s.oneHandSide}
          onChange={(k) => set({ oneHandSide: k })}
          options={[{ k: 'left', label: t('left') }, { k: 'right', label: t('right') }]}
        />
      </Section>
    </>
  );
}

function PageNotif() {
  const { s, set, t } = useSettings();
  const test = (k) => pushLocal({ title: 'Netls', body: t('notif_test'), sound: k, vibrate: s.notifVibrate });
  return (
    <>
      <Section>
        <SwitchRow icon="notifications-outline" label={t('n_on')} value={s.notifOn} onChange={(v) => set({ notifOn: v })} />
        <SwitchRow icon="phone-portrait-outline" label={t('n_vibrate')} value={s.notifVibrate} onChange={(v) => set({ notifVibrate: v })} />
        <SwitchRow icon="eye-outline" label={t('n_preview')} sub={t('n_preview_sub')} value={s.notifPreview} onChange={(v) => set({ notifPreview: v })} />
      </Section>
      <Section title={t('n_sound')}>
        <ChipsRow
          label={t('n_sound_pick')}
          value={s.notifSound}
          onChange={(k) => { set({ notifSound: k }); if (k !== 'silent') test(k); }}
          options={[
            { k: 'ding', label: 'Ding' }, { k: 'pop', label: 'Pop' }, { k: 'kring', label: 'Kring' },
            { k: 'default', label: t('n_default') }, { k: 'silent', label: t('n_silent') },
          ]}
        />
      </Section>
      <Section title={t('n_proxy_title')}>
        <SwitchRow icon="moon-outline" label={t('n_proxy')} sub={t('n_proxy_sub')} value={s.proxy} onChange={(v) => set({ proxy: v })} />
      </Section>
    </>
  );
}

function PageMusik() {
  const { s, set, t } = useSettings();
  const { c } = useTheme();

  async function pickSong() {
    const a = await pickAudio();
    if (!a) return;
    try {
      // dicopy ke penyimpanan app biar ga ilang pas cache dibersihin
      const dest = new File(Paths.document, `bgm_${rid()}.${a.ext}`);
      await new File(a.uri).copy(dest);
      if (s.bgmCustomUri) { try { new File(s.bgmCustomUri).delete(); } catch {} }
      set({ bgmCustomUri: dest.uri, bgmCustomName: a.name, bgmTrack: 'custom', bgm: true });
      toast(t('m_custom_ok'));
    } catch {
      toast(t('err_generic'));
    }
  }

  const choose = (k) => {
    if (k === 'custom' && !s.bgmCustomUri) return pickSong();
    set({ bgmTrack: k });
  };
  const vol = Math.round(s.bgmVolume * 10);
  const opts = [{ k: 'santai', label: t('m_santai') }, { k: 'malam', label: t('m_malam') }, { k: 'semangat', label: t('m_semangat') }];
  if (s.bgmCustomUri) opts.push({ k: 'custom', label: t('m_custom') });

  return (
    <>
      <Section>
        <SwitchRow icon="musical-notes-outline" label={t('m_on')} sub={t('m_on_sub')} value={s.bgm} onChange={(v) => set({ bgm: v })} />
        <ChipsRow label={t('m_track')} value={s.bgmTrack} onChange={choose} options={opts} />
        <Row icon="folder-open-outline" label={t('m_pick')} sub={s.bgmCustomName || t('m_pick_sub')} onPress={pickSong} />
      </Section>
      <Section title={t('m_volume')}>
        <View style={{ padding: 16, flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 70 }}>
          {Array.from({ length: 10 }, (_, i) => (
            <Tap key={i} onPress={() => set({ bgmVolume: (i + 1) / 10 })} wrap={{ flex: 1 }} style={{ height: 12 + i * 3.2, borderRadius: 4, backgroundColor: i < vol ? c.accent : c.surface2 }} />
          ))}
        </View>
      </Section>
    </>
  );
}

function PageAkses() {
  const { s, set, t } = useSettings();
  return (
    <>
      <Section title={t('a_text')}>
        <ChipsRow
          label={t('a_text_size')}
          value={s.fontScale}
          onChange={(k) => set({ fontScale: k })}
          options={[{ k: 0.85, label: t('a_small') }, { k: 1, label: t('a_normal') }, { k: 1.2, label: t('a_large') }, { k: 1.4, label: t('a_huge') }]}
        />
        <SwitchRow icon="text" label={t('a_bold')} value={s.boldText} onChange={(v) => set({ boldText: v })} />
        <SwitchRow icon="contrast-outline" label={t('a_contrast')} sub={t('a_contrast_sub')} value={s.highContrast} onChange={(v) => set({ highContrast: v })} />
      </Section>
      <Card wrap={{ marginTop: 14 }}>
        <T s={16}>{t('a_preview')}</T>
      </Card>
      <Section title={t('a_motion')}>
        <SwitchRow icon="film-outline" label={t('a_reduce')} sub={t('a_reduce_sub')} value={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
        <SwitchRow icon="finger-print-outline" label={t('a_haptics')} value={s.haptics} onChange={(v) => set({ haptics: v })} />
      </Section>
    </>
  );
}

function PageBahasa() {
  const { s, set, t } = useSettings();
  const { c } = useTheme();
  const { updateProfile } = useAuth();
  const pickLang = (k) => { set({ lang: k }); updateProfile({ language: k }); };
  const pickRegion = (code) => { set({ region: code }); updateProfile({ region: code }); };
  return (
    <>
      <Section title={t('l_lang')}>
        <ChipsRow label={t('l_lang_pick')} value={s.lang} onChange={pickLang} options={[{ k: 'id', label: 'Indonesia' }, { k: 'en', label: 'English' }]} />
      </Section>
      <Section title={t('l_region')}>
        {REGIONS.map((x) => (
          <Row
            key={x.code}
            label={`${x.flag}  ${x.name}`}
            onPress={() => pickRegion(x.code)}
            right={s.region === x.code ? <Ionicons name="checkmark" size={20} color={c.link} /> : null}
          />
        ))}
      </Section>
    </>
  );
}

function PageData() {
  const { s, set, t, reset } = useSettings();
  const [size, setSize] = useState(downloadsSize());
  const setDl = (k) => (v) => set({ autoDl: { ...s.autoDl, [k]: v } });

  const clearCache = () =>
    ask({
      title: t('dt_cache_q'), msg: t('dt_cache_sub'), ok: t('dt_clear'), cancel: t('cancel'), danger: false,
      onOk: () => { clearDownloads(); setSize(downloadsSize()); toast(t('dt_cleared')); },
    });

  const clearData = () =>
    ask({
      title: t('dt_data_q'), msg: t('dt_data_sub'), ok: t('dt_clear'), cancel: t('cancel'),
      onOk: async () => {
        clearDownloads();
        const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('netls.'));
        await AsyncStorage.multiRemove(keys);
        await reset();
        setSize(0);
        toast(t('dt_cleared'));
      },
    });

  return (
    <>
      <Section title={t('dt_auto')}>
        <SwitchRow icon="image-outline" label={t('dt_photo')} value={s.autoDl.photo} onChange={setDl('photo')} />
        <SwitchRow icon="videocam-outline" label={t('dt_video')} sub={t('dt_video_sub')} value={s.autoDl.video} onChange={setDl('video')} />
        <SwitchRow icon="musical-note-outline" label={t('dt_audio')} value={s.autoDl.audio} onChange={setDl('audio')} />
        <SwitchRow icon="happy-outline" label={t('dt_sticker')} value={s.autoDl.sticker} onChange={setDl('sticker')} />
      </Section>
      <Section title={t('dt_storage')}>
        <Row icon="folder-outline" label={t('dt_size')} right={<T s={14}>{bytes(size)}</T>} />
        <Row icon="trash-outline" label={t('dt_cache')} sub={t('dt_cache_hint')} onPress={clearCache} right={null} />
        <Row icon="nuclear-outline" label={t('dt_data')} sub={t('dt_data_hint')} danger onPress={clearData} right={null} />
      </Section>
    </>
  );
}

function PageTentang() {
  const { t } = useSettings();
  const { c } = useTheme();
  const live = useLive();
  return (
    <>
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Logo size={72} />
        <T s={26} w="800">Netls</T>
        <T s={14} c={c.sub}>{t('version_now', { v: APP_VERSION })}</T>
        <T s={14} c={c.sub} style={{ textAlign: 'center', marginTop: 12, lineHeight: 21 }}>{live.cfg.about || t('about_default')}</T>
      </View>
      <Section>
        <Row icon="mail-outline" label={t('contact_dev')} sub={DEV_EMAIL} onPress={() => mailDev('Netls')} />
        <Row icon="refresh-outline" label={t('check_update')} onPress={async () => { await live.refresh(); toast(t('checked')); }} right={null} />
      </Section>
    </>
  );
}

const BODY = {
  privasi: PagePrivasi, tampilan: PageTampilan, notif: PageNotif, musik: PageMusik,
  aksesibilitas: PageAkses, bahasa: PageBahasa, data: PageData, tentang: PageTentang,
};

export default function SettingsPage({ route, navigation }) {
  const { page } = route.params;
  const { t } = useSettings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const Body = BODY[page];
  const meta = PAGES.find((p) => p.k === page);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t(meta.label)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Body />
      </ScrollView>
    </View>
  );
}
