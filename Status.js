import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { ago } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import FadeIn from '../components/FadeIn';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';

export default function StatusTab() {
  const nav = useNavigation();
  const { uid, profile } = useAuth();
  const { t, s } = useSettings();
  const { c, bw } = useTheme();
  const [groups, setGroups] = useState(null);
  const [mine, setMine] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!uid) return;
    setBusy(true);
    try {
      const { data: st } = await supabase.from('statuses').select('*').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: true });
      const list = st || [];
      const { data: seen } = await supabase.from('status_views').select('status_id').eq('viewer_id', uid);
      const seenSet = new Set((seen || []).map((x) => x.status_id));
      const ids = [...new Set(list.map((x) => x.user_id).filter((id) => id !== uid))];
      let people = {};
      if (ids.length) {
        const { data: pp } = await supabase.from('public_profiles').select('id,display_name,avatar_thumb').in('id', ids);
        people = Object.fromEntries((pp || []).map((p) => [p.id, p]));
      }
      const by = {};
      list.forEach((x) => { (by[x.user_id] = by[x.user_id] || []).push(x); });
      const others = Object.keys(by)
        .filter((id) => id !== uid)
        .map((id) => {
          const items = by[id];
          const firstNew = items.findIndex((x) => !seenSet.has(x.id));
          return { user: people[id] || { id, display_name: '?' }, items, unseen: firstNew >= 0, start: Math.max(firstNew, 0), last: items[items.length - 1].created_at };
        })
        .sort((a, b) => Number(b.unseen) - Number(a.unseen) || new Date(b.last) - new Date(a.last));
      setMine(by[uid] || []);
      setGroups(others);
    } catch {}
    setBusy(false);
  }, [uid]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addNew = () => nav.navigate('Composer', { mode: 'status' });
  const openMine = () => {
    if (!mine.length) return addNew();
    const me = { id: uid, display_name: profile ? profile.display_name : '', avatar_thumb: profile ? profile.avatar_thumb : null };
    nav.navigate('StatusViewer', { groups: [{ user: me, items: mine, own: true }], gi: 0, ii: 0 });
  };
  const openGroup = (i) => nav.navigate('StatusViewer', { groups: groups, gi: i, ii: groups[i].start });

  const myRow = (
    <View>
      <Tap onPress={openMine} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 }}>
        <View>
          <Avatar uri={profile ? profile.avatar_thumb : null} name={profile ? profile.display_name : '?'} size={56} ring={mine.length ? c.accent : undefined} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.accent, borderWidth: 2, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={16} color={c.onAccent} />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <T s={16} w="700">{t('my_status')}</T>
          <T s={13} c={c.sub}>{mine.length ? ago(mine[mine.length - 1].created_at, t, s.lang) : t('tap_to_add')}</T>
        </View>
        {mine.length ? (
          <Tap onPress={addNew} label={t('add_status')} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="add" size={24} color={c.text} />
          </Tap>
        ) : null}
      </Tap>
      <View style={{ height: bw, backgroundColor: c.border, marginHorizontal: 16, marginVertical: 6 }} />
      <T s={13} w="700" c={c.sub} style={{ marginHorizontal: 16, marginVertical: 8 }}>{t('status_recent')}</T>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={t('status_title')}
        right={
          <Tap onPress={addNew} label={t('add_status')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="camera-outline" size={25} color={c.text} />
          </Tap>
        }
      />
      {groups === null ? (
        <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(g) => g.user.id}
          refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={c.accent} />}
          ListHeaderComponent={myRow}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 36 }}>
              <T s={15} w="600" style={{ textAlign: 'center' }}>{t('status_empty_title')}</T>
              <T s={13} c={c.sub} style={{ textAlign: 'center', marginTop: 6 }}>{t('status_empty_sub')}</T>
            </View>
          }
          renderItem={({ item, index }) => (
            <FadeIn delay={Math.min(index, 8) * 40} y={8}>
              <Tap onPress={() => openGroup(index)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 }}>
                <Avatar uri={item.user.avatar_thumb} name={item.user.display_name} size={56} ring={item.unseen ? c.accent : c.border} />
                <View style={{ flex: 1 }}>
                  <T s={16} w={item.unseen ? '700' : '500'}>{item.user.display_name}</T>
                  <T s={13} c={c.sub}>{ago(item.last, t, s.lang)}</T>
                </View>
              </Tap>
            </FadeIn>
          )}
        />
      )}
    </View>
  );
}
