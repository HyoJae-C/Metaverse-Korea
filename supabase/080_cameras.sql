-- 080: cameras (Yozi 2026-11-30). Three kinds, sold at the camera corner of
-- Teheran Appliance Mart:
--   disp   a disposable camera with 10 shots inside; when it is used up the
--          whole camera goes to the counter to be developed
--   insta  meMODUry Insta, an instant camera: a pack of film is 5 shots and
--          each photo comes out at once
--   pro    meMODUry Pro, a film camera: a roll is 15 shots, developed at the
--          counter
-- Developing takes a day (camera_settings 'dev_hours'). An album holds 100
-- photos. The pictures are small JPEGs in the 'photos' storage bucket, one
-- upload a photo, under the player's own folder.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql.
-- Before this is run the game says the camera corner is being set up.
--
-- How it works (like the bait stall, 042): every purchase takes the money
-- and writes its receipt in coin_ledger (kind 'camera', note 'cam:<item>')
-- in one transaction, with a request id so a double tap pays once. A film
-- pack, a roll and a disposable camera are each a row in camera_rolls (its
-- id is the purchase's request id); camera_shot counts every shot against
-- it on the server, so a roll never gives more photos than it holds.
--
-- Operator:
--   Prices, shots a pack, hours to develop: Table Editor → camera_settings.
--     (Also change the numbers in src/core/camera.js, shown before the
--     server answers.)
--   What was sold:
--     select note, count(*), -sum(n) from public.coin_ledger where kind = 'camera' group by note;
--   Photos taken, and how full the albums are:
--     select count(*), count(distinct user_id) from public.camera_photos where deleted_at is null;

create table if not exists public.camera_settings (
  id text primary key,
  price int not null default 0 check (price between 0 and 100000000),
  n int not null default 0 check (n between 0 and 1000)
);
-- price: won. n: shots inside (film, the disposable), hours (dev_hours),
-- photos (album).
insert into public.camera_settings (id, price, n) values
  ('cam-disp', 8000, 10), ('cam-insta', 100000, 0), ('cam-pro', 600000, 0),
  ('film-insta', 4000, 5), ('film-roll', 5000, 15),
  ('dev', 2000, 0), ('dev_hours', 0, 24), ('album', 0, 100)
  on conflict (id) do nothing;
alter table public.camera_settings enable row level security;
revoke all on public.camera_settings from anon, authenticated;

-- A pack of film, a roll, or a disposable camera: the shots it holds.
create table if not exists public.camera_rolls (
  id uuid primary key, -- the purchase's request id (coin_ledger.op_id)
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('disp', 'insta', 'roll')),
  shots int not null check (shots > 0),
  used int not null default 0 check (used >= 0),
  dev_op uuid, -- the developing's payment
  ready_at timestamptz, -- when the prints can be picked up
  picked_at timestamptz, -- picked up at the counter: the photos are in the album
  at timestamptz not null default now()
);
create index if not exists camera_rolls_user on public.camera_rolls (user_id, at desc);
alter table public.camera_rolls enable row level security;

create table if not exists public.camera_photos (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  roll uuid not null references public.camera_rolls (id) on delete cascade,
  look text not null default '' check (length(look) <= 12), -- the filter
  at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists camera_photos_user on public.camera_photos (user_id, at desc) where deleted_at is null;
create index if not exists camera_photos_roll on public.camera_photos (roll);
alter table public.camera_photos enable row level security;
-- (no policies: only the functions below read and write)

-- ---------- The pictures ----------
-- Public to read (a framed photo is seen by visitors), by an address nobody
-- can guess: photos/<player's id>/<photo id>.jpg. 150 KB at most.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 153600, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Only a photo the server counted (camera_shot) can be uploaded, once, into
-- my own folder. (A function, because camera_photos itself is closed.)
create or replace function public.camera_photo_mine(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.camera_photos p
    where p.user_id = auth.uid() and p.deleted_at is null
      and p_name = auth.uid()::text || '/' || p.id::text || '.jpg');
$$;
revoke all on function public.camera_photo_mine(text) from public, anon;
grant execute on function public.camera_photo_mine(text) to authenticated;

drop policy if exists "photos: my own shots" on storage.objects;
create policy "photos: my own shots" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and public.camera_photo_mine(name));

