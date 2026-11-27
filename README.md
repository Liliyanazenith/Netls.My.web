# Netls

Apk chat ala WhatsApp, dibikin pakai **React Native (Expo SDK 58)** dengan backend **Supabase**
(login, database, realtime, penyimpanan file).

## Isinya

- Daftar / masuk. Tanggal lahir (hari, bulan, tahun) **wajib** diisi pas daftar (minimal 13 tahun).
- 4 tab: **Chat** (sekalian cari teman + notifikasi), **Status**, **Info**, **Profil**.
- Chat 1-1 realtime: teks, foto, video, audio, rekam suara, stiker. Centang terkirim/dibaca.
- Stiker bikinan sendiri dari foto galeri. Penerima bisa simpan stikernya.
- Unduh otomatis (foto, video, audio, stiker) bisa diatur satu-satu.
- Status foto / video / teks, ilang sendiri setelah 24 jam, ada daftar yang udah liat.
- Tab Info pakai banner gambar (judul NETLS + tab "Info APK") dan panel hitam: versi sekarang vs versi terbaru,
  kabar dari dev, email dev (websitescarlett@gmail.com).
- Panel dev (khusus akun dev): tulis / edit / hapus kabar, atur versi terbaru + link update, mode perawatan, statistik.
  Kabar baru otomatis jadi notifikasi + titik merah di semua user.
- Profil ala Instagram: banner, foto profil (boleh video), statistik, grid kiriman.
  Edit profil ala WhatsApp.
- Profil orang lain cuma nampilin info yang boleh publik (nama, tanggal lahir, wilayah, bio, online),
  diatur di server lewat view `public_profiles`, jadi ga bisa diakalin dari app.
- Pengaturan: mode Android / iPhone / Desktop, musik latar (3 lagu bawaan atau lagu dari HP),
  aksesibilitas, mode satu tangan, dark / light, tampilan Komik / Bawaan, bahasa + wilayah,
  akun Public / Private / Anonim, chat cuma teman / semua orang, ganti akun, keluar,
  mode proxy (jangan ganggu), suara notifikasi, hapus cache / data, tentang apk.

## Struktur folder

```
netls/
├─ assets
│  ├─ music
│  │  ├─ malam.wav
│  │  ├─ santai.wav
│  │  └─ semangat.wav
│  ├─ sounds
│  │  ├─ ding.wav
│  │  ├─ kring.wav
│  │  └─ pop.wav
│  ├─ adaptive-icon.png
│  ├─ icon.png
│  ├─ info-banner.jpg  ← banner tab Info (dari gambar kiriman kamu)
│  ├─ notif-icon.png
│  └─ splash-icon.png
├─ src
│  ├─ components
│  │  ├─ Avatar.js
│  │  ├─ Btn.js
│  │  ├─ Bubble.js  ← gelembung chat (teks, foto, video, audio, stiker)
│  │  ├─ Card.js
│  │  ├─ Chip.js
│  │  ├─ DatePick.js
│  │  ├─ Dot.js
│  │  ├─ Empty.js
│  │  ├─ FadeIn.js
│  │  ├─ Field.js
│  │  ├─ Header.js
│  │  ├─ Logo.js
│  │  ├─ PostGrid.js
│  │  ├─ ProfileHeader.js  ← header profil + banner parallax
│  │  ├─ Rows.js
│  │  ├─ Sheet.js  ← bottom sheet
│  │  ├─ T.js
│  │  ├─ TabBar.js  ← tab bawah / menu samping (desktop)
│  │  ├─ Tap.js
│  │  └─ VideoBox.js
│  ├─ context
│  │  ├─ AuthContext.js  ← login, profil, ganti akun, status dev
│  │  ├─ LiveContext.js  ← realtime, titik merah, notifikasi, online
│  │  ├─ MusicContext.js  ← musik latar
│  │  ├─ SettingsContext.js  ← semua pengaturan lokal
│  │  └─ ThemeContext.js  ← dark/light, mode komik, mode perangkat, aksesibilitas
│  ├─ lib
│  │  ├─ haptic.js  ← getar tipis pas ditekan
│  │  ├─ i18n.js  ← semua teks (Indonesia gaul + English)
│  │  ├─ media.js  ← pilih/upload/unduh foto, video, audio
│  │  ├─ notify.js  ← channel + suara notifikasi
│  │  ├─ regions.js  ← daftar wilayah (ada Irlandia)
│  │  ├─ supabase.js  ← koneksi Supabase
│  │  └─ tools.js  ← helper (tanggal, toast, dialog, dll)
│  ├─ navigation
│  │  ├─ MainTabs.js  ← 4 tab utama
│  │  └─ Root.js  ← daftar layar + tema navigasi
│  ├─ screens
│  │  ├─ ChatRoom.js  ← isi obrolan, rekam suara, lampiran, stiker
│  │  ├─ Composer.js  ← bikin status / kiriman
│  │  ├─ Dev.js  ← panel dev
│  │  ├─ EditProfile.js  ← edit profil ala WhatsApp
│  │  ├─ Home.js  ← tab Chat + cari teman + notif
│  │  ├─ Info.js  ← tab Info: banner gambar + panel hitam (versi, kabar, kontak dev)
│  │  ├─ Login.js
│  │  ├─ Maintenance.js
│  │  ├─ MediaView.js
│  │  ├─ Notifs.js
│  │  ├─ Profile.js  ← tab Profil ala Instagram
│  │  ├─ Register.js
│  │  ├─ Search.js
│  │  ├─ Settings.js  ← pengaturan + 8 halaman
│  │  ├─ Status.js  ← tab Status
│  │  ├─ StatusViewer.js  ← penampil status
│  │  ├─ Stickers.js  ← bikin & kelola stiker
│  │  └─ UserProfile.js  ← profil orang lain (cuma info publik)
│  └─ config.js  ← URL + key Supabase (udah keisi project kamu)
├─ supabase
│  └─ schema.sql  ← tabel, keamanan (RLS), view profil publik, RPC, storage
├─ tools
│  └─ make-assets.py  ← bikin ulang ikon, suara notif, musik latar
├─ .gitignore
├─ .npmrc
├─ App.js  ← pembungkus app: provider, splash, mode satu tangan
├─ README.md
├─ app.json  ← konfigurasi app (nama, izin, plugin, ikon)
├─ eas.json  ← profil build (preview = APK)
├─ index.js  ← titik masuk Expo
├─ package.json
└─ setup.sh  ← install paket + samain versi sama Expo SDK
```

