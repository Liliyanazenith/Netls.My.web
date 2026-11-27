import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { ask, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Card from '../components/Card';
import PostGrid from '../components/PostGrid';
import ProfileHeader from '../components/ProfileHeader';
import T from '../components/T';
import Tap from '../components/Tap';

// profil orang lain. yang kebuka cuma info yang dia bolehin tampil (diatur di server lewat view public_profiles)
export default function UserProfile({ route, navigation }) {
  const { id } = route.params;
  const { uid } = useAuth();
  const { t } = useSettings();
  const { c, bw } = useTheme();
  const live = useLive();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const [p, setP] = useState(undefined);
  const [rel, setRel] = useState(null);
  const [posts, setPosts] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('public_profiles').select('*').eq('id', id).maybeSingle();
    setP(data || null);
    const { data: f } = await supabase
      .from('friendships')
      .select('*')
      .or(`and(requester.eq.${uid},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${uid})`)
      .maybeSingle();
    setRel(f || null);
    if (data && data.can_view) {
      const { data: ps } = await supabase.from('posts').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(60);
      setPosts(ps || []);
    } else {
      setPosts([]);
    }
  }, [id, uid]);
  useEffect(() => { load(); }, [load]);

  async function act(fn) {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) toast(t('err_generic'));
    await load();
    live.refresh();
  }

  const addFriend = () => act(() => supabase.from('friendships').insert({ requester: uid, addressee: id }));
  const cancelReq = () => act(() => supabase.from('friendships').delete().eq('id', rel.id));
  const accept = () => act(() => supabase.from('friendships').update({ status: 'accepted' }).eq('id', rel.id));
  const unfriend = () =>
    ask({ title: t('unfriend_q'), msg: p.display_name, ok: t('unfriend'), cancel: t('cancel'), onOk: () => act(() => supabase.from('friendships').delete().eq('id', rel.id)) });

  const back = (
    <Tap
      onPress={() => navigation.goBack()}
      label={t('back')}
      style={{ position: 'absolute', top: insets.top + 8, left: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name="arrow-back" size={23} color="#fff" />
    </Tap>
  );

  if (p === undefined) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}><ActivityIndicator color={c.accent} />{back}</View>;
  if (p === null) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 30 }}><T c={c.sub} style={{ textAlign: 'center' }}>{t('user_missing')}</T>{back}</View>;

  const me = p.id === uid;
  const friend = rel && rel.status === 'accepted';
  const incoming = rel && rel.status === 'pending' && rel.addressee === uid;
  const outgoing = rel && rel.status === 'pending' && rel.requester === uid;
  const canChat = p.chat_scope === 'all' || friend || me;

  let friendBtn = <Btn label={t('add_friend')} icon="person-add-outline" onPress={addFriend} busy={busy} wrap={{ flex: 1 }} small />;
  if (friend) friendBtn = <Btn label={t('friends_now')} icon="checkmark-circle-outline" kind="soft" onPress={unfriend} wrap={{ flex: 1 }} small />;
  if (outgoing) friendBtn = <Btn label={t('req_sent')} icon="time-outline" kind="soft" onPress={cancelReq} wrap={{ flex: 1 }} small />;
  if (incoming) friendBtn = <Btn label={t('accept')} icon="checkmark" onPress={accept} busy={busy} wrap={{ flex: 1 }} small />;

  const note = p.is_anonymous && !me ? t('anon_note') : p.is_private && !p.can_view ? t('private_note') : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        <ProfileHeader p={p} y={y}>
          {me ? null : (
            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {p.is_anonymous ? null : friendBtn}
                <Btn
                  label={t('msg_btn')}
                  icon="chatbubble-ellipses-outline"
                  kind={canChat ? 'solid' : 'soft'}
                  disabled={!canChat}
                  onPress={() => navigation.navigate('ChatRoom', { other: p })}
                  wrap={{ flex: 1 }}
                  small
                />
              </View>
              {incoming ? <Btn label={t('decline')} kind="ghost" small onPress={cancelReq} wrap={{ marginTop: 8 }} /> : null}
              {!canChat ? <T s={12} c={c.sub} style={{ marginTop: 8 }}>{t('only_friends_chat')}</T> : null}
            </View>
          )}
          {note ? (
            <Card wrap={{ marginTop: 18 }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Ionicons name={p.is_anonymous ? 'eye-off-outline' : 'lock-closed-outline'} size={24} color={c.sub} />
                <T s={14} c={c.sub} style={{ flex: 1, lineHeight: 20 }}>{note}</T>
              </View>
            </Card>
          ) : null}
          <View style={{ height: 18 }} />
        </ProfileHeader>
        {posts.length ? <PostGrid posts={posts} onOpen={(x) => navigation.navigate('MediaView', { uri: x.media_url, kind: x.kind })} /> : null}
      </Animated.ScrollView>
      {back}
    </View>
  );
}
