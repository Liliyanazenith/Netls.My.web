-- =====================================================================
-- NETLS - schema Supabase
-- Cara pakai: Supabase > SQL Editor > New query > paste semua > Run
-- Script ini aman dijalanin ulang (pake "if not exists" / "or replace").
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- profil user (1 baris per akun)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  username      text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name  text not null check (char_length(display_name) between 1 and 40),
  bio           text not null default '' check (char_length(bio) <= 160),
  birth_date    date not null,                       -- wajib diisi pas daftar
  region        text not null default 'ID',
  language      text not null default 'id',
  avatar_url    text,
  avatar_type   text not null default 'image' check (avatar_type in ('image','video')),
  avatar_thumb  text,                                -- gambar kecil (buat daftar chat), kalau avatar video isinya screenshot
  banner_url    text,
  banner_type   text not null default 'image' check (banner_type in ('image','video')),
  is_private    boolean not null default false,      -- akun private
  is_anonymous  boolean not null default false,      -- mode anonim
  chat_scope    text not null default 'all' check (chat_scope in ('all','friends')),
  show_birth    boolean not null default true,       -- info yang boleh tampil ke publik
  show_region   boolean not null default true,
  show_bio      boolean not null default true,
  hide_online   boolean not null default false,
  last_seen     timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create table if not exists public.friendships (
  id         uuid primary key default gen_random_uuid(),
  requester  uuid not null references public.profiles(id) on delete cascade,
  addressee  uuid not null references public.profiles(id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
-- satu pasangan cuma boleh punya satu baris (arah mana aja)
create unique index if not exists friendships_pair
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  user_a     uuid not null references public.profiles(id) on delete cascade,
  user_b     uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.profiles(id) on delete cascade,
  kind            text not null default 'text' check (kind in ('text','image','video','audio','sticker')),
  body            text check (char_length(body) <= 4000),
  media_url       text,
  thumb_url       text,
  duration_ms     int,
  created_at      timestamptz not null default now(),
  read_at         timestamptz
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at desc);
create index if not exists messages_unread_idx on public.messages (conversation_id) where read_at is null;

create table if not exists public.statuses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        text not null check (kind in ('text','image','video')),
  media_url   text,
  body        text,
  bg          text,
  caption     text,
  duration_ms int,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '24 hours')
);
create index if not exists statuses_user_idx on public.statuses (user_id, created_at);

create table if not exists public.status_views (
  status_id uuid not null references public.statuses(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (status_id, viewer_id)
);

create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('image','video')),
  media_url  text not null,
  thumb_url  text,
  caption    text,
  created_at timestamptz not null default now()
);
create index if not exists posts_user_idx on public.posts (user_id, created_at desc);

create table if not exists public.stickers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  image_url  text not null,
  made_by    uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, image_url)
);

-- kabar / update dari dev (tampil di tab Info)
create table if not exists public.app_info (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'info' check (kind in ('info','update','promo')),
  title      text not null,
  body       text not null default '',
  version    text,
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);

-- setelan app yang bisa diubah dev (versi terbaru, mode perawatan, dll)
create table if not exists public.app_config (
  key   text primary key,
  value text not null default ''
);

-- ---------------------------------------------------------------------
-- 2. FUNGSI BANTU
-- ---------------------------------------------------------------------

-- dev = akun yang email-nya websitescarlett@gmail.com DAN udah terverifikasi
create or replace function public.is_dev() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and lower(u.email) = 'websitescarlett@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function public.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create or replace function public.in_conversation(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    where c.id = cid and auth.uid() in (c.user_a, c.user_b)
  );
$$;

-- boleh kirim pesan? (cek pengaturan "chat hanya teman / semua orang" milik lawan bicara)
create or replace function public.chat_allowed(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.conversations c
    join public.profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
    where c.id = cid
      and auth.uid() in (c.user_a, c.user_b)
      and (o.chat_scope = 'all' or public.is_friend(auth.uid(), o.id))
  );
