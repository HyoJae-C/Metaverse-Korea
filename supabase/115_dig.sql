-- 115: metal detecting (금속탐지 보물찾기, Yozi 2026-12-09). On top of Haneul
-- Park (the old Nanji landfill) a detector beeps towards something buried;
-- dig there and the server says what it was. It is for the collection (28
-- finds), not for money: only the junk sells, for small change.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql.
-- Before this is run the game says the detector stall is being set up.
--
-- How it works (src/core/dig.js has the same numbers for showing them):
--   dig_info()                my detector, what is buried for me now
--                             (seeds), what I found, the junk prices
--   dig_buy(request, price)   takes the detector's price, once
--   dig_dig(seed)             digs up one of my buried things: the server
--                             rolls what it was, writes it down and buries
--                             a new one
--   dig_sell(request)         the stall pays for all the junk I hold
-- A buried thing is only a number (a seed); the game turns it into a place
-- on the park's top, so the server needs to know nothing of the map. What
-- it gives is the server's own roll, never the browser's. Every find is a
-- line in dig_log (its receipt); money moves with a receipt in coin_ledger
-- (kind 'dig': note 'dig:detector' or 'dig:sell'); a request id sent twice
-- moves money once. No daily limit on purpose (Yozi 2026-11-21: effort is
-- not capped); the limit is gap_ms between two digs.
--
-- What the server cannot check: where the player stands. Someone who edits
-- the game could dig without walking, but never faster than gap_ms allows
-- (10 s: 360 digs an hour, about 1.8 five-star finds) and never what a dig
-- gives. Raise gap_ms or lower the w of the rare ones if dig_log shows it.
--
-- Operator:
--   Odds and junk prices: Table Editor → dig_items (w: chances, all rows
--     together are the whole; also change DIG_ITEMS in src/core/dig.js so
--     the game shows the same before it asks).
--   The detector's price, how many are buried at a time, the gap: dig_settings.
--   What was dug up today:
--     select item, count(*) from public.dig_log
--     where at >= public.kst_day_start() group by item order by 2 desc;

create table if not exists public.dig_items (
  id text primary key,
  star int not null check (star between 1 and 5),
  kind text not null check (kind in ('junk', 'decor', 'wear')),
  w int not null check (w between 0 and 100000),
  price int not null default 0 check (price between 0 and 10000000)
);
insert into public.dig_items (id, star, kind, w, price) values
  ('cap', 1, 'junk', 1700, 50),
  ('nail', 1, 'junk', 1600, 80),
  ('coin10', 1, 'junk', 1500, 100),
  ('battery', 1, 'junk', 1200, 100),
  ('key', 2, 'junk', 800, 300),
  ('spoon', 2, 'junk', 700, 500),
  ('token', 2, 'junk', 600, 700),
  ('dogtag', 2, 'junk', 400, 1000),
  ('kettle', 3, 'decor', 200, 0),
  ('padlock', 3, 'decor', 200, 0),
  ('alarm', 3, 'decor', 150, 0),
  ('oillamp', 3, 'decor', 150, 0),
  ('copperring', 3, 'wear', 150, 0),
  ('bangle', 3, 'wear', 100, 0),
  ('fan', 3, 'decor', 100, 0),
  ('pouch', 3, 'wear', 50, 0),
  ('camera', 4, 'decor', 60, 0),
  ('bell', 4, 'decor', 60, 0),
  ('phone', 4, 'decor', 50, 0),
  ('sewing', 4, 'decor', 40, 0),
  ('pocketwatch', 4, 'wear', 50, 0),
  ('shades', 4, 'wear', 40, 0),
  ('taegukfan', 4, 'decor', 30, 0),
  ('norigae', 4, 'wear', 20, 0),
  ('toad', 5, 'decor', 10, 0),
  ('medal88', 5, 'decor', 15, 0),
  ('goldring', 5, 'wear', 15, 0),
  ('goldchain', 5, 'wear', 10, 0)
  on conflict (id) do nothing;
alter table public.dig_items enable row level security;
revoke all on public.dig_items from anon, authenticated;

create table if not exists public.dig_settings (
  id int primary key default 1 check (id = 1),
  price int not null default 100000 check (price between 0 and 100000000),
  live int not null default 5 check (live between 1 and 20),
  gap_ms int not null default 10000 check (gap_ms between 0 and 600000)
);
insert into public.dig_settings (id) values (1) on conflict (id) do nothing;
alter table public.dig_settings enable row level security;
revoke all on public.dig_settings from anon, authenticated;

