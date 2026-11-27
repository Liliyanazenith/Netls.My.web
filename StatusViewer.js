import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Image, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { ago, ask, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import Avatar from '../components/Avatar';
import Sheet from '../components/Sheet';
import T from '../components/T';
import Tap from '../components/Tap';
import VideoBox from '../components/VideoBox';

// penampil status layar penuh: tap kanan = lanjut, tap kiri = balik, tahan = jeda
export default function StatusViewer({ route, navigation }) {
  const { groups, gi: gi0 = 0, ii: ii0 = 0 } = route.params;
  const { uid } = useAuth();
  const { t, s } = useSettings();
  const insets = useSafeAreaInsets();
  const [gi, setGi] = useState(gi0);
  const [ii, setIi] = useState(ii0);
  const [viewers, setViewers] = useState(null);
  const [sheet, setSheet] = useState(false);
  const prog = useRef(new Animated.Value(0)).current;
  const anim = useRef(null);
  const cur = useRef(0);
  const paused = useRef(false);

  const g = groups[gi];
  const it = g.items[ii];
  const dur = it.kind === 'video' ? Math.min(it.duration_ms || 15000, 30000) : 6000;

  const next = () => {
    if (ii < g.items.length - 1) setIi(ii + 1);
    else if (gi < groups.length - 1) { setGi(gi + 1); setIi(0); }
    else navigation.goBack();
  };
  const prev = () => {
    if (ii > 0) setIi(ii - 1);
    else if (gi > 0) { setGi(gi - 1); setIi(groups[gi - 1].items.length - 1); }
    else navigation.goBack();
  };

  useEffect(() => {
    const id = prog.addListener(({ value }) => { cur.current = value; });
    return () => prog.removeListener(id);
  }, []);

  useEffect(() => {
    prog.setValue(0);
    paused.current = false;
    const a = Animated.timing(prog, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: false });
    anim.current = a;
    a.start(({ finished }) => { if (finished) next(); });

    if (!g.own) {
      supabase.from('status_views').upsert({ status_id: it.id, viewer_id: uid }, { onConflict: 'status_id,viewer_id', ignoreDuplicates: true }).then(() => {});
    } else {
      supabase.from('status_views').select('viewer_id', { count: 'exact', head: true }).eq('status_id', it.id).then(({ count }) => setViewers({ count: count || 0, list: null }));
    }
    return () => a.stop();
  }, [gi, ii]);

  const pause = () => {
    if (anim.current) anim.current.stop();
    paused.current = true;
  };
  const resume = () => {
    if (!paused.current) return;
    paused.current = false;
    const a = Animated.timing(prog, { toValue: 1, duration: Math.max(dur * (1 - cur.current), 50), easing: Easing.linear, useNativeDriver: false });
    anim.current = a;
    a.start(({ finished }) => { if (finished) next(); });
  };

  async function showViewers() {
    pause();
    setSheet(true);
    const { data } = await supabase.from('status_views').select('viewer_id').eq('status_id', it.id);
    const ids = (data || []).map((x) => x.viewer_id);
    let list = [];
    if (ids.length) {
      const { data: pp } = await supabase.from('public_profiles').select('id,display_name,avatar_thumb').in('id', ids);
      list = pp || [];
    }
    setViewers({ count: ids.length, list });
  }
  function closeSheet() { setSheet(false); resume(); }

  function del() {
    pause();
    ask({
      title: t('delete_status_q'), msg: '', ok: t('delete'), cancel: t('cancel'), onCancel: resume,
      onOk: async () => {
        const { error } = await supabase.from('statuses').delete().eq('id', it.id);
        if (error) { toast(t('err_generic')); return resume(); }
        navigation.goBack();
      },
    });
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* isi status */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {it.kind === 'text' ? (
          <View style={{ flex: 1, alignSelf: 'stretch', backgroundColor: it.bg || '#2F6BFF', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
            <T s={30} w="800" c="#fff" style={{ textAlign: 'center' }}>{it.body}</T>
          </View>
        ) : it.kind === 'video' ? (
          <VideoBox key={it.id} uri={it.media_url} muted={false} loop={false} fit="contain" style={{ width: '100%', height: '100%' }} />
        ) : (
          <Image source={{ uri: it.media_url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        )}
        {it.caption ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + (g.own ? 64 : 24), paddingHorizontal: 20, paddingVertical: 10, backgroundColor: 'rgba(0,0,0,0.45)' }}>
            <T s={16} c="#fff" style={{ textAlign: 'center' }}>{it.caption}</T>
          </View>
        ) : null}
      </View>

      {/* area sentuh */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 70, bottom: g.own ? insets.bottom + 70 : 0, flexDirection: 'row' }}>
        <Pressable style={{ flex: 3 }} onPress={prev} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
        <Pressable style={{ flex: 7 }} onPress={next} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
      </View>

      {/* bar progres + header */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: insets.top + 8, paddingHorizontal: 10, backgroundColor: 'rgba(0,0,0,0.25)' }} pointerEvents="box-none">
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {g.items.map((x, i) => (
            <View key={x.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' }}>
              {i < ii ? <View style={{ flex: 1, backgroundColor: '#fff' }} /> : null}
              {i === ii ? <Animated.View style={{ height: 3, backgroundColor: '#fff', width: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /> : null}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
          <Avatar uri={g.user.avatar_thumb} name={g.user.display_name} size={38} />
          <View style={{ flex: 1 }}>
            <T s={15} w="700" c="#fff">{g.own ? t('my_status') : g.user.display_name}</T>
            <T s={12} c="rgba(255,255,255,0.75)">{ago(it.created_at, t, s.lang)}</T>
          </View>
          {g.own ? (
            <Tap onPress={del} label={t('delete')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="trash-outline" size={22} color="#fff" />
            </Tap>
          ) : null}
          <Tap onPress={() => navigation.goBack()} label={t('close')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={26} color="#fff" />
          </Tap>
        </View>
      </View>

      {g.own ? (
        <Tap onPress={showViewers} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom + 12, paddingTop: 12, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="eye-outline" size={20} color="#fff" />
            <T s={15} w="600" c="#fff">{t('views_n', { n: viewers ? viewers.count : 0 })}</T>
          </View>
        </Tap>
      ) : null}

      <Sheet open={sheet} onClose={closeSheet} title={t('viewers')}>
        {viewers && viewers.list && viewers.list.length === 0 ? <T c="#8EA0C4">{t('no_viewers')}</T> : null}
        <FlatList
          data={(viewers && viewers.list) || []}
          keyExtractor={(x) => x.id}
          style={{ maxHeight: 320 }}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <Avatar uri={item.avatar_thumb} name={item.display_name} size={40} />
              <T s={15} w="600">{item.display_name}</T>
            </View>
          )}
        />
      </Sheet>
    </View>
  );
}
