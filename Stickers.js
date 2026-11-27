import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { pickMedia, uploadFile } from '../lib/media';
import { ask, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';

// stiker bikinan sendiri (dari foto galeri) + stiker yang disimpen dari chat orang
export default function Stickers({ navigation }) {
  const { uid } = useAuth();
  const { t } = useSettings();
  const { c, r } = useTheme();
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('stickers').select('*').eq('user_id', uid).order('created_at', { ascending: false });
    setList(data || []);
  }, [uid]);
  useEffect(() => { load(); }, [load]);

  async function make() {
    const m = await pickMedia({ video: false, edit: true, aspect: [1, 1], quality: 0.7 });
    if (!m) return;
    setBusy(true);
    try {
      const url = await uploadFile(m, 'stickers');
      const { error } = await supabase.from('stickers').insert({ user_id: uid, image_url: url, made_by: uid });
      if (error) throw error;
      toast(t('sticker_made'));
      await load();
    } catch {
      toast(t('err_generic'));
    }
    setBusy(false);
  }

  const del = (x) =>
    ask({
      title: t('delete_q'), msg: '', ok: t('delete'), cancel: t('cancel'),
      onOk: async () => {
        await supabase.from('stickers').delete().eq('id', x.id);
        setList((p) => p.filter((y) => y.id !== x.id));
      },
    });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('stickers_title')} onBack={() => navigation.goBack()} />
      {list === null ? (
        <ActivityIndicator color={c.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={[{ id: 'new' }, ...list]}
          numColumns={3}
          keyExtractor={(x) => x.id}
          contentContainerStyle={{ padding: 10 }}
          ListHeaderComponent={<T s={13} c={c.sub} style={{ margin: 6, marginBottom: 10 }}>{t('stickers_hint')}</T>}
          renderItem={({ item }) =>
            item.id === 'new' ? (
              <Tap onPress={make} disabled={busy} wrap={{ width: '33.33%', padding: 5 }} style={{ aspectRatio: 1, borderRadius: r, borderWidth: 2, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                {busy ? <ActivityIndicator color={c.accent} /> : <Ionicons name="add" size={32} color={c.sub} />}
                <T s={12} c={c.sub}>{t('make_sticker')}</T>
              </Tap>
            ) : (
              <Tap onPress={() => navigation.navigate('MediaView', { uri: item.image_url, kind: 'image' })} onLongPress={() => del(item)} wrap={{ width: '33.33%', padding: 5 }} style={{ aspectRatio: 1, borderRadius: r, backgroundColor: c.surface2, overflow: 'hidden' }}>
                <Image source={{ uri: item.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </Tap>
            )
          }
        />
      )}
    </View>
  );
}
