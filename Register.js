import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { ageOf, validYMD, ymd } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import { DatePick, DateSheet } from '../components/DatePick';
import Field from '../components/Field';
import T from '../components/T';
import Tap from '../components/Tap';

export default function Register({ navigation }) {
  const { signUp } = useAuth();
  const { t, s } = useSettings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [f, setF] = useState({ name: '', user: '', email: '', pw: '' });
  const [dob, setDob] = useState({ d: null, m: null, y: null });
  const [pick, setPick] = useState(null);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const up = (k) => (v) => setF((p) => ({ ...p, [k]: v }));

  async function go() {
    const e = {};
    const user = f.user.trim().toLowerCase();
    if (!f.name.trim()) e.name = t('err_fill');
    if (!/^[a-z0-9_]{3,20}$/.test(user)) e.user = t('err_user_fmt');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = t('err_email');
    if (f.pw.length < 6) e.pw = t('err_pass_short');
    if (!validYMD(dob)) e.dob = t('err_dob');
    else if (ageOf(ymd(dob)) < 13) e.dob = t('err_age');
    setErrs(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    const free = await supabase.rpc('username_free', { u: user });
    if (free.data === false) { setBusy(false); return setErrs({ user: t('err_user_taken') }); }
    const { data, error } = await signUp(f.email.trim(), f.pw, {
      username: user, display_name: f.name.trim(), birth_date: ymd(dob), region: s.region, language: s.lang,
    });
    setBusy(false);
    if (error) return setErrs({ email: /registered|exists/i.test(error.message) ? t('err_email_taken') : error.message });
    if (!data.session) setSent(true); // kalau confirm email nyala, nunggu verifikasi dulu
  }

  if (sent) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 28, justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Ionicons name="mail-open-outline" size={42} color={c.link} />
        </View>
        <T s={24} w="800" style={{ textAlign: 'center' }}>{t('check_mail_title')}</T>
        <T s={15} c={c.sub} style={{ textAlign: 'center', marginTop: 8, marginBottom: 26, lineHeight: 22 }}>{t('check_mail_sub', { email: f.email.trim() })}</T>
        <Btn label={t('back_login')} onPress={() => navigation.navigate('Login')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}>
          <T s={30} w="800">{t('reg_title')}</T>
          <T s={15} c={c.sub} style={{ marginTop: 6, marginBottom: 24 }}>{t('reg_sub')}</T>
          <Field label={t('name')} value={f.name} onChangeText={up('name')} err={errs.name} maxLength={40} />
          <Field label={t('username')} value={f.user} onChangeText={up('user')} err={errs.user} autoCapitalize="none" maxLength={20} />
          <Field label={t('email')} value={f.email} onChangeText={up('email')} err={errs.email} autoCapitalize="none" keyboardType="email-address" />
          <Field label={t('password')} value={f.pw} onChangeText={up('pw')} err={errs.pw} secure autoCapitalize="none" />
          <DatePick value={dob} onPress={setPick} err={errs.dob} />
          <Btn label={t('reg_btn')} onPress={go} busy={busy} wrap={{ marginTop: 8 }} />
          <Tap onPress={() => navigation.navigate('Login')} style={{ paddingVertical: 20, alignItems: 'center' }}>
            <T c={c.sub}>{t('have_acc')} <T w="700" c={c.link}>{t('to_login')}</T></T>
          </Tap>
        </ScrollView>
      </KeyboardAvoidingView>
      <DateSheet field={pick} value={dob} onClose={() => setPick(null)} onPick={(k, v) => { setDob((p) => ({ ...p, [k]: v })); setPick(null); }} />
    </View>
  );
}
