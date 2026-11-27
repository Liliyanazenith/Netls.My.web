import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const Ctx = createContext(null);
const ACC = 'netls.accounts';

const readAccs = async () => {
  try { return JSON.parse((await AsyncStorage.getItem(ACC)) || '[]'); } catch { return []; }
};
const writeAccs = (list) => AsyncStorage.setItem(ACC, JSON.stringify(list)).catch(() => {});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = belum tau, null = belum login
  const [profile, setProfile] = useState(null);
  const [isDev, setIsDev] = useState(false);

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session ?? null))
      .catch(() => setSession(null));
    const { data } = supabase.auth.onAuthStateChange((_evt, s) => setSession(s ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user?.id || null;

  const loadProfile = useCallback(async () => {
    if (!uid) { setProfile(null); setIsDev(false); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    setProfile(data || null);
    const dev = await supabase.rpc('is_dev');
    setIsDev(dev.data === true);
  }, [uid]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // simpen akun yang lagi aktif, buat fitur ganti akun
  useEffect(() => {
    if (!session || !profile || profile.id !== session.user.id) return;
    (async () => {
      const list = (await readAccs()).filter((a) => a.id !== session.user.id);
      list.unshift({
        id: session.user.id,
        email: session.user.email,
        name: profile.display_name,
        username: profile.username,
        avatar: profile.avatar_thumb || null,
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
      await writeAccs(list.slice(0, 5));
    })();
  }, [session, profile]);

  const signIn = useCallback((email, password) => supabase.auth.signInWithPassword({ email, password }), []);
  const signUp = useCallback((email, password, meta) => supabase.auth.signUp({ email, password, options: { data: meta } }), []);

  const signOut = useCallback(async () => {
    const id = uid;
    await supabase.auth.signOut();
    await writeAccs((await readAccs()).filter((a) => a.id !== id));
  }, [uid]);

  // keluar dari layar ini aja, akun tetep kesimpen buat ganti-ganti
  const addAccount = useCallback(() => supabase.auth.signOut({ scope: 'local' }), []);

  const switchTo = useCallback(async (acc) => {
    await supabase.auth.signOut({ scope: 'local' });
    const { error } = await supabase.auth.setSession({
      access_token: acc.access_token,
      refresh_token: acc.refresh_token,
    });
    if (error) await writeAccs((await readAccs()).filter((a) => a.id !== acc.id));
    return error;
  }, []);

  const updateProfile = useCallback(async (patch) => {
    if (!uid) return { error: new Error('belum login') };
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', uid).select().single();
    if (!error && data) setProfile(data);
    return { data, error };
  }, [uid]);

  const value = useMemo(() => ({
    session, uid, profile, isDev, loading: session === undefined,
    signIn, signUp, signOut, addAccount, switchTo, updateProfile,
    reloadProfile: loadProfile, listAccounts: readAccs,
  }), [session, uid, profile, isDev, signIn, signUp, signOut, addAccount, switchTo, updateProfile, loadProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
