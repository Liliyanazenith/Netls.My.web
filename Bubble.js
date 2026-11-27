import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import { useLocal } from '../lib/media';
import { clock, mmss } from '../lib/tools';
import { Hard } from './Card';
import T from './T';
import Tap from './Tap';

const KEY = { image: 'photo', video: 'video', audio: 'audio', sticker: 'sticker' };
const isHttp = (u) => /^https?:/.test(u || '');

// pemutar audio cuma dibikin pas pertama kali dipencet (hemat memori kalau banyak voice note)
function AudioLive({ uri, fg, bg, total }) {
  const player = useAudioPlayer(uri);
  const st = useAudioPlayerStatus(player);
  useEffect(() => { try { player.play(); } catch {} }, [player]);

  const dur = st.duration || (total ? total / 1000 : 0);
  const cur = st.currentTime || 0;
  const pct = dur ? Math.min(1, cur / dur) : 0;
  const toggle = () => {
    try {
      if (st.playing) player.pause();
      else {
        if (dur && cur >= dur - 0.2) player.seekTo(0);
        player.play();
      }
    } catch {}
  };
  return (
    <View style={{ width: 220, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 4 }}>
      <Tap onPress={toggle} label="putar" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={st.playing ? 'pause' : 'play'} size={20} color={bg} />
      </Tap>
      <View style={{ flex: 1 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: fg + '55' }}>
          <View style={{ width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: fg }} />
        </View>
        <T s={11} c={fg} style={{ marginTop: 4, opacity: 0.8 }}>{mmss((st.playing || cur ? cur : dur) * 1000)}</T>
      </View>
    </View>
  );
}

function AudioBox({ m, fg, bg, dl }) {
  const { t } = useSettings();
  const [src, setSrc] = useState(null);
  const press = async () => {
    let u = dl.local || (m.pending ? m.media_url : null);
    if (!u) u = await dl.download();
    if (u) setSrc(u);
  };
  if (src) return <AudioLive uri={src} fg={fg} bg={bg} total={m.duration_ms} />;
  const ready = !!dl.local || m.pending;
  return (
    <View style={{ width: 220, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 4 }}>
      <Tap onPress={press} label="putar" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}>
        {dl.busy ? <ActivityIndicator color={bg} size="small" /> : <Ionicons name={ready ? 'play' : 'download-outline'} size={20} color={bg} />}
      </Tap>
      <View style={{ flex: 1 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: fg + '55' }} />
        <T s={11} c={fg} style={{ marginTop: 4, opacity: 0.8 }}>{m.duration_ms ? mmss(m.duration_ms) : t('msg_audio')}</T>
      </View>
    </View>
  );
}

export default function Bubble({ m, mine, onLong, onOpen }) {
  const { c, r, anim, comic, bw } = useTheme();
  const { s } = useSettings();
  const url = isHttp(m.media_url) ? m.media_url : undefined;
  const dl = useLocal(url, !!(KEY[m.kind] && s.autoDl[KEY[m.kind]]));
  const pop = useRef(new Animated.Value(anim && m.fresh ? 0 : 1)).current;

  useEffect(() => {
    if (anim && m.fresh) Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 9 }).start();
  }, []);

  const bg = mine ? c.mine : c.other;
  const fg = mine ? c.onMine : c.onOther;
  const uri = dl.local || m.media_url;
  const sticker = m.kind === 'sticker';
  const radius = Math.max(r - 6, 6);
  const tc = sticker ? c.sub : fg;

  const time = (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 4, marginTop: 4, paddingHorizontal: sticker ? 0 : 4 }}>
      {m.pending ? <Ionicons name="time-outline" size={12} color={tc} /> : null}
      <T s={11} c={tc} style={{ opacity: 0.75 }}>{clock(m.created_at)}</T>
      {mine && !m.pending ? <Ionicons name={m.read_at ? 'checkmark-done' : 'checkmark'} size={14} color={m.read_at ? c.warm : tc} /> : null}
    </View>
  );

  let body;
  if (m.kind === 'text') {
    body = <T s={15} c={fg} style={{ lineHeight: 21, paddingHorizontal: 6, paddingTop: 2 }}>{m.body}</T>;
  } else if (m.kind === 'image') {
    body = (
      <Tap onPress={() => onOpen(m, uri)} onLongPress={() => onLong(m)} scale={0.98} buzz={false}>
        <Image source={{ uri }} style={{ width: 230, height: 230, borderRadius: radius, backgroundColor: c.surface2 }} />
      </Tap>
    );
  } else if (m.kind === 'video') {
    const go = async () => {
      if (dl.local || m.pending) return onOpen(m, dl.local || m.media_url);
      const u = await dl.download();
      if (u) onOpen(m, u);
    };
    body = (
      <Tap onPress={go} onLongPress={() => onLong(m)} scale={0.98} buzz={false}>
        <View style={{ width: 230, height: 160, borderRadius: radius, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
          {m.thumb_url ? <Image source={{ uri: m.thumb_url }} style={{ position: 'absolute', width: '100%', height: '100%' }} /> : null}
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
            {dl.busy ? <ActivityIndicator color="#fff" /> : <Ionicons name={dl.local || m.pending ? 'play' : 'download-outline'} size={26} color="#fff" />}
          </View>
          {m.duration_ms ? <T s={11} c="#fff" style={{ position: 'absolute', left: 8, bottom: 6 }}>{mmss(m.duration_ms)}</T> : null}
        </View>
      </Tap>
    );
  } else if (sticker) {
    body = (
      <Tap onPress={() => onLong(m)} scale={0.97} buzz={false}>
        <Image source={{ uri }} style={{ width: 150, height: 150 }} resizeMode="contain" />
      </Tap>
    );
  } else {
    body = <AudioBox m={m} fg={fg} bg={bg} dl={dl} />;
  }

  const motion = {
    opacity: pop,
    transform: [
      { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
      { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
    ],
  };

  if (sticker) {
    return (
      <Animated.View style={[{ alignSelf: mine ? 'flex-end' : 'flex-start', marginVertical: 3 }, motion]}>
        {body}
        {time}
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[{ maxWidth: '84%', alignSelf: mine ? 'flex-end' : 'flex-start', marginVertical: 3 }, motion]}>
      <Pressable onLongPress={() => onLong(m)}>
        <Hard r={r}>
          <View
            style={{
              backgroundColor: bg, borderRadius: r, borderBottomRightRadius: mine ? 5 : r, borderBottomLeftRadius: mine ? r : 5,
              borderWidth: comic ? 2.5 : mine ? 0 : bw, borderColor: c.border,
              padding: m.kind === 'text' ? 8 : 5, paddingHorizontal: m.kind === 'text' ? 10 : 5,
            }}
          >
            {body}
            {time}
          </View>
        </Hard>
      </Pressable>
    </Animated.View>
  );
}
