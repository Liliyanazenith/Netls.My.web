import { Alert, Linking, Platform, ToastAndroid } from 'react-native';
import { DEV_EMAIL } from '../config';

export const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function hash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function toast(msg) {
  if (Platform.OS === 'android') ToastAndroid.show(String(msg), ToastAndroid.SHORT);
  else Alert.alert(String(msg));
}

export function ask({ title, msg, ok, cancel, onOk, onCancel, danger = true }) {
  Alert.alert(
    title,
    msg,
    [
      { text: cancel, style: 'cancel', onPress: onCancel },
      { text: ok, style: danger ? 'destructive' : 'default', onPress: onOk },
    ],
    { cancelable: true, onDismiss: onCancel }
  );
}

const pad = (n) => String(n).padStart(2, '0');

export const clock = (iso) => {
  const d = new Date(iso);
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};
export const mmss = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return Math.floor(s / 60) + ':' + pad(s % 60);
};

export const BULAN = {
  id: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const bln = (lang) => BULAN[lang === 'en' ? 'en' : 'id'];

// 'YYYY-MM-DD' dipecah manual, biar ga geser gara-gara timezone
export function parseYMD(s) {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return { y, m, d };
}
export const ymd = ({ d, m, y }) => `${y}-${pad(m)}-${pad(d)}`;
export function dateLong(s, lang = 'id') {
  const { y, m, d } = parseYMD(s);
  return `${d} ${bln(lang)[m - 1]} ${y}`;
}
export function ageOf(s) {
  const { y, m, d } = parseYMD(s);
  const n = new Date();
  let a = n.getFullYear() - y;
  if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--;
  return a;
}
export function validYMD({ d, m, y }) {
  if (!d || !m || !y) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d && dt <= new Date();
}

export function ago(iso, t, lang = 'id') {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return t('just_now');
  if (s < 3600) return t('min_ago', { n: Math.floor(s / 60) });
  if (s < 86400) return t('hour_ago', { n: Math.floor(s / 3600) });
  if (s < 172800) return t('yesterday');
  const d = new Date(iso);
  return `${d.getDate()} ${bln(lang)[d.getMonth()].slice(0, 3)}`;
}
export const isOnline = (iso) => !!iso && Date.now() - new Date(iso).getTime() < 90000;
export function seenText(iso, t, lang) {
  if (!iso) return '';
  return isOnline(iso) ? t('online') : t('last_seen', { when: ago(iso, t, lang) });
}

export function bytes(n) {
  if (!n) return '0 KB';
  if (n < 1048576) return Math.max(1, Math.round(n / 1024)) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}

export function cmpVer(a, b) {
  const x = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const y = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

// buang karakter yang bikin filter PostgREST error
export const cleanQ = (q) => q.replace(/[%,()*\\]/g, ' ').trim();

export const mailDev = (subject = 'Netls') =>
  Linking.openURL(`mailto:${DEV_EMAIL}?subject=${encodeURIComponent(subject)}`).catch(() => {});