create table if not exists public.dig_gear (
  user_id uuid primary key references auth.users (id) on delete cascade,
  detector boolean not null default false,
  seeds int[] not null default '{}',
  dug_at timestamptz
);
alter table public.dig_gear enable row level security;
revoke all on public.dig_gear from anon, authenticated;

-- What I hold (n) and how many I ever dug up (found: the collection).
create table if not exists public.dig_finds (
  user_id uuid not null references auth.users (id) on delete cascade,
  item text not null references public.dig_items (id),
  n int not null default 0 check (n >= 0),
  found int not null default 0 check (found >= 0),
  first_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table public.dig_finds enable row level security;
revoke all on public.dig_finds from anon, authenticated;

-- Every find, one line each: its receipt.
create table if not exists public.dig_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item text not null,
  at timestamptz not null default now()
);
create index if not exists dig_log_user_at on public.dig_log (user_id, at desc);
alter table public.dig_log enable row level security;
revoke all on public.dig_log from anon, authenticated;

create or replace function public.dig_ms(p timestamptz) returns bigint
language sql immutable as $$ select floor(extract(epoch from p) * 1000)::bigint $$;

create or replace function public.dig_finds_json(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_object_agg(item, jsonb_build_object('n', n, 'found', found))
    from public.dig_finds where user_id = p_uid), '{}'::jsonb)
$$;
revoke all on function public.dig_finds_json(uuid) from public, anon, authenticated;

-- Bury new things until `live` are waiting (my gear row must be locked).
create or replace function public.dig_fill(p_uid uuid, p_live int) returns int[]
language plpgsql security definer set search_path = public as $$
declare
  s int[];
begin
  select seeds into s from public.dig_gear where user_id = p_uid;
  s := coalesce(s, '{}');
  if coalesce(array_length(s, 1), 0) > p_live then s := s[1:p_live]; end if;
  while coalesce(array_length(s, 1), 0) < p_live loop
    s := s || floor(random() * 1000000000)::int;
  end loop;
  update public.dig_gear set seeds = s where user_id = p_uid;
  return s;
end $$;
revoke all on function public.dig_fill(uuid, int) from public, anon, authenticated;

create or replace function public.dig_info() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.dig_settings;
  g public.dig_gear;
  s int[] := '{}';
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.dig_settings where id = 1;
  select * into g from public.dig_gear where user_id = uid for update;
  if g.detector then s := public.dig_fill(uid, cfg.live); end if;
  return jsonb_build_object(
    'status', 'ok', 'now', public.dig_ms(now()),
    'detector', coalesce(g.detector, false), 'price', cfg.price, 'live', cfg.live, 'gapMs', cfg.gap_ms,
    'items', (select jsonb_object_agg(id, price) from public.dig_items where kind = 'junk'),
    'seeds', to_jsonb(s), 'finds', public.dig_finds_json(uid));
end $$;
revoke all on function public.dig_info() from public, anon;
grant execute on function public.dig_info() to authenticated;

