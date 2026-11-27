import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { ask, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Empty from '../components/Empty';
import PostGrid from '../components/PostGrid';
import ProfileHeader from '../components/ProfileHeader';
import T from '../components/T';
import Tap from '../components/Tap';

// profil sendiri, gayanya ala Instagram
export default function Profile({ active }) {
  const nav = useNavigation();
  const { uid, profile, isDev } = useAuth();
  const { t } = useSettings();
  const { c, bw, r } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ friends: 0, status: 0 });

  const load = useCallback(async () => {
    if (!uid) return;
    try {
      const [p, f, st] = await Promise.all([
        supabase.from('posts').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(60),
        supabase.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester.eq.${uid},addressee.eq.${uid}`),
        supabase.from('statuses').select('id', { count: 'exact', head: true }).eq('user_id', uid).gt('expires_at', new Date().toISOString()),
      ]);
      setPosts(p.data || []);
      setStats({ friends: f.count || 0, status: st.count || 0 });
    } catch {}
  }, [uid]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { if (active) load(); }, [active]);

  if (!profile) return <ActivityIndicator color={c.accent} style={{ marginTop: 80 }} />;

  const stat = (n, label) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T s={21} w="800">{n}</T>
      <T s={13} c={c.sub}>{label}</T>
    </View>
  );

  const delPost = (p) =>
    ask({
      title: t('delete_q'), msg: '', ok: t('delete'), cancel: t('cancel'),
      onOk: async () => {
        const { error } = await supabase.from('posts').delete().eq('id', p.id);
        if (error) return toast(t('err_generic'));
        setPosts((prev) => prev.filter((x) => x.id !== p.id));
      },
    });

  const share = async () => {
    await Clipboard.setStringAsync('@' + profile.username);
    toast(t('copied_user'));
  };

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        <ProfileHeader p={profile} y={y} isDev={isDev}>
          <View style={{ flexDirection: 'row', marginTop: 18, paddingVertical: 12, borderTopWidth: bw, borderBottomWidth: bw, borderColor: c.border }}>
            {stat(stats.friends, t('friends'))}
            {stat(posts.length, t('posts'))}
            {stat(stats.status, t('statuses'))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 16 }}>
            <Btn label={t('edit_profile')} kind="soft" small icon="create-outline" onPress={() => nav.navigate('EditProfile')} wrap={{ flex: 1 }} />
            <Btn label={t('stickers_title')} kind="soft" small icon="happy-outline" onPress={() => nav.navigate('Stickers')} wrap={{ flex: 1 }} />
            <Tap onPress={share} label={t('share_profile')} style={{ width: 40, height: 40, borderRadius: r > 20 ? 20 : 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="share-social-outline" size={20} color={c.text} />
            </Tap>
          </View>
        </ProfileHeader>

        {posts.length ? (
          <PostGrid posts={posts} onOpen={(p) => nav.navigate('MediaView', { uri: p.media_url, kind: p.kind })} onLong={delPost} />
        ) : (
          <Empty icon="images-outline" title={t('posts_empty')} sub={t('posts_empty_sub')} action={t('add_post')} onAction={() => nav.navigate('Composer', { mode: 'post' })} />
        )}
      </Animated.ScrollView>

      <Tap
        onPress={() => nav.navigate('SettingsHome')}
        label={t('settings')}
        style={{ position: 'absolute', top: insets.top + 8, right: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="settings-outline" size={22} color="#fff" />
      </Tap>
      {posts.length ? (
        <Tap
          onPress={() => nav.navigate('Composer', { mode: 'post' })}
          label={t('add_post')}
          style={{ position: 'absolute', right: 18, bottom: 18, width: 58, height: 58, borderRadius: r > 20 ? 29 : 18, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', elevation: 4 }}
        >
          <Ionicons name="add" size={30} color={c.onAccent} />
        </Tap>
      ) : null}
    </View>
  );
}
