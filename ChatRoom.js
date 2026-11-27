import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Image, KeyboardAvoidingView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { downloadMedia, extOf, pickAudio, pickMedia, uploadFile, videoThumb } from '../lib/media';
import { isOnline, mmss, rid, seenText, toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from '../components/Avatar';
import Bubble from '../components/Bubble';
import Dot from '../components/Dot';
import Header from '../components/Header';
import { Row } from '../components/Rows';
import Sheet from '../components/Sheet';
import T from '../components/T';
import Tap from '../components/Tap';

const ATTACH = [
  { k: 'photo', icon: 'image', label: 'attach_photo', color: '#2F6BFF' },
  { k: 'camera', icon: 'camera', label: 'attach_camera', color: '#E5384A' },
  { k: 'video', icon: 'videocam', label: 'attach_video', color: '#12A06E' },
  { k: 'audio', icon: 'musical-notes', label: 'attach_audio', color: '#F59E0B' },
  { k: 'sticker', icon: 'happy', label: 'attach_sticker', color: '#EC4899' },
];

// isi obrolan. dipake di layar sendiri (HP) dan di panel kanan (mode desktop)
export function ChatPane({ cid: cidIn, other, embedded, onBack }) {
  const nav = useNavigation();
  const { uid } = useAuth();
  const { s, t } = useSettings();
  const { c, r, bw, comic } = useTheme();
  const live = useLive();
  const insets = useSafeAreaInsets();
  const liveRef = useRef(live);
  liveRef.current = live;

  const [cid, setCid] = useState(cidIn || null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [peer, setPeer] = useState(other);
  const [sheet, setSheet] = useState(null); // attach | stickers | menu
  const [menuMsg, setMenuMsg] = useState(null);
  const [stickers, setStickers] = useState([]);
  const [recOn, setRecOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const more = useRef(true);
  const loadingMore = useRef(false);
  const t0 = useRef(0);
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const fail = (e) => toast(/row-level|policy|teman|friend/i.test(String((e && e.message) || '')) ? t('err_chat_scope') : t('err_send'));

  // 1. cari / bikin obrolan kalau belum ada
  useEffect(() => {
    if (cid) return;
    supabase.rpc('start_chat', { other_user: other.id }).then(({ data, error }) => {
      if (error) { fail(error); if (onBack) onBack(); return; }
      setCid(data);
    });
  }, []);

  // 2. muat pesan terakhir
  const load = useCallback(async () => {
    if (!cid) return;
    const { data } = await supabase.from('messages').select('*').eq('conversation_id', cid).order('created_at', { ascending: false }).limit(40);
    setMsgs(data || []);
    more.current = (data || []).length === 40;
    supabase.rpc('mark_read', { cid }).then(() => liveRef.current.refresh());
  }, [cid]);
  useEffect(() => { load(); }, [load]);

  // biar notif ga bunyi buat obrolan yang lagi kebuka
  useEffect(() => {
    if (!cid) return undefined;
    live.setActive(cid);
    return () => live.setActive(null);
  }, [cid]);

  // 3. realtime
  useEffect(() => {
    if (!cid) return undefined;
    const ch = supabase
      .channel('chat-' + cid)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${cid}` }, (p) => {
        const m = p.new;
        if (m.sender_id === uid) return;
        setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [{ ...m, fresh: true }, ...prev]));
        supabase.rpc('mark_read', { cid }).then(() => liveRef.current.refresh());
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${cid}` }, (p) => {
        setMsgs((prev) => prev.map((x) => (x.id === p.new.id ? { ...x, read_at: p.new.read_at } : x)));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => {
        setMsgs((prev) => prev.filter((x) => x.id !== p.old.id));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [cid, uid]);

  // status online lawan bicara
  useEffect(() => {
    const go = () =>
      supabase.from('public_profiles').select('*').eq('id', other.id).maybeSingle().then(({ data }) => { if (data) setPeer(data); });
    go();
    const id = setInterval(go, 45000);
    return () => clearInterval(id);
  }, [other.id]);

  const loadMore = async () => {
    if (!cid || !more.current || loadingMore.current || !msgs.length) return;
    loadingMore.current = true;
    const last = msgs[msgs.length - 1];
    const { data } = await supabase.from('messages').select('*').eq('conversation_id', cid).lt('created_at', last.created_at).order('created_at', { ascending: false }).limit(40);
    more.current = (data || []).length === 40;
    setMsgs((p) => [...p, ...(data || [])]);
    loadingMore.current = false;
  };

  const add = (m) => setMsgs((p) => (p.some((x) => x.id === m.id) ? p : [{ ...m, fresh: true }, ...p]));

  async function sendText() {
    const body = text.trim();
    if (!body || !cid) return;
    setText('');
    const { data, error } = await supabase.from('messages').insert({ conversation_id: cid, sender_id: uid, kind: 'text', body }).select().single();
    if (error) { setText(body); return fail(error); }
    add(data);
  }

  async function sendMedia(m) {
    if (!cid) return;
    const tmp = {
      id: 'tmp_' + rid(), conversation_id: cid, sender_id: uid, kind: m.kind, media_url: m.uri,
      duration_ms: m.duration ? Math.round(m.duration) : null, created_at: new Date().toISOString(), pending: true, fresh: true,
    };
    setMsgs((p) => [tmp, ...p]);
    try {
      const url = await uploadFile(m, m.kind + 's');
      const thumb = m.kind === 'video' ? await videoThumb(m.uri) : null;
      const { data, error } = await supabase
        .from('messages')
        .insert({ conversation_id: cid, sender_id: uid, kind: m.kind, media_url: url, thumb_url: thumb, duration_ms: tmp.duration_ms })
        .select()
        .single();
      if (error) throw error;
      setMsgs((p) => p.map((x) => (x.id === tmp.id ? data : x)));
    } catch (e) {
      setMsgs((p) => p.filter((x) => x.id !== tmp.id));
      fail(e);
    }
  }

  async function sendSticker(st) {
    setSheet(null);
    const { data, error } = await supabase.from('messages').insert({ conversation_id: cid, sender_id: uid, kind: 'sticker', media_url: st.image_url }).select().single();
    if (error) return fail(error);
    add(data);
  }

  async function openStickers() {
    setSheet('stickers');
    const { data } = await supabase.from('stickers').select('*').eq('user_id', uid).order('created_at', { ascending: false });
    setStickers(data || []);
  }

  async function attach(k) {
    setSheet(null);
    if (k === 'sticker') return openStickers();
    const m = k === 'audio' ? await pickAudio() : await pickMedia(k === 'photo' ? { video: false } : k === 'video' ? { image: false } : { camera: true });
    if (!m) return;
    if (m.denied) return toast(t('err_cam'));
    sendMedia(m);
  }

  // ---------- rekam suara ----------
  useEffect(() => {
    if (!recOn) return undefined;
    const id = setInterval(() => setSecs(Math.floor((Date.now() - t0.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [recOn]);

  async function startRec() {
    try {
      const p = await AudioModule.requestRecordingPermissionsAsync();
      if (!p.granted) return toast(t('err_mic'));
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await rec.prepareToRecordAsync();
      rec.record();
      t0.current = Date.now();
      setSecs(0);
      setRecOn(true);
    } catch {
      toast(t('err_rec'));
    }
  }
  async function stopRec(send) {
    setRecOn(false);
    const ms = Date.now() - t0.current;
    try { await rec.stop(); } catch {}
    try { await setAudioModeAsync({ allowsRecording: false }); } catch {}
    const uri = rec.uri;
    if (send && uri && ms > 700) {
      const ext = extOf(uri, '');
      sendMedia({ uri, kind: 'audio', mime: ext === 'm4a' || ext === 'mp4' ? 'audio/mp4' : 'audio/' + ext, ext, duration: ms });
    }
  }

  // ---------- menu pesan ----------
  const openMenu = (m) => { if (!m.pending) { setMenuMsg(m); setSheet('menu'); } };
  const openMedia = (m, uri) => nav.navigate('MediaView', { uri, kind: m.kind });

  async function copyMsg() { await Clipboard.setStringAsync(menuMsg.body || ''); setSheet(null); toast(t('copied')); }
  async function saveSticker() {
    setSheet(null);
    const { error } = await supabase.from('stickers').insert({ user_id: uid, image_url: menuMsg.media_url, made_by: menuMsg.sender_id });
    toast(error ? (error.code === '23505' ? t('sticker_exists') : t('err_generic')) : t('sticker_saved'));
  }
  async function dlMsg() {
    setSheet(null);
    const u = await downloadMedia(menuMsg.media_url).catch(() => null);
    toast(u ? t('downloaded') : t('err_generic'));
  }
  async function delMsg() {
    setSheet(null);
    const { error } = await supabase.from('messages').delete().eq('id', menuMsg.id);
    if (error) return toast(t('err_generic'));
    setMsgs((p) => p.filter((x) => x.id !== menuMsg.id));
  }

  const online = isOnline(peer.last_seen);
  const status = peer.is_anonymous ? '' : seenText(peer.last_seen, t, s.lang);
  const titleNode = (
    <Tap onPress={() => nav.navigate('UserProfile', { id: other.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Avatar uri={peer.avatar_thumb} name={peer.display_name} size={38} online={online} />
      <View style={{ flexShrink: 1 }}>
        <T s={17} w="700" numberOfLines={1}>{peer.display_name}</T>
        {status ? <T s={12} c={online ? c.ok : c.sub} numberOfLines={1}>{status}</T> : null}
      </View>
    </Tap>
  );

  const mine = menuMsg && menuMsg.sender_id === uid;
  const barBtn = { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header titleNode={titleNode} onBack={embedded ? undefined : onBack} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <FlatList
          inverted
          data={msgs}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble m={item} mine={item.sender_id === uid} onLong={openMenu} onOpen={openMedia} />}
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={{ transform: [{ scaleY: -1 }], alignItems: 'center', paddingVertical: 60 }}>
              <T c={c.sub}>{t('chat_empty')}</T>
            </View>
          }
        />

        <View style={{ paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8), backgroundColor: c.bg, borderTopWidth: bw, borderColor: c.border }}>
          {recOn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 8 }}>
              <Dot size={12} />
              <T s={16} w="600" style={{ flex: 1 }}>{t('rec_going', { time: mmss(secs * 1000) })}</T>
              <Tap onPress={() => stopRec(false)} label={t('rec_cancel')} style={barBtn}>
                <Ionicons name="trash-outline" size={24} color={c.danger} />
              </Tap>
              <Tap onPress={() => stopRec(true)} label={t('send')} style={[barBtn, { backgroundColor: c.accent }]}>
                <Ionicons name="send" size={20} color={c.onAccent} />
              </Tap>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
              <Tap onPress={() => setSheet('attach')} label={t('attach')} style={barBtn}>
                <Ionicons name="add-circle-outline" size={28} color={c.sub} />
              </Tap>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                placeholder={t('msg_ph')}
                placeholderTextColor={c.sub}
                style={{
                  flex: 1, maxHeight: 120, minHeight: 44, borderRadius: r, borderWidth: comic ? 2 : bw, borderColor: c.border,
                  backgroundColor: c.surface, color: c.text, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontSize: 15,
                }}
              />
              <Tap onPress={openStickers} label={t('attach_sticker')} style={barBtn}>
                <Ionicons name="happy-outline" size={26} color={c.sub} />
              </Tap>
              {text.trim() ? (
                <Tap onPress={sendText} label={t('send')} style={[barBtn, { backgroundColor: c.accent }]}>
                  <Ionicons name="send" size={20} color={c.onAccent} />
                </Tap>
              ) : (
                <Tap onPress={startRec} label={t('rec_hint')} style={[barBtn, { backgroundColor: c.surface2 }]}>
                  <Ionicons name="mic" size={22} color={c.text} />
                </Tap>
              )}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      <Sheet open={sheet === 'attach'} onClose={() => setSheet(null)}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, paddingVertical: 8, justifyContent: 'center' }}>
          {ATTACH.map((a) => (
            <Tap key={a.k} onPress={() => attach(a.k)} style={{ alignItems: 'center', width: 78 }}>
              <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: a.color, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                <Ionicons name={a.icon} size={26} color="#fff" />
              </View>
              <T s={12} w="600">{t(a.label)}</T>
            </Tap>
          ))}
        </View>
      </Sheet>

      <Sheet open={sheet === 'stickers'} onClose={() => setSheet(null)} title={t('stickers_title')}>
        <FlatList
          data={[{ id: 'new' }, ...stickers]}
          numColumns={4}
          keyExtractor={(x) => x.id}
          style={{ maxHeight: 340 }}
          ListEmptyComponent={null}
          renderItem={({ item }) =>
            item.id === 'new' ? (
              <Tap onPress={() => { setSheet(null); nav.navigate('Stickers'); }} wrap={{ width: '25%', padding: 4 }}
                style={{ aspectRatio: 1, borderRadius: r, borderWidth: 2, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={28} color={c.sub} />
                <T s={11} c={c.sub}>{t('make_sticker')}</T>
              </Tap>
            ) : (
              <Tap onPress={() => sendSticker(item)} wrap={{ width: '25%', padding: 4 }} style={{ aspectRatio: 1 }}>
                <Image source={{ uri: item.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </Tap>
            )
          }
        />
      </Sheet>

      <Sheet open={sheet === 'menu'} onClose={() => setSheet(null)}>
        {menuMsg && menuMsg.kind === 'text' ? <Row icon="copy-outline" label={t('menu_copy')} onPress={copyMsg} last /> : null}
        {menuMsg && menuMsg.kind === 'sticker' && !mine ? <Row icon="bookmark-outline" label={t('menu_save_sticker')} onPress={saveSticker} last /> : null}
        {menuMsg && menuMsg.media_url && menuMsg.kind !== 'sticker' ? <Row icon="download-outline" label={t('menu_download')} onPress={dlMsg} last /> : null}
        {mine ? <Row icon="trash-outline" label={t('menu_delete')} danger onPress={delMsg} last /> : null}
      </Sheet>
    </View>
  );
}

export default function ChatRoomScreen({ route, navigation }) {
  const { cid, other } = route.params;
  return <ChatPane cid={cid} other={other} onBack={() => navigation.goBack()} />;
}