-- Buy the detector. Returns { status: 'ok', charged, price, seeds, coins,
-- ver } or signin, nosave (no wallet yet), have (already mine), price (it
-- changed: { price }), coins (not enough).
create or replace function public.dig_buy(p_request_id uuid, p_price int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.dig_settings;
  w public.wallets;
  g public.dig_gear;
  v_row public.coin_ledger;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.dig_settings where id = 1;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;

  insert into public.dig_gear (user_id) values (uid) on conflict (user_id) do nothing;
  select * into g from public.dig_gear where user_id = uid for update;
  select * into v_row from public.coin_ledger where user_id = uid and op_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'charged', false, 'price', -v_row.n,
      'seeds', to_jsonb(public.dig_fill(uid, cfg.live)), 'coins', w.coins, 'ver', w.ver);
  end if;
  if g.detector then return jsonb_build_object('status', 'have'); end if;
  if p_price is distinct from cfg.price then return jsonb_build_object('status', 'price', 'price', cfg.price); end if;
  if w.coins < cfg.price then return jsonb_build_object('status', 'coins', 'coins', w.coins, 'ver', w.ver); end if;

  update public.wallets set coins = coins - cfg.price, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'dig', -cfg.price, -cfg.price, 'ok', 'dig:detector', w.coins);
  update public.dig_gear set detector = true where user_id = uid;
  return jsonb_build_object('status', 'ok', 'charged', true, 'price', cfg.price,
    'seeds', to_jsonb(public.dig_fill(uid, cfg.live)), 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.dig_buy(uuid, int) from public, anon;
grant execute on function public.dig_buy(uuid, int) to authenticated;

-- Dig up one of my buried things. Returns { status: 'ok', item, first (new
-- to my collection), seeds, finds } or signin, nodetector, fast (too soon
-- after the last one: { wait } ms), gone (not one of mine: { seeds }).
create or replace function public.dig_dig(p_seed int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.dig_settings;
  g public.dig_gear;
  v_at int;
  v_total int;
  v_roll int;
  v_item text;
  v_first boolean;
  s int[];
  r record;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.dig_settings where id = 1;
  -- One row a player, locked: two taps at once run one after the other.
  select * into g from public.dig_gear where user_id = uid for update;
  if not found or not g.detector then return jsonb_build_object('status', 'nodetector'); end if;
  if g.dug_at is not null and now() < g.dug_at + make_interval(secs => cfg.gap_ms / 1000.0) then
    return jsonb_build_object('status', 'fast',
      'wait', public.dig_ms(g.dug_at) + cfg.gap_ms - public.dig_ms(now()));
  end if;
  v_at := array_position(g.seeds, p_seed);
  if p_seed is null or v_at is null then
    return jsonb_build_object('status', 'gone', 'seeds', to_jsonb(public.dig_fill(uid, cfg.live)));
  end if;

  -- The roll.
  select coalesce(sum(w), 0) into v_total from public.dig_items;
  if v_total <= 0 then return jsonb_build_object('status', 'gone', 'seeds', to_jsonb(g.seeds)); end if;
  v_roll := floor(random() * v_total)::int;
  for r in select id, w from public.dig_items where w > 0 order by star, id loop
    v_item := r.id;
    v_roll := v_roll - r.w;
    exit when v_roll < 0;
  end loop;

  v_first := not exists (select 1 from public.dig_finds f where f.user_id = uid and f.item = v_item and f.found > 0);
  insert into public.dig_finds (user_id, item, n, found) values (uid, v_item, 1, 1)
    on conflict (user_id, item) do update set n = public.dig_finds.n + 1, found = public.dig_finds.found + 1;
  insert into public.dig_log (user_id, item) values (uid, v_item);
  s := g.seeds;
  s[v_at] := floor(random() * 1000000000)::int;
  update public.dig_gear set seeds = s, dug_at = now() where user_id = uid;
  s := public.dig_fill(uid, cfg.live);
  return jsonb_build_object('status', 'ok', 'item', v_item, 'first', v_first,
    'seeds', to_jsonb(s), 'finds', public.dig_finds_json(uid));
end $$;
revoke all on function public.dig_dig(int) from public, anon;
grant execute on function public.dig_dig(int) to authenticated;

-- Sell all the junk I hold. Returns { status: 'ok', paid, sold (how many),
-- finds, coins, ver } or signin, nosave, none (nothing to sell).
create or replace function public.dig_sell(p_request_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.wallets;
  v_row public.coin_ledger;
  v_paid bigint;
  v_sold bigint;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;

  select * into v_row from public.coin_ledger where user_id = uid and op_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'paid', v_row.n, 'sold', 0,
      'finds', public.dig_finds_json(uid), 'coins', w.coins, 'ver', w.ver);
  end if;

  select coalesce(sum(i.price::bigint * f.n), 0), coalesce(sum(f.n), 0) into v_paid, v_sold
    from public.dig_finds f join public.dig_items i on i.id = f.item
    where f.user_id = uid and f.n > 0 and i.kind = 'junk';
  if v_sold = 0 then return jsonb_build_object('status', 'none'); end if;

  update public.dig_finds f set n = 0 from public.dig_items i
    where i.id = f.item and i.kind = 'junk' and f.user_id = uid;
  update public.wallets set coins = coins + v_paid, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'dig', v_paid, v_paid, 'ok', 'dig:sell', w.coins);
  return jsonb_build_object('status', 'ok', 'paid', v_paid, 'sold', v_sold,
    'finds', public.dig_finds_json(uid), 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.dig_sell(uuid) from public, anon;
grant execute on function public.dig_sell(uuid) to authenticated;

notify pgrst, 'reload schema';