drop policy if exists "photos: delete my own" on storage.objects;
create policy "photos: delete my own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Prices and my things ----------
-- { prices: { item: won }, shots: { item: n }, hours, max, count }
create or replace function public.camera_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'prices', (select jsonb_object_agg(id, price) from public.camera_settings where id not in ('dev_hours', 'album')),
    'shots', (select jsonb_object_agg(id, n) from public.camera_settings where id in ('cam-disp', 'film-insta', 'film-roll')),
    'hours', (select n from public.camera_settings where id = 'dev_hours'),
    'max', (select n from public.camera_settings where id = 'album'),
    'count', (select count(*) from public.camera_photos where user_id = auth.uid() and deleted_at is null));
$$;
grant execute on function public.camera_info() to anon, authenticated;

-- Buy a camera, a pack of film or a roll. Returns { status: 'ok', charged,
-- price, shots, coins, ver } or { status: <why not> }: signin, item, price
-- (the price changed: { price }), nosave (no wallet yet), coins.
create or replace function public.buy_camera(p_request_id uuid, p_item text, p_price int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.camera_settings;
  w public.wallets;
  v_row public.coin_ledger;
  v_kind text;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_item not in ('cam-disp', 'cam-insta', 'cam-pro', 'film-insta', 'film-roll') then return jsonb_build_object('status', 'item'); end if;
  select * into cfg from public.camera_settings where id = p_item;
  if not found then return jsonb_build_object('status', 'item'); end if;

  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;

  select * into v_row from public.coin_ledger where user_id = uid and op_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'charged', false, 'price', -v_row.n, 'shots', cfg.n, 'coins', w.coins, 'ver', w.ver);
  end if;

  if p_price is distinct from cfg.price then return jsonb_build_object('status', 'price', 'price', cfg.price); end if;
  if w.coins < cfg.price then return jsonb_build_object('status', 'coins', 'coins', w.coins, 'ver', w.ver); end if;

  update public.wallets set coins = coins - cfg.price, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'camera', -cfg.price, -cfg.price, 'ok', 'cam:' || cfg.id, w.coins);
  v_kind := case p_item when 'cam-disp' then 'disp' when 'film-insta' then 'insta' when 'film-roll' then 'roll' end;
  if v_kind is not null then
    insert into public.camera_rolls (id, user_id, kind, shots) values (p_request_id, uid, v_kind, cfg.n) on conflict (id) do nothing;
  end if;
  return jsonb_build_object('status', 'ok', 'charged', true, 'price', cfg.price, 'shots', cfg.n, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.buy_camera(uuid, text, int) from public, anon;
grant execute on function public.buy_camera(uuid, text, int) to authenticated;

-- One shot on a roll. Returns { status: 'ok', left, count } (also when this
-- shot was counted before) or { status }: signin, roll (not mine), empty
-- (no shots left), sent (already at the counter), full (the album is full).
create or replace function public.camera_shot(p_id uuid, p_roll uuid, p_look text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.camera_rolls;
  v_max int;
  v_count int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into r from public.camera_rolls where id = p_roll and user_id = uid for update;
  if not found then return jsonb_build_object('status', 'roll'); end if;
  select count(*) into v_count from public.camera_photos where user_id = uid and deleted_at is null;
  if exists (select 1 from public.camera_photos where id = p_id and user_id = uid) then
    return jsonb_build_object('status', 'ok', 'left', r.shots - r.used, 'count', v_count);
  end if;
  if r.dev_op is not null then return jsonb_build_object('status', 'sent'); end if;
  if r.used >= r.shots then return jsonb_build_object('status', 'empty', 'left', 0); end if;
  select n into v_max from public.camera_settings where id = 'album';
  if v_count >= coalesce(v_max, 100) then return jsonb_build_object('status', 'full', 'count', v_count); end if;

  update public.camera_rolls set used = used + 1 where id = r.id;
  insert into public.camera_photos (id, user_id, roll, look) values (p_id, uid, r.id, left(coalesce(p_look, ''), 12));
  return jsonb_build_object('status', 'ok', 'left', r.shots - r.used - 1, 'count', v_count + 1);
end $$;
revoke all on function public.camera_shot(uuid, uuid, text) from public, anon;
grant execute on function public.camera_shot(uuid, uuid, text) to authenticated;

-- Hand a roll (or a disposable camera) in to be developed. Returns
-- { status: 'ok', charged, price, ready, coins, ver } or { status }: signin,
-- roll, instant (instant film needs no developing), none (nothing on it
-- yet), price, nosave, coins.
create or replace function public.camera_develop(p_request_id uuid, p_roll uuid, p_price int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.camera_rolls;
  cfg public.camera_settings;
  w public.wallets;
  v_hours int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;
  select * into r from public.camera_rolls where id = p_roll and user_id = uid for update;
  if not found then return jsonb_build_object('status', 'roll'); end if;
  if r.kind = 'insta' then return jsonb_build_object('status', 'instant'); end if;
  select * into cfg from public.camera_settings where id = 'dev';
  if r.dev_op is not null then
    return jsonb_build_object('status', 'ok', 'charged', false, 'price', cfg.price, 'ready', r.ready_at, 'coins', w.coins, 'ver', w.ver);
  end if;
  if r.used < 1 then return jsonb_build_object('status', 'none'); end if;
  if p_price is distinct from cfg.price then return jsonb_build_object('status', 'price', 'price', cfg.price); end if;
  if w.coins < cfg.price then return jsonb_build_object('status', 'coins', 'coins', w.coins, 'ver', w.ver); end if;

  select n into v_hours from public.camera_settings where id = 'dev_hours';
  update public.wallets set coins = coins - cfg.price, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'camera', -cfg.price, -cfg.price, 'ok', 'cam:dev', w.coins);
  update public.camera_rolls set dev_op = p_request_id, ready_at = now() + make_interval(hours => coalesce(v_hours, 24))
    where id = r.id returning * into r;
  return jsonb_build_object('status', 'ok', 'charged', true, 'price', cfg.price, 'ready', r.ready_at, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.camera_develop(uuid, uuid, int) from public, anon;
grant execute on function public.camera_develop(uuid, uuid, int) to authenticated;

-- My album and my rolls. { status: 'ok', now, max,
--   photos: [{ id, roll, kind, look, at, ready }]  (ready: can be looked at)
--   rolls: [{ id, kind, shots, used, sent, ready_at }]  (not instant film;
--     the ones not picked up yet) }
create or replace function public.camera_album() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then jsonb_build_object('status', 'signin') else jsonb_build_object(
    'status', 'ok', 'now', now(),
    'max', (select n from public.camera_settings where id = 'album'),
    'photos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'roll', p.roll, 'kind', r.kind, 'look', p.look, 'at', p.at,
        'ready', r.kind = 'insta' or r.picked_at is not null) order by p.at desc)
      from public.camera_photos p join public.camera_rolls r on r.id = p.roll
      where p.user_id = auth.uid() and p.deleted_at is null), '[]'::jsonb),
    'rolls', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'kind', r.kind, 'shots', r.shots, 'used', r.used, 'sent', r.dev_op is not null, 'ready_at', r.ready_at) order by r.at desc)
      from public.camera_rolls r
      where r.user_id = auth.uid() and r.kind <> 'insta' and r.used > 0 and r.picked_at is null), '[]'::jsonb)) end;
