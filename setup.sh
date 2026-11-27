#!/usr/bin/env bash
# jalanin sekali aja habis unzip:  bash setup.sh
set -e

echo "==> install paket"
npm install

echo "==> samain versi sama Expo SDK"
npx expo install --fix

echo "==> kunci versi paket expo (biar ga 'latest' lagi)"
npx expo install \
  @expo/vector-icons @react-native-async-storage/async-storage \
  expo-audio expo-clipboard expo-document-picker expo-file-system expo-haptics \
  expo-image-picker expo-notifications expo-splash-screen expo-status-bar \
  expo-video expo-video-thumbnails react-native-safe-area-context react-native-screens

echo "==> beres. lanjut: isi src/config.js terus build APK (liat README)"
