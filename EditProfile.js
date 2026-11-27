import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Image, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { pickMedia, uploadFile, videoThumb } from '../lib/media';
import { REGIONS, regionOf } from '../lib/regions';
import { ageOf, dateLong, parseYMD, toast, validYMD, ymd } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import { DatePick, DateSheet } from '../components/DatePick';
import Field from '../components/Field';
import Header from '../components/Header';
import { Row } from '../components/Rows';
import Sheet from '../components/Sheet';
import T from '../components/T';
import Tap from '../components/Tap';
import VideoBox from '../components/VideoBox';

function Item({ icon, label, value, onPress }) {
  const { c } = useTheme();
  return (
    <Tap onPress={onPress} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, gap: 16 }}>
      <Ionicons name={icon} size={22} color={c.sub} />
      <View style={{ flex: 1 }}>
        <T s={12} c={c.sub}>{label}</T>
        <T s={16} w="500" numberOfLines={2}>{value || '-'}</T>
      </View>
      <Ionicons name="create-outline" size={20} color={c.sub} />
    </Tap>
  );
}

// edit profil: tampilannya dibikin mirip WhatsApp (avatar gede di tengah, baris-baris yang bisa diketuk)
export default function EditProfile({ navigation }) {
  const { profile, updateProfile } = useAuth();
  const { t, s, set } = useSettings();
  const { c, bw } = useTheme();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState(null); // name | username | bio | dob | region | avatar | banner
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const [dob, setDob] = useState({ d: null, m: null, y: null });
  const [dpick, setDpick] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!profile) return null;
  const reg = regionOf(profile.region);

  function openField(k) {
    setErr('');
    if (k === 'name') setVal(profile.display_name);
    if (k === 'username') setVal(profile.username);
    if (k === 'bio') setVal(profile.bio || '');
    if (k === 'dob') { const b = parseYMD(profile.birth_date); setDob({ d: b.d, m: b.m, y: b.y }); }
    setSheet(k);
  }

  async function save(patch) {
    setBusy(true);
    const { error } = await updateProfile(patch);
    setBusy(false);
    if (error) return setErr(t('err_generic'));
    setSheet(null);
    toast(t('saved_ok'));
  }

  async function saveText() {
    const v = val.trim();
    setErr('');
    if (sheet === 'name') {
      if (!v) return setErr(t('err_fill'));
      return save({ display_name: v.slice(0, 40) });
    }
    if (sheet === 'bio') return save({ bio: v.slice(0, 160) });
    const u = v.toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(u)) return setErr(t('err_user_fmt'));
    if (u !== profile.username) {
      const free = await supabase.rpc('username_free', { u });
      if (free.data === false) return setErr(t('err_user_taken'));
    }
    return save({ username: u });
  }

  function saveDob() {
    if (!validYMD(dob)) return setErr(t('err_dob'));
    if (ageOf(ymd(dob)) < 13) return setErr(t('err_age'));
    return save({ birth_date: ymd(dob) });
  }

  async function pickRegion(code) {
    set({ region: code });
    await save({ region: code });
  }

  // which = avatar | banner, how = photo | video | camera | remove
  async function changeMedia(which, how) {
    setSheet(null);
    if (how === 'remove') {
      await updateProfile(which === 'avatar' ? { avatar_url: null, avatar_thumb: null, avatar_type: 'image' } : { banner_url: null, banner_type: 'image' });
      return toast(t('saved_ok'));
    }
    const m = await pickMedia({
      image: how !== 'video', video: how !== 'photo', camera: how === 'camera', edit: how === 'photo',
      aspect: which === 'avatar' ? [1, 1] : [16, 9], maxSec: 15,
    });
    if (!m) return;
    if (m.denied) return toast(t('err_cam'));
    setBusy(true);
    try {
      const url = await uploadFile(m, which);
      const patch = {};
      if (which === 'avatar') {
        patch.avatar_url = url;
        patch.avatar_type = m.kind;
        patch.avatar_thumb = m.kind === 'video' ? await videoThumb(m.uri) : url;
      } else {
        patch.banner_url = url;
        patch.banner_type = m.kind;
      }
      const { error } = await updateProfile(patch);
      if (error) throw error;
      toast(t('saved_ok'));
    } catch {
      toast(t('err_generic'));
    }
    setBusy(false);
  }

  const mediaOpts = (which) => (
    <View>
      <Row icon="image-outline" label={t('from_gallery')} onPress={() => changeMedia(which, 'photo')} />
      <Row icon="videocam-outline" label={t('video_gallery')} onPress={() => changeMedia(which, 'video')} />
      <Row icon="camera-outline" label={t('from_camera')} onPress={() => changeMedia(which, 'camera')} />
      <Row icon="trash-outline" label={t('remove')} danger onPress={() => changeMedia(which, 'remove')} last />
    </View>
  );

  const fieldTitle = { name: t('field_name'), username: t('field_username'), bio: t('field_bio') }[sheet];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('edit_title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Tap onPress={() => setSheet('banner')} scale={0.995} buzz={false}>
          <View style={{ height: 140, backgroundColor: c.surface2 }}>
            {profile.banner_url && profile.banner_type === 'video' ? (
              <VideoBox uri={profile.banner_url} style={{ width: '100%', height: 140 }} />
            ) : profile.banner_url ? (
              <Image source={{ uri: profile.banner_url }} style={{ width: '100%', height: 140 }} />
            ) : null}
            <View style={{ position: 'absolute', right: 12, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.55)' }}>
              <Ionicons name="camera" size={16} color="#fff" />
              <T s={13} w="600" c="#fff">{t('change_banner')}</T>
            </View>
          </View>
        </Tap>

        <View style={{ alignItems: 'center', marginTop: -52, marginBottom: 12 }}>
          <Tap onPress={() => setSheet('avatar')} scale={0.97} buzz={false}>
            <View style={{ width: 108, height: 108, borderRadius: 54, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              {profile.avatar_url && profile.avatar_type === 'video' ? (
                <View style={{ width: 100, height: 100, borderRadius: 50, overflow: 'hidden' }}>
                  <VideoBox uri={profile.avatar_url} style={{ width: 100, height: 100 }} />
                </View>
              ) : (
                <Avatar uri={profile.avatar_url} name={profile.display_name} size={100} />
              )}
              <View style={{ position: 'absolute', right: 2, bottom: 4, width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="camera" size={17} color={c.onAccent} />
              </View>
            </View>
          </Tap>
          <T s={13} c={c.sub} style={{ marginTop: 6 }}>{t('change_photo')}</T>
        </View>

        <View style={{ borderTopWidth: bw, borderColor: c.border }}>
          <Item icon="person-outline" label={t('field_name')} value={profile.display_name} onPress={() => openField('name')} />
          <Item icon="at" label={t('field_username')} value={profile.username} onPress={() => openField('username')} />
          <Item icon="information-circle-outline" label={t('field_bio')} value={profile.bio} onPress={() => openField('bio')} />
          <Item icon="gift-outline" label={t('field_birth')} value={dateLong(profile.birth_date, s.lang)} onPress={() => openField('dob')} />
          <Item icon="location-outline" label={t('field_region')} value={`${reg.flag}  ${reg.name}`} onPress={() => openField('region')} />
        </View>
      </ScrollView>

      {busy ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      ) : null}

      <Sheet open={sheet === 'name' || sheet === 'username' || sheet === 'bio'} onClose={() => setSheet(null)} title={fieldTitle}>
        <Field value={val} onChangeText={setVal} multiline={sheet === 'bio'} maxLength={sheet === 'bio' ? 160 : sheet === 'username' ? 20 : 40} autoCapitalize={sheet === 'name' ? 'words' : 'none'} err={err} autoFocus />
        <Btn label={t('save')} onPress={saveText} busy={busy} />
      </Sheet>

      <Sheet open={sheet === 'dob'} onClose={() => setSheet(null)} title={t('field_birth')}>
        <DatePick value={dob} onPress={setDpick} err={err} />
        <Btn label={t('save')} onPress={saveDob} busy={busy} />
      </Sheet>

      <Sheet open={sheet === 'region'} onClose={() => setSheet(null)} title={t('field_region')}>
        <FlatList
          data={REGIONS}
          keyExtractor={(x) => x.code}
          style={{ maxHeight: 380 }}
          renderItem={({ item }) => (
            <Row
              label={`${item.flag}  ${item.name}`}
              onPress={() => pickRegion(item.code)}
              right={profile.region === item.code ? <Ionicons name="checkmark" size={20} color={c.link} /> : null}
              last
            />
          )}
        />
      </Sheet>

      <Sheet open={sheet === 'avatar'} onClose={() => setSheet(null)} title={t('change_photo')}>{mediaOpts('avatar')}</Sheet>
      <Sheet open={sheet === 'banner'} onClose={() => setSheet(null)} title={t('change_banner')}>{mediaOpts('banner')}</Sheet>

      <DateSheet field={dpick} value={dob} onClose={() => setDpick(null)} onPick={(k, v) => { setDob((p) => ({ ...p, [k]: v })); setDpick(null); }} />
    </View>
  );
}
