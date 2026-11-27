import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { ask, dateLong, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Card from '../components/Card';
import Chip from '../components/Chip';
import Field from '../components/Field';
import Header from '../components/Header';
import { SwitchRow } from '../components/Rows';
import Sheet from '../components/Sheet';
import T from '../components/T';
import Tap from '../components/Tap';

const EMPTY = { id: null, kind: 'info', title: '', body: '', version: '', pinned: false };

// panel dev: kelola kabar/update, setelan app, liat statistik
export default function Dev({ route, navigation }) {
  const { isDev } = useAuth();
  const { t, s } = useSettings();
  const { c } = useTheme();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [cfg, setCfg] = useState({ latest_version: '', download_url: '', about: '', maintenance: 'off', maintenance_msg: '' });
  const [form, setForm] = useState(null); // null = sheet nutup
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const a = await supabase.from('app_info').select('*').order('created_at', { ascending: false }).limit(30);
    setItems(a.data || []);
    const st = await supabase.rpc('dev_stats');
    if (!st.error) setStats(st.data);
    const k = await supabase.from('app_config').select('*');
    if (k.data) setCfg((p) => ({ ...p, ...Object.fromEntries(k.data.map((r) => [r.key, r.value])) }));
  }, []);

  useEffect(() => {
    load();
    if (route.params && route.params.compose) setForm({ ...EMPTY });
  }, []);

  if (!isDev) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Header title={t('dev_title')} onBack={() => navigation.goBack()} />
        <T c={c.sub} style={{ padding: 24 }}>{t('dev_only')}</T>
      </View>
    );
  }

  async function saveNews() {
    if (!form.title.trim()) return toast(t('err_fill'));
    setBusy(true);
    const row = { kind: form.kind, title: form.title.trim(), body: form.body.trim(), version: form.version.trim() || null, pinned: form.pinned };
    const q = form.id ? supabase.from('app_info').update(row).eq('id', form.id) : supabase.from('app_info').insert(row);
    const { error } = await q;
    setBusy(false);
    if (error) return toast(t('err_generic'));
    setForm(null);
    toast(t('saved'));
    load();
  }

  function delNews(x) {
    ask({
      title: t('delete_q'), msg: x.title, ok: t('delete'), cancel: t('cancel'),
      onOk: async () => {
        await supabase.from('app_info').delete().eq('id', x.id);
        load();
      },
    });
  }

  async function saveCfg() {
    setBusy(true);
    const rows = Object.entries(cfg).map(([key, value]) => ({ key, value: String(value ?? '') }));
    const { error } = await supabase.from('app_config').upsert(rows);
    setBusy(false);
    toast(error ? t('err_generic') : t('saved'));
  }

  const setF = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));
  const setC = (k) => (v) => setCfg((p) => ({ ...p, [k]: v }));
  const stat = (n, label) => (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T s={22} w="800">{n ?? '-'}</T>
      <T s={12} c={c.sub}>{label}</T>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={t('dev_title')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Card>
          <View style={{ flexDirection: 'row' }}>
            {stat(stats && stats.users, t('stat_users'))}
            {stat(stats && stats.messages, t('stat_msgs'))}
            {stat(stats && stats.statuses, t('stat_status'))}
            {stat(stats && stats.posts, t('stat_posts'))}
          </View>
        </Card>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T s={16} w="700" style={{ flex: 1 }}>{t('dev_news')}</T>
          <Btn label={t('write_news')} icon="add" small full={false} onPress={() => setForm({ ...EMPTY })} />
        </View>
        <T s={13} c={c.sub} style={{ marginTop: -6 }}>{t('dev_hint')}</T>

        {items.map((x) => (
          <Card key={x.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <T s={15} w="700" numberOfLines={1}>{x.title}</T>
                <T s={12} c={c.sub}>{t('kind_' + x.kind)}{x.version ? `  v${x.version}` : ''}{x.pinned ? '  📌' : ''}  {dateLong(x.created_at, s.lang)}</T>
              </View>
              <Tap onPress={() => setForm({ id: x.id, kind: x.kind, title: x.title, body: x.body || '', version: x.version || '', pinned: !!x.pinned })} style={{ padding: 8 }} label={t('edit')}>
                <Ionicons name="create-outline" size={22} color={c.link} />
              </Tap>
              <Tap onPress={() => delNews(x)} style={{ padding: 8 }} label={t('delete')}>
                <Ionicons name="trash-outline" size={22} color={c.danger} />
              </Tap>
            </View>
          </Card>
        ))}

        <T s={16} w="700" style={{ marginTop: 10 }}>{t('dev_config')}</T>
        <Card>
          <Field label={t('cfg_latest')} value={cfg.latest_version} onChangeText={setC('latest_version')} autoCapitalize="none" placeholder="1.0.0" />
          <Field label={t('cfg_url')} value={cfg.download_url} onChangeText={setC('download_url')} autoCapitalize="none" placeholder="https://..." />
          <Field label={t('cfg_about')} value={cfg.about} onChangeText={setC('about')} multiline />
          <View style={{ marginHorizontal: -14 }}>
            <SwitchRow icon="construct-outline" label={t('cfg_maint')} sub={t('cfg_maint_sub')} value={cfg.maintenance === 'on'} onChange={(v) => setC('maintenance')(v ? 'on' : 'off')} last />
          </View>
          <Field label={t('cfg_maint_msg')} value={cfg.maintenance_msg} onChangeText={setC('maintenance_msg')} style={{ marginTop: 12 }} />
          <Btn label={t('save')} onPress={saveCfg} busy={busy} />
        </Card>
      </ScrollView>

      <Sheet open={!!form} onClose={() => setForm(null)} title={form && form.id ? t('edit') : t('write_news')}>
        {form ? (
          <View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {['info', 'update', 'promo'].map((k) => (
                <Chip key={k} label={t('kind_' + k)} on={form.kind === k} onPress={() => setF('kind')(k)} />
              ))}
            </View>
            <Field label={t('news_title_ph')} value={form.title} onChangeText={setF('title')} maxLength={80} />
            <Field label={t('news_body_ph')} value={form.body} onChangeText={setF('body')} multiline />
            <Field label={t('news_version_ph')} value={form.version} onChangeText={setF('version')} autoCapitalize="none" placeholder="1.0.1" />
            <View style={{ marginHorizontal: -4 }}>
              <SwitchRow icon="pin-outline" label={t('news_pin')} value={form.pinned} onChange={setF('pinned')} last />
            </View>
            <Btn label={t('save')} onPress={saveNews} busy={busy} wrap={{ marginTop: 10 }} />
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}
