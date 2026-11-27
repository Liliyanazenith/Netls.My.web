import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { pickMedia, uploadFile, videoThumb } from '../lib/media';
import { toast } from '../lib/tools';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../context/ThemeContext';
import Btn from '../components/Btn';
import Chip from '../components/Chip';
import Header from '../components/Header';
import T from '../components/T';
import Tap from '../components/Tap';
import VideoBox from '../components/VideoBox';

const BG = ['#2F6BFF', '#E5384A', '#12A06E', '#F59E0B', '#EC4899', '#111827'];

// satu layar buat bikin status (teks/foto/video) dan kiriman profil (foto/video)
export default function Composer({ route, navigation }) {
  const mode = route.params && route.params.mode === 'post' ? 'post' : 'status';
  const { uid } = useAuth();
  const { t } = useSettings();
  const { c, r, bw } = useTheme();
  const [tab, setTab] = useState(mode === 'status' ? 'text' : 'media');
  const [text, setText] = useState('');
  const [bg, setBg] = useState(BG[0]);
  const [media, setMedia] = useState(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  async function choose(camera) {
    const m = await pickMedia({ camera, maxSec: 60 });
    if (!m) return;
    if (m.denied) return toast(t('err_cam'));
    setMedia(m);
  }

  const canSend = tab === 'text' ? !!text.trim() : !!media;

  async function send() {
    if (!canSend || busy) return;
    setBusy(true);
    try {
      let row;
      if (tab === 'text') {
        row = { user_id: uid, kind: 'text', body: text.trim(), bg };
      } else {
        const url = await uploadFile(media, mode === 'post' ? 'posts' : 'status');
        row = { user_id: uid, kind: media.kind, media_url: url, caption: caption.trim() || null };
        if (mode === 'status') row.duration_ms = media.duration ? Math.round(media.duration) : null;
        if (mode === 'post' && media.kind === 'video') row.thumb_url = await videoThumb(media.uri);
      }
      const { error } = await supabase.from(mode === 'post' ? 'posts' : 'statuses').insert(row);
      if (error) throw error;
      toast(t('posted'));
      navigation.goBack();
    } catch {
      toast(t('err_send'));
    }
    setBusy(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={mode === 'post' ? t('post_new') : t('status_new')} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 16 }}>
          {mode === 'status' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip icon="text" label={t('status_text')} on={tab === 'text'} onPress={() => setTab('text')} />
              <Chip icon="images" label={t('status_media')} on={tab === 'media'} onPress={() => setTab('media')} />
            </View>
          ) : null}

          {tab === 'text' ? (
            <>
              <View style={{ height: 280, borderRadius: r, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  multiline
                  maxLength={180}
                  placeholder={t('text_ph')}
                  placeholderTextColor="rgba(255,255,255,0.6)"
                  style={{ width: '100%', color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' }}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
                {BG.map((x) => (
                  <Tap key={x} onPress={() => setBg(x)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: x, borderWidth: bg === x ? 3 : 0, borderColor: c.text }} />
                ))}
              </View>
            </>
          ) : (
            <>
              {media ? (
                <View style={{ height: 340, borderRadius: r, overflow: 'hidden', backgroundColor: '#000' }}>
                  {media.kind === 'video' ? (
                    <VideoBox uri={media.uri} muted={false} loop controls fit="contain" style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <Image source={{ uri: media.uri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                  )}
                </View>
              ) : (
                <View style={{ height: 200, borderRadius: r, borderWidth: 2, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Ionicons name="images-outline" size={40} color={c.sub} />
                  <T c={c.sub}>{t('pick_media')}</T>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Btn label={t('from_gallery')} icon="image-outline" kind="soft" onPress={() => choose(false)} wrap={{ flex: 1 }} />
                <Btn label={t('from_camera')} icon="camera-outline" kind="soft" onPress={() => choose(true)} wrap={{ flex: 1 }} />
              </View>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                maxLength={200}
                placeholder={t('status_caption_ph')}
                placeholderTextColor={c.sub}
                style={{ height: 50, borderRadius: r, borderWidth: bw, borderColor: c.border, backgroundColor: c.surface, color: c.text, paddingHorizontal: 14, fontSize: 15 }}
              />
            </>
          )}
          <Btn label={t('send')} icon="send" onPress={send} busy={busy} disabled={!canSend} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
