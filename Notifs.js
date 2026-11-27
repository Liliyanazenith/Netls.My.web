import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { ago, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Card from '../components/Card';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';

export default function Notifs({ navigation }) {
  const { uid } = useAuth();
  const { t, s } = useSettings();
  const { c } = useTheme();
  const live = useLive();
  const [reqs, setReqs] = useState(null);
  const [news, setNews] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const { data: f } = await supabase.from('friendships').select('*').eq('addressee', uid).eq('status', 'pending').order('created_at', { ascending: false });
      const ids = (f || []).map((x) => x.requester);
      let ppl = {};
      if (ids.length) {
        const { data } = await supabase.from('public_profiles').select('id,display_name,username,avatar_thumb').in('id', ids);
        ppl = Object.fromEntries((data || []).map((p) => [p.id, p]));
      }
      setReqs((f || []).map((x) => ({ ...x, user: ppl[x.requester] || { id: x.requester, display_name: '?', username: '' } })));
      const { data: n } = await supabase.from('app_info').select('*').order('created_at', { ascending: false }).limit(8);
      setNews(n || []);
    } catch {}
    setBusy(false);
  }, [uid]);

  useEffect(() => { load(); live.markInfoSeen(); }, [live.tick]);

  async function accept(x) {
    const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', x.id);
    if (error) return toast(t('err_generic'));
    setReqs((p) => p.filter((r) => r.id !== x.id));
    live.refresh();
  }
  async function decline(x) {
    const { error } = await supabase.from('friendships').delete().eq('id', x.id);
    if (error) return toast(t('err_generic'));
    setReqs((p) => p.filter((r) => r.id !== x.id));
    live.refresh();
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('notif_title')} onBack={() => navigation.goBack()} />
      <ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={c.accent} />} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
        <T s={13} w="700" c={c.sub}>{t('notif_req')}</T>
        {reqs === null ? <ActivityIndicator color={c.accent} /> : null}
        {reqs && !reqs.length ? <T c={c.sub} s={14}>{t('notif_req_empty')}</T> : null}
        {(reqs || []).map((x) => (
          <Card key={x.id} pad={12}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Tap onPress={() => navigation.navigate('UserProfile', { id: x.user.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <Avatar uri={x.user.avatar_thumb} name={x.user.display_name} size={46} />
                <View style={{ flex: 1 }}>
                  <T s={15} w="700" numberOfLines={1}>{x.user.display_name}</T>
                  <T s={12} c={c.sub}>{t('req_from')} · {ago(x.created_at, t, s.lang)}</T>
                </View>
              </Tap>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Btn label={t('accept')} small onPress={() => accept(x)} wrap={{ flex: 1 }} />
              <Btn label={t('decline')} small kind="soft" onPress={() => decline(x)} wrap={{ flex: 1 }} />
            </View>
          </Card>
        ))}

        <T s={13} w="700" c={c.sub} style={{ marginTop: 12 }}>{t('notif_news')}</T>
        {news.map((x) => (
          <Tap key={x.id} onPress={() => navigation.goBack()} scale={0.99}>
            <Card pad={12}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ionicons name={x.kind === 'update' ? 'rocket' : x.kind === 'promo' ? 'gift' : 'information-circle'} size={24} color={c.link} />
                <View style={{ flex: 1 }}>
                  <T s={15} w="700" numberOfLines={1}>{x.title}</T>
                  <T s={12} c={c.sub}>{ago(x.created_at, t, s.lang)}</T>
                </View>
              </View>
            </Card>
          </Tap>
        ))}
      </ScrollView>
    </View>
  );
}
