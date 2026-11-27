import { useCallback, useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Directory, File, Paths } from 'expo-file-system';
import { supabase } from './supabase';
import { BUCKET, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';
import { hash, rid } from './tools';

const EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/3gpp': '3gp',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/m4a': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac',
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/3gpp': '3gp',
};
export const extOf = (name, mime) =>
  EXT[mime] || (String(name).split('?')[0].split('.').pop() || 'bin').toLowerCase().slice(0, 5);

// ambil foto/video dari galeri atau kamera
// hasil: null (batal) | { denied: true } | { uri, kind, mime, ext, duration }
export async function pickMedia({ image = true, video = true, edit = false, aspect, camera = false, maxSec = 60, quality = 0.8 } = {}) {
  if (camera) {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return { denied: true };
  }
  const opt = {
    mediaTypes: [image && 'images', video && 'videos'].filter(Boolean),
    allowsEditing: edit,
    aspect,
    quality,
    videoMaxDuration: maxSec,
  };
  const r = camera ? await ImagePicker.launchCameraAsync(opt) : await ImagePicker.launchImageLibraryAsync(opt);
  if (r.canceled || !r.assets || !r.assets.length) return null;
  const a = r.assets[0];
  const vid = a.type === 'video';
  const mime = a.mimeType || (vid ? 'video/mp4' : 'image/jpeg');
  return { uri: a.uri, kind: vid ? 'video' : 'image', mime, ext: extOf(a.uri, mime), duration: a.duration || 0 };
}

export async function pickAudio() {
  const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
  if (r.canceled || !r.assets || !r.assets.length) return null;
  const a = r.assets[0];
  const mime = a.mimeType || 'audio/mpeg';
  return { uri: a.uri, kind: 'audio', mime, ext: extOf(a.name || a.uri, mime), name: a.name || 'audio', duration: 0 };
}

// upload langsung dari file (ga dibaca ke memori), aman buat video gede
export async function uploadFile(m, folder) {
  const { data } = await supabase.auth.getSession();
  const ses = data.session;
  if (!ses) throw new Error('belum login');
  const path = `${ses.user.id}/${folder}/${rid()}.${m.ext}`;
  const res = await new File(m.uri).upload(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    httpMethod: 'POST',
    mimeType: m.mime,
    headers: {
      Authorization: `Bearer ${ses.access_token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': m.mime,
    },
  });
  if (res.status >= 300) throw new Error(`upload gagal (${res.status}) ${String(res.body).slice(0, 120)}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function videoThumb(uri) {
  try {
    const t = await VideoThumbnails.getThumbnailAsync(uri, { time: 300, quality: 0.6 });
    return await uploadFile({ uri: t.uri, mime: 'image/jpeg', ext: 'jpg' }, 'thumbs');
  } catch {
    return null;
  }
}

// ---------- unduhan lokal ----------
const dir = () => new Directory(Paths.document, 'netls');

export function localFile(url) {
  const ext = (String(url).split('?')[0].split('.').pop() || 'bin').slice(0, 5);
  return new File(dir(), hash(url) + '.' + ext);
}
export function isDownloaded(url) {
  try { return localFile(url).exists; } catch { return false; }
}
export async function downloadMedia(url) {
  const f = localFile(url);
  if (f.exists) return f.uri;
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const out = await File.downloadFileAsync(url, f);
  return out.uri;
}
export function downloadsSize() {
  try { const d = dir(); return d.exists ? d.size || 0 : 0; } catch { return 0; }
}
export function clearDownloads() {
  try { const d = dir(); if (d.exists) d.delete(); } catch {}
  try {
    new Directory(Paths.cache).list().forEach((x) => { try { x.delete(); } catch {} });
  } catch {}
}

// auto = true → otomatis diunduh pas bubble muncul
export function useLocal(url, auto) {
  const [local, setLocal] = useState(() => (url && isDownloaded(url) ? localFile(url).uri : null));
  const [busy, setBusy] = useState(false);

  const download = useCallback(async () => {
    if (!url) return null;
    setBusy(true);
    try {
      const u = await downloadMedia(url);
      setLocal(u);
      return u;
    } catch {
      return null;
    } finally {
      setBusy(false);
    }
  }, [url]);

  useEffect(() => {
    if (auto && url && !local) download();
    // sengaja cuma ngikutin auto & url
  }, [auto, url]);

  return { local, busy, download };
}