$$;
revoke all on function public.camera_album() from public, anon;
grant execute on function public.camera_album() to authenticated;

-- Pick the prints up at the counter. 'ok' (also when picked up before),
-- 'signin', 'roll', 'none' (not handed in), 'wait' (not ready yet).
create or replace function public.camera_pickup(p_roll uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  r public.camera_rolls;
begin
  if auth.uid() is null then return 'signin'; end if;
  select * into r from public.camera_rolls where id = p_roll and user_id = auth.uid() for update;
  if not found then return 'roll'; end if;
  if r.picked_at is not null then return 'ok'; end if;
  if r.dev_op is null then return 'none'; end if;
  if r.ready_at > now() then return 'wait'; end if;
  update public.camera_rolls set picked_at = now() where id = r.id;
  return 'ok';
end $$;
revoke all on function public.camera_pickup(uuid) from public, anon;
grant execute on function public.camera_pickup(uuid) to authenticated;

-- Throw a photo away (its place in the album is free again).
create or replace function public.camera_delete(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'signin'; end if;
  update public.camera_photos set deleted_at = now() where id = p_id and user_id = auth.uid() and deleted_at is null;
  return 'ok';
end $$;
revoke all on function public.camera_delete(uuid) from public, anon;
grant execute on function public.camera_delete(uuid) to authenticated;

notify pgrst, 'reload schema';
