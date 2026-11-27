import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { pushLocal, setupNotifs } from '../lib/notify';
import { cmpVer } from '../lib/tools';
import { APP_VERSION } from '../config';
import { useAuth } from './AuthContext';
import { useSettings } from './SettingsContext';

const Ctx = createContext(null);

// semua yang "hidup": badge, notif, realtime, status online
export function LiveProvider({ children }) {
  const { uid } = useAuth();
  const { s, t } = useSettings();
  const [cfg, setCfg] = useState({});
  const [unread, setUnread] = useState(0);
  const [pending, setPending] = useState(0);
  const [latestInfo, setLatestInfo] = useState(null);
  const [seenInfo, setSeenInfo] = useState(null);
  const [tick, setTick] = useState(0);

  const active = useRef(null); // id obrolan yang lagi kebuka
  const names = useRef({});
  const sRef = useRef(s);
  const tRef = useRef(t);
  sRef.current = s;
  tRef.current = t;

  const refresh = useCallback(async () => {
    if (!uid) return;
    try {
      const [m, f, i, c] = await Promise.all([
        supabase.from('messages').select('id', { count: 'exact', head: true }).neq('sender_id', uid).is('read_at', null),
        supabase.from('friendships').select('id', { count: 'exact', head: true }).eq('addressee', uid).eq('status', 'pending'),
        supabase.from('app_info').select('created_at').order('created_at', { ascending: false }).limit(1),
        supabase.from('app_config').select('*'),
      ]);
      setUnread(m.count || 0);
      setPending(f.count || 0);
      setLatestInfo(i.data && i.data[0] ? i.data[0].created_at : null);
      if (c.data) setCfg(Object.fromEntries(c.data.map((r) => [r.key, r.value])));
    } catch {}
  }, [uid]);

  useEffect(() => {
    if (!uid) {
      setUnread(0); setPending(0); setSeenInfo(null);
      return undefined;
    }
    AsyncStorage.getItem('netls.infoSeen.' + uid).then((v) => setSeenInfo(v)).catch(() => {});
    setupNotifs();
    refresh();

    const quiet = () => !sRef.current.notifOn || sRef.current.proxy;
    const notify = (title, body) => {
      const st = sRef.current;
      pushLocal({ title, body, sound: st.notifSound, vibrate: st.notifVibrate });
    };
    const nameOf = async (id) => {
      if (names.current[id]) return names.current[id];
      const { data } = await supabase.from('public_profiles').select('display_name').eq('id', id).maybeSingle();
      names.current[id] = (data && data.display_name) || 'Netls';
      return names.current[id];
    };

    const onMsg = async (p) => {
      const m = p.new;
      setTick((x) => x + 1);
      if (m.sender_id === uid) return;
      refresh();
      if (active.current === m.conversation_id || quiet()) return;
      const tt = tRef.current;
      const name = await nameOf(m.sender_id);
      const body = !sRef.current.notifPreview ? tt('new_msg') : m.kind === 'text' ? m.body : tt('msg_' + m.kind);
      notify(name, body);
    };
    const onFriend = async (p) => {
      refresh();
      setTick((x) => x + 1);
      if (quiet()) return;
      const r = p.new || {};
      if (p.eventType === 'INSERT' && r.addressee === uid) notify(await nameOf(r.requester), tRef.current('notif_req_body'));
      if (p.eventType === 'UPDATE' && r.requester === uid && r.status === 'accepted') {
        notify(await nameOf(r.addressee), tRef.current('notif_accepted_body'));
      }
    };
    const onInfo = (p) => {
      setLatestInfo(p.new.created_at);
      setTick((x) => x + 1);
      if (!quiet()) notify(tRef.current('notif_news_title'), p.new.title);
    };

    const ch = supabase
      .channel('netls-live-' + uid)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, onMsg)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, () => { refresh(); setTick((x) => x + 1); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, onFriend)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'app_info' }, onInfo)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_config' }, () => refresh())
      .subscribe();

    // tanda "online": ngabarin last_seen tiap menit, kecuali lagi mode proxy
    const beat = () => {
      if (AppState.currentState !== 'active' || sRef.current.proxy) return;
      supabase.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', uid).then(() => {});
    };
    beat();
    const timer = setInterval(beat, 60000);
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') { beat(); refresh(); }
    });

    return () => {
      supabase.removeChannel(ch);
      clearInterval(timer);
      sub.remove();
    };
  }, [uid, refresh]);

  const outdated = !!cfg.latest_version && cmpVer(cfg.latest_version, APP_VERSION) > 0;
  const infoNew = outdated || (!!latestInfo && (!seenInfo || latestInfo > seenInfo));

  const markInfoSeen = useCallback(() => {
    if (!uid || !latestInfo) return;
    setSeenInfo(latestInfo);
    AsyncStorage.setItem('netls.infoSeen.' + uid, latestInfo).catch(() => {});
  }, [uid, latestInfo]);

  const setActive = useCallback((id) => { active.current = id; }, []);

  const value = useMemo(() => ({
    cfg, unread, pending, infoNew, outdated, tick, refresh, markInfoSeen, setActive,
  }), [cfg, unread, pending, infoNew, outdated, tick, refresh, markInfoSeen, setActive]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLive = () => useContext(Ctx);