$$;

-- boleh liat kiriman profil orang ini?
create or replace function public.can_view_content(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or exists (
    select 1 from public.profiles p
    where p.id = owner
      and not p.is_anonymous
      and (not p.is_private or public.is_friend(auth.uid(), p.id))
  );
$$;

-- ---------------------------------------------------------------------
-- 3. VIEW PROFIL PUBLIK
--    Semua layar yang nampilin profil ORANG LAIN baca dari sini, jadi
--    yang kebuka cuma info yang boleh publik:
--      - anonim  : cuma "Anonim", tanpa foto & info
--      - private : cuma nama + foto kalau belum temenan
--      - public  : info sesuai toggle (tanggal lahir, wilayah, bio, online)
--    (view ini sengaja jalan sebagai owner supaya bisa baca tabel profiles)
-- ---------------------------------------------------------------------
create or replace view public.public_profiles as
select
  x.id,
  case when x.anon then 'Anonim' else x.display_name end                                  as display_name,
  case when x.anon then 'anon_' || substr(md5(x.id::text), 1, 6) else x.username end       as username,
  case when x.anon then null else x.avatar_url end                                        as avatar_url,
  case when x.anon then 'image' else x.avatar_type end                                    as avatar_type,
  case when x.anon then null else x.avatar_thumb end                                      as avatar_thumb,
  case when x.can_see then x.banner_url end                                               as banner_url,
  case when x.can_see then x.banner_type end                                              as banner_type,
  case when x.can_see and x.show_bio then x.bio end                                       as bio,
  case when x.can_see and x.show_birth then x.birth_date end                              as birth_date,
  case when x.can_see and x.show_region then x.region end                                 as region,
  case when x.can_see and not x.hide_online then x.last_seen end                          as last_seen,
  x.is_private,
  x.is_anonymous,
  x.chat_scope,
  x.created_at,
  public.is_friend(auth.uid(), x.id)                                                      as is_friend,
  x.can_see                                                                               as can_view
from (
  select p.*,
    (p.is_anonymous and p.id <> auth.uid()) as anon,
    (p.id = auth.uid() or (not p.is_anonymous and (not p.is_private or public.is_friend(auth.uid(), p.id)))) as can_see
  from public.profiles p
) x;

revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------
-- 4. RPC (dipanggil dari app)
-- ---------------------------------------------------------------------

-- cek username kosong (dipanggil pas daftar, sebelum login)
create or replace function public.username_free(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where username = lower(u));
$$;
grant execute on function public.username_free(text) to anon, authenticated;

-- mulai (atau buka lagi) obrolan 1-1
create or replace function public.start_chat(other_user uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a uuid;
  b uuid;
  cid uuid;
  scope text;
begin
  if me is null or other_user is null or me = other_user then
    raise exception 'obrolan ga valid';
  end if;
  a := least(me, other_user);
  b := greatest(me, other_user);

  select id into cid from public.conversations where user_a = a and user_b = b;
  if cid is not null then return cid; end if;

  select chat_scope into scope from public.profiles where id = other_user;
  if scope is null then raise exception 'akun ga ketemu'; end if;
  if scope = 'friends' and not public.is_friend(me, other_user) then
    raise exception 'dia cuma nerima chat dari teman';
  end if;

  insert into public.conversations (user_a, user_b) values (a, b) returning id into cid;
  return cid;
end $$;

-- tandai pesan lawan bicara udah dibaca
create or replace function public.mark_read(cid uuid) returns void
language sql security definer set search_path = public as $$
  update public.messages
     set read_at = now()
   where conversation_id = cid
     and sender_id <> auth.uid()
     and read_at is null
     and public.in_conversation(cid);
$$;

-- daftar obrolan + pesan terakhir + jumlah belum dibaca
create or replace function public.my_chats()
returns table (
  conversation_id uuid, other_id uuid, other_name text, other_username text, other_avatar text,
  other_last_seen timestamptz, is_anonymous boolean,
  last_kind text, last_body text, last_at timestamptz, last_sender uuid, unread int
)
language sql stable security definer set search_path = public as $$
  select c.id, o.id, o.display_name, o.username, o.avatar_thumb,
         o.last_seen, o.is_anonymous,
         m.kind, m.body, m.created_at, m.sender_id,
         (select count(*)::int from public.messages x
           where x.conversation_id = c.id and x.sender_id <> auth.uid() and x.read_at is null)
  from public.conversations c
  join public.public_profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  join lateral (
    select kind, body, created_at, sender_id
    from public.messages where conversation_id = c.id
    order by created_at desc limit 1
  ) m on true
  where auth.uid() in (c.user_a, c.user_b)
  order by m.created_at desc;
$$;

-- statistik buat panel dev
create or replace function public.dev_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dev() then raise exception 'khusus dev'; end if;
  return json_build_object(
    'users',    (select count(*) from public.profiles),
    'messages', (select count(*) from public.messages),
    'statuses', (select count(*) from public.statuses where expires_at > now()),
    'posts',    (select count(*) from public.posts)
  );
end $$;

-- ---------------------------------------------------------------------
-- 5. PROFIL OTOMATIS PAS DAFTAR
--    data (username, nama, tanggal lahir, wilayah) dikirim app lewat metadata signUp
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  b date;
begin
  b := (m->>'birth_date')::date;
  if b is null then raise exception 'tanggal lahir wajib diisi'; end if;
  if b > (current_date - interval '13 years') then raise exception 'umur minimal 13 tahun'; end if;

  insert into public.profiles (id, username, display_name, birth_date, region, language)
  values (new.id, lower(m->>'username'), m->>'display_name', b,
          coalesce(m->>'region', 'ID'), coalesce(m->>'language', 'id'));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 6. KEAMANAN (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.friendships   enable row level security;
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;
alter table public.statuses      enable row level security;
alter table public.status_views  enable row level security;
alter table public.posts         enable row level security;
alter table public.stickers      enable row level security;
alter table public.app_info      enable row level security;
alter table public.app_config    enable row level security;

-- profil: tabel aslinya cuma kebuka buat pemiliknya. orang lain lewat view public_profiles
drop policy if exists "profil sendiri: baca" on public.profiles;
create policy "profil sendiri: baca" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "profil sendiri: ubah" on public.profiles;
create policy "profil sendiri: ubah" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- pertemanan
drop policy if exists "teman: liat punya sendiri" on public.friendships;
create policy "teman: liat punya sendiri" on public.friendships for select to authenticated
  using (auth.uid() in (requester, addressee));
drop policy if exists "teman: kirim permintaan" on public.friendships;
create policy "teman: kirim permintaan" on public.friendships for insert to authenticated
  with check (auth.uid() = requester and status = 'pending' and requester <> addressee);
drop policy if exists "teman: terima permintaan" on public.friendships;
create policy "teman: terima permintaan" on public.friendships for update to authenticated
  using (auth.uid() = addressee) with check (auth.uid() = addressee and status = 'accepted');
drop policy if exists "teman: batal / putus" on public.friendships;
create policy "teman: batal / putus" on public.friendships for delete to authenticated
  using (auth.uid() in (requester, addressee));

-- obrolan dibuat lewat RPC start_chat, jadi cuma perlu izin baca
drop policy if exists "obrolan: liat punya sendiri" on public.conversations;
create policy "obrolan: liat punya sendiri" on public.conversations for select to authenticated
  using (auth.uid() in (user_a, user_b));

-- pesan
drop policy if exists "pesan: baca" on public.messages;
create policy "pesan: baca" on public.messages for select to authenticated
  using (public.in_conversation(conversation_id));
drop policy if exists "pesan: kirim" on public.messages;
create policy "pesan: kirim" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.in_conversation(conversation_id) and public.chat_allowed(conversation_id));
drop policy if exists "pesan: hapus punya sendiri" on public.messages;
create policy "pesan: hapus punya sendiri" on public.messages for delete to authenticated
  using (sender_id = auth.uid());

-- status: kebuka buat diri sendiri + teman, selama belum lewat 24 jam
drop policy if exists "status: baca" on public.statuses;
create policy "status: baca" on public.statuses for select to authenticated
  using (expires_at > now() and (user_id = auth.uid() or public.is_friend(auth.uid(), user_id)));
drop policy if exists "status: bikin" on public.statuses;
create policy "status: bikin" on public.statuses for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "status: hapus" on public.statuses;
create policy "status: hapus" on public.statuses for delete to authenticated using (user_id = auth.uid());

drop policy if exists "dilihat: catat" on public.status_views;
create policy "dilihat: catat" on public.status_views for insert to authenticated with check (viewer_id = auth.uid());
drop policy if exists "dilihat: baca" on public.status_views;
create policy "dilihat: baca" on public.status_views for select to authenticated
  using (viewer_id = auth.uid()
         or exists (select 1 from public.statuses s where s.id = status_id and s.user_id = auth.uid()));

-- kiriman profil
drop policy if exists "kiriman: baca" on public.posts;
create policy "kiriman: baca" on public.posts for select to authenticated using (public.can_view_content(user_id));
drop policy if exists "kiriman: bikin" on public.posts;
create policy "kiriman: bikin" on public.posts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "kiriman: hapus" on public.posts;
create policy "kiriman: hapus" on public.posts for delete to authenticated using (user_id = auth.uid());

-- stiker
drop policy if exists "stiker: kelola punya sendiri" on public.stickers;
create policy "stiker: kelola punya sendiri" on public.stickers for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- kabar & setelan app: semua user bisa baca, cuma dev yang bisa ubah
drop policy if exists "info: baca" on public.app_info;
create policy "info: baca" on public.app_info for select to authenticated using (true);
drop policy if exists "info: dev ubah" on public.app_info;
create policy "info: dev ubah" on public.app_info for all to authenticated
  using (public.is_dev()) with check (public.is_dev());

drop policy if exists "config: baca" on public.app_config;
create policy "config: baca" on public.app_config for select to authenticated using (true);
drop policy if exists "config: dev ubah" on public.app_config;
create policy "config: dev ubah" on public.app_config for all to authenticated
  using (public.is_dev()) with check (public.is_dev());

-- ---------------------------------------------------------------------
-- 7. DATA AWAL
-- ---------------------------------------------------------------------
insert into public.app_config (key, value) values
  ('latest_version',  '1.0.0'),
  ('download_url',    ''),
  ('maintenance',     'off'),
  ('maintenance_msg', 'Lagi diberesin bentar ya. Balik lagi nanti!'),
  ('about',           'Netls: ngobrol, bagi status, dan cari temen baru.')
on conflict (key) do nothing;

insert into public.app_info (kind, title, body, version)
select 'info', 'Selamat datang di Netls', 'Makasih udah gabung! Kabar update dari dev bakal muncul di sini.', '1.0.0'
where not exists (select 1 from public.app_info);

-- ---------------------------------------------------------------------
-- 8. REALTIME (biar chat, status teman, dan kabar dev masuk langsung)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['messages', 'friendships', 'app_info', 'app_config'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 9. STORAGE (foto, video, audio, stiker)
--    bucket "media" dibikin public biar gampang diputer. nama file acak, tapi
--    ini bukan penyimpanan privat banget. kalau mau lebih ketat, pake signed URL.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "media: upload ke folder sendiri" on storage.objects;
create policy "media: upload ke folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media: hapus punya sendiri" on storage.objects;
create policy "media: hapus punya sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media: bisa diliat" on storage.objects;
create policy "media: bisa diliat" on storage.objects for select using (bucket_id = 'media');
