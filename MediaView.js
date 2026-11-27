import React from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettings } from '../context/SettingsContext';
import Tap from '../components/Tap';
import VideoBox from '../components/VideoBox';

// penampil foto/video layar penuh
export default function MediaView({ route, navigation }) {
  const { uri, kind } = route.params;
  const { t } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {kind === 'video' ? (
        <VideoBox uri={uri} muted={false} loop={false} controls fit="contain" style={{ flex: 1 }} />
      ) : (
        <Image source={{ uri }} style={{ flex: 1 }} resizeMode="contain" />
      )}
      <Tap
        onPress={() => navigation.goBack()}
        label={t('close')}
        style={{ position: 'absolute', top: insets.top + 8, left: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="close" size={26} color="#fff" />
      </Tap>
    </View>
  );
}
