import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Field from '../components/Field';
import Logo from '../components/Logo';
import T from '../components/T';
import Tap from '../components/Tap';

export default function Login({ navigation }) {
  const { signIn } = useAuth();
  const { t } = useSettings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function go() {
    if (!email.trim() || !pw) return setErr(t('err_fill'));
    setBusy(true);
    setErr('');
    const { error } = await signIn(email.trim(), pw);
    setBusy(false);
    if (!error) return;
    if (/not confirmed/i.test(error.message)) setErr(t('err_confirm'));
    else if (/invalid/i.test(error.message)) setErr(t('err_login'));
    else setErr(error.message);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
      >
        <Logo />
        <T s={30} w="800">{t('login_title')}</T>
        <T s={15} c={c.sub} style={{ marginTop: 6, marginBottom: 26 }}>{t('login_sub')}</T>
        <Field label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label={t('password')} value={pw} onChangeText={setPw} secure autoCapitalize="none" />
        {err ? <T s={13} c={c.danger} style={{ marginBottom: 12 }}>{err}</T> : null}
        <Btn label={t('login_btn')} onPress={go} busy={busy} />
        <Tap onPress={() => navigation.navigate('Register')} style={{ paddingVertical: 20, alignItems: 'center' }}>
          <T c={c.sub}>{t('no_acc')} <T w="700" c={c.link}>{t('to_register')}</T></T>
        </Tap>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
