import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Tap from './Tap';

// grid 3 kolom ala Instagram. ukuran ngikut lebar wadahnya (biar aman di mode desktop)
export default function PostGrid({ posts, onOpen, onLong }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const gap = 2;
  const size = w ? Math.floor((w - gap * 2) / 3) : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {size
        ? posts.map((p) => (
            <Tap key={p.id} onPress={() => onOpen(p)} onLongPress={onLong ? () => onLong(p) : undefined} scale={0.97} buzz={false}>
              <View style={{ width: size, height: size, backgroundColor: c.surface2 }}>
                {p.kind === 'video' ? (
                  p.thumb_url ? <Image source={{ uri: p.thumb_url }} style={{ width: size, height: size }} /> : <View style={{ flex: 1, backgroundColor: '#000' }} />
                ) : (
                  <Image source={{ uri: p.media_url }} style={{ width: size, height: size }} />
                )}
                {p.kind === 'video' ? <Ionicons name="videocam" size={18} color="#fff" style={{ position: 'absolute', right: 6, top: 6 }} /> : null}
              </View>
            </Tap>
          ))
        : null}
    </View>
  );
}
