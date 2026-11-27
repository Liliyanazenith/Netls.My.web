import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { cleanQ, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';

// cari teman: ketik nama/username, atau liat yang baru gabung
export default function Search({ navigation }) {
  const { uid } = useAuth();
  const { t } = useSettings();
  const { c, r, bw, comic } = useTheme();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [rels, setRels] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const clean = cleanQ(q);
        let query = supabase
          .from('public_profiles')
          .select('id,display_name,username,avatar_thumb,is_private,is_anonymous,chat_scope,is_friend,created_at')
          .neq('id', uid)
          .eq('is_anonymous', false)
          .limit(30);
        if (clean) query = query.or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`);
        else query = query.order('created_at', { ascending: false });
        const { data } = await query;
        setRows(data || []);
        const { data: fr } = await supabase.from('friendships').select('*').or(`requester.eq.${uid},addressee.eq.${uid}`);
        const map = {};
        (fr || []).forEach((f) => { map[f.requester === uid ? f.addressee : f.requester] = f; });
        setRels(map);
      } catch {}
      setBusy(false);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  async function add(id) {
    const { data, error } = await supabase.from('friendships').insert({ requester: uid, addressee: id }).select().single();
    if (error) return toast(t('err_generic'));
    setRels((p) => ({ ...p, [id]: data }));
  }
  async function accept(f) {
    const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', f.id);
    if (error) return toast(t('err_generic'));
    setRels((p) => ({ ...p, [f.requester]: { ...f, status: 'accepted' } }));
  }

  const action = (u) => {
    const f = rels[u.id];
    if (!f) return <Btn label={t('add')} small full={false} onPress={() => add(u.id)} />;
    if (f.status === 'accepted') return <T s={13} c={c.ok} w="600">{t('friends_now')}</T>;
    if (f.requester === uid) return <T s={13} c={c.sub}>{t('req_sent')}</T>;
    return <Btn label={t('accept')} small full={false} onPress={() => accept(f)} />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('search_title')} onBack={() => navigation.goBack()} />
      <View style={{ margin: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: r, backgroundColor: c.surface, borderWidth: comic ? 2 : bw, borderColor: c.border }}>
        <Ionicons name="search" size={19} color={c.sub} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus
          autoCapitalize="none"
          placeholder={t('search_hint')}
          placeholderTextColor={c.sub}
          style={{ flex: 1, height: 48, color: c.text, fontSize: 15 }}
        />
        {busy ? <ActivityIndicator size="small" color={c.accent} /> : null}
      </View>
      <T s={13} w="700" c={c.sub} style={{ marginHorizontal: 18, marginBottom: 4 }}>{q.trim() ? t('search_results') : t('suggestions')}</T>
      <FlatList
        data={rows || []}
        keyExtractor={(u) => u.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={rows ? <T c={c.sub} style={{ textAlign: 'center', padding: 36 }}>{t('no_result')}</T> : null}
        renderItem={({ item }) => (
          <Tap onPress={() => navigation.navigate('UserProfile', { id: item.id })} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Avatar uri={item.avatar_thumb} name={item.display_name} size={50} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T s={16} w="700" numberOfLines={1} style={{ flexShrink: 1 }}>{item.display_name}</T>
                {item.is_private ? <Ionicons name="lock-closed" size={13} color={c.sub} /> : null}
              </View>
              <T s={13} c={c.sub}>@{item.username}</T>
            </View>
            {action(item)}
          </Tap>
        )}
      />
    </View>
  );
}
