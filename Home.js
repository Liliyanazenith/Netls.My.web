import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { ago, isOnline } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Dot from '../components/Dot';
import Empty from '../components/Empty';
import FadeIn from '../components/FadeIn';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';
import { ChatPane } from './ChatRoom';

export default function Home({ active }) {
  const nav = useNavigation();
  const { uid } = useAuth();
  const { t, s } = useSettings();
  const { c, r, bw, rail } = useTheme();
  const live = useLive();
  const { width } = useWindowDimensions();
  const [rows, setRows] = useState(null);
  const [sel, setSel] = useState(null);
  const wide = rail && width >= 640;

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('my_chats');
    setRows(data || []);
  }, []);
  useEffect(() => { load(); }, [load, live.tick]);
  useEffect(() => { if (active) load(); }, [active]);

  const open = (x) => {
    const other = {
      id: x.other_id, display_name: x.other_name, username: x.other_username, avatar_thumb: x.other_avatar,
      last_seen: x.other_last_seen, is_anonymous: x.is_anonymous,
    };
    if (wide) setSel({ cid: x.conversation_id, other });
    else nav.navigate('ChatRoom', { cid: x.conversation_id, other });
  };

  const preview = (x) => {
    const who = x.last_sender === uid ? t('you_prefix') : '';
    return who + (x.last_kind === 'text' ? x.last_body || '' : t('msg_' + x.last_kind));
  };

  const bell = (
    <View style={{ flexDirection: 'row' }}>
      <Tap onPress={() => nav.navigate('Search')} label={t('search')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="search" size={23} color={c.text} />
      </Tap>
      <Tap onPress={() => nav.navigate('Notifs')} label={t('notif_title')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="notifications-outline" size={24} color={c.text} />
        {live.pending > 0 || live.infoNew ? <Dot style={{ position: 'absolute', top: 9, right: 9 }} /> : null}
      </Tap>
    </View>
  );

  const list = (
    <View style={{ flex: 1 }}>
      <Header title={t('home_title')} right={bell} />
      {rows === null ? (
        <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(x) => x.conversation_id}
          contentContainerStyle={{ paddingBottom: 100, flexGrow: 1 }}
          ListHeaderComponent={
            <Tap
              onPress={() => nav.navigate('Search')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, margin: 14, marginBottom: 6, height: 46, paddingHorizontal: 14, borderRadius: r, backgroundColor: c.surface2 }}
            >
              <Ionicons name="search" size={18} color={c.sub} />
              <T c={c.sub}>{t('search_ph')}</T>
            </Tap>
          }
          ListEmptyComponent={<Empty icon="chatbubbles-outline" title={t('chats_empty_title')} sub={t('chats_empty_sub')} action={t('find_friends')} onAction={() => nav.navigate('Search')} />}
          renderItem={({ item, index }) => (
            <FadeIn delay={Math.min(index, 8) * 40} y={8}>
              <Tap
                onPress={() => open(item)}
                scale={0.99}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 11,
                  backgroundColor: wide && sel && sel.cid === item.conversation_id ? c.surface2 : 'transparent',
                }}
              >
                <Avatar uri={item.other_avatar} name={item.other_name} size={52} online={isOnline(item.other_last_seen)} />
                <View style={{ flex: 1, borderBottomWidth: bw, borderColor: c.border, paddingBottom: 11, marginBottom: -11 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <T s={16} w="700" numberOfLines={1} style={{ flex: 1 }}>{item.other_name}</T>
                    <T s={12} c={item.unread ? c.link : c.sub}>{ago(item.last_at, t, s.lang)}</T>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                    <T s={14} c={item.unread ? c.text : c.sub} w={item.unread ? '600' : '400'} numberOfLines={1} style={{ flex: 1 }}>{preview(item)}</T>
                    {item.unread ? <Dot n={item.unread} /> : null}
                  </View>
                </View>
              </Tap>
            </FadeIn>
          )}
        />
      )}
      <Tap
        onPress={() => nav.navigate('Search')}
        label={t('find_friends')}
        style={{ position: 'absolute', right: 18, bottom: 18, width: 58, height: 58, borderRadius: r > 20 ? 29 : 18, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', elevation: 4 }}
      >
        <Ionicons name="person-add" size={24} color={c.onAccent} />
      </Tap>
    </View>
  );

  if (!wide) return list;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: 340, borderRightWidth: bw, borderColor: c.border }}>{list}</View>
      <View style={{ flex: 1 }}>
        {sel ? <ChatPane key={sel.cid} cid={sel.cid} other={sel.other} embedded /> : <Empty icon="chatbubble-ellipses-outline" title={t('pick_chat')} />}
      </View>
    </View>
  );
}
