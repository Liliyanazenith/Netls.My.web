import React from 'react';
import { useVideoPlayer, VideoView } from 'expo-video';

// pemutar video simpel (muted + loop buat banner/foto profil, ada kontrol buat penampil)
export default function VideoBox({ uri, style, loop = true, muted = true, play = true, controls = false, fit = 'cover' }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = loop;
    p.muted = muted;
    if (play) p.play();
  });
  return <VideoView player={player} style={style} contentFit={fit} nativeControls={controls} />;
}