## Cara jalanin (semuanya bisa dari HP)

**1. Siapin database di Supabase (sekali aja)**

`src/config.js` udah keisi project Supabase kamu. Tinggal:
1. Buka project-nya di supabase.com → **SQL Editor** → New query.
2. Paste isi `supabase/schema.sql` → **Run**.
3. Opsional, **Authentication → Sign In / Providers → Email**: matiin "Confirm email" biar bisa langsung coba tanpa verifikasi.

Mau ganti project? Edit 2 baris di `src/config.js` (pakai URL project, tanpa `/rest/v1/`, dan publishable / anon key).

**2. Di GitHub Codespaces (terminal)**
```bash
unzip netls.zip && cd netls
node -v          # harus 22.13 ke atas. kalau kurang: nvm install 22 && nvm use 22
bash setup.sh    # install paket + samain versi sama Expo SDK
```

**3. Build APK (di server Expo, ga butuh Android Studio)**
```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```
Pertama kali bakal ditanya bikin project EAS, jawab `Y`. Tunggu beres, link download APK muncul di terminal
(dan di expo.dev → Builds). Buka link-nya dari HP, terus install.

**4. Jadi dev**

Daftar di app pakai email `websitescarlett@gmail.com` dan pastiin email-nya terverifikasi.
Habis itu di tab Info muncul tombol **Panel dev**.

## Catatan penting

- Kode ini udah dicek sintaks dan import-nya, tapi **belum sempat dijalanin di HP / emulator**.
  Kalau ada error pas build atau pas dibuka, kirim lognya biar gampang dibenerin.
- Banner Info ada di `assets/info-banner.jpg`. Gambarnya udah diperpanjang di atas (biar judul NETLS ga ketutup
  status bar) dan di bawah (biar panel hitam nutup semua layar). Kalau mau ganti gambar, sesuaiin angka `IMG`
  di `src/screens/Info.js` (posisi judul, atas panel, tepi kiri/kanan panel).
- Notifikasi jalan pas app kebuka atau baru ditinggal. Kalau app ketutup total, butuh FCM + server push
  (belum dipasang).
- Bucket `media` bersifat public (nama file acak). Kalau mau lebih ketat, ganti ke signed URL.
- Mode Desktop: menu pindah ke samping, dan kalau layar cukup lebar (HP dimiringin) chat tampil dua panel.
- Mode Satu Tangan: seluruh app dikecilin dan ditempel ke pojok bawah (kiri / kanan).
- "Ireland" di daftar permintaan dianggap sebagai salah satu pilihan wilayah.
- Versi paket di `package.json` ditulis `latest` dulu, lalu `setup.sh` mengunci ke versi yang cocok sama Expo SDK 58.

## Kalau ada masalah

- `Network request failed` / ga bisa login → URL atau key di `src/config.js` salah.
- Upload foto / video gagal (403) → `schema.sql` belum dijalankan sampai habis.
- Chat ga masuk realtime → cek di Supabase: Database → Publications → `supabase_realtime` harus ada tabel `messages`.
- Daftar gagal "Database error saving new user" → tanggal lahir kosong atau umur di bawah 13.
