import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const FILES = { ding: 'ding.wav', pop: 'pop.wav', kring: 'kring.wav' };
export const SOUND_KEYS = ['ding', 'pop', 'kring', 'default', 'silent'];

// channel Android ga bisa diganti suaranya setelah dibuat,
// jadi dibikin satu channel buat tiap kombinasi suara + getar
const chId = (sound, vib) => `pesan_${sound}_${vib ? 'v' : 'n'}`;

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {}

export async function setupNotifs() {
  try {
    if (Platform.OS === 'android') {
      for (const sound of SOUND_KEYS) {
        for (const vib of [true, false]) {
          await Notifications.setNotificationChannelAsync(chId(sound, vib), {
            name: `Pesan - ${sound}${vib ? ' + getar' : ''}`,
            importance: sound === 'silent' ? Notifications.AndroidImportance.LOW : Notifications.AndroidImportance.HIGH,
            sound: sound === 'silent' ? null : FILES[sound] || 'default',
            enableVibrate: vib,
            vibrationPattern: vib ? [0, 220, 120, 220] : undefined,
            lightColor: '#2F6BFF',
          });
        }
      }
    }
    await Notifications.requestPermissionsAsync();
  } catch {}
}

export async function pushLocal({ title, body, sound = 'ding', vibrate = true }) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: sound !== 'silent' },
      trigger: Platform.OS === 'android' ? { channelId: chId(sound, vibrate) } : null,
    });
  } catch {}
}
