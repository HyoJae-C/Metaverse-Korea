-- 114: scrap collecting (고물 줍기, Yozi 2026-12-09): the second steady way
-- to earn after fishing. Junk is put out beside buildings; pick it up and
-- sell the load at the scrap yard by Dongmyo. Bare hands carry 6 pieces, the
-- yard's handcart (리어카, bought once) carries 40.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql.
-- Before this is run the game says the scrap yard is being set up.
--
-- How it works (src/core/scrap.js has the same numbers for showing them):
--   scrap_info()                 my load, my cart, the prices, the clock,
--                                the spots I already cleared this half hour
--   scrap_pick(point)            picks up the pile at a spot: the server
--                                rolls what it was and puts it in my load
--   scrap_buy_cart(request, price)  takes the cart's price, once
--   scrap_sell(request)          the yard pays for the whole load
-- The server decides which spots have a pile (scrap_out: a sum over the
-- spot's place and the half hour, the same sum the game does), what a pile
-- gives (its own roll, never the browser's), how many pieces fit and what
-- the yard pays. Money moves with a receipt in coin_ledger (kind 'scrap':
-- note 'scrap:cart' or 'scrap:sell'); a request id sent twice moves money
-- once. No daily limit on purpose (Yozi 2026-11-21: effort is not capped);
-- the limits are a spot once per half hour, gap_ms between two picks and the
-- load, and 'scrap' receipts don't count towards wallet_settings.earn_day_max.
--
-- What the server cannot check: where the player stands. Someone who edits
-- the game could pick without walking, but never faster than gap_ms allows
-- (3 s: 1,200 picks an hour at about ₩420 each) and never what the pile
-- gives. Raise gap_ms if the ledger ever shows it.
--
-- Operator:
--   Prices and odds: Table Editor → scrap_items (also change SCRAP_ITEMS in
--     src/core/scrap.js so the game shows the same before it asks).
--   Load sizes, the cart's price, how many spots are out: scrap_settings.
--   What the yard paid out today:
--     select count(*), sum(n) from public.coin_ledger
--     where kind = 'scrap' and note = 'scrap:sell' and at >= public.kst_day_start();

create table if not exists public.scrap_items (
  id text primary key,
  price int not null check (price between 0 and 10000000),
  w int not null check (w between 0 and 100000)
);
insert into public.scrap_items (id, price, w) values
  ('bottle', 100, 240),
  ('cans', 150, 220),
  ('paper', 200, 220),
  ('clothes', 300, 100),
  ('iron', 500, 100),
  ('pot', 800, 60),
  ('wire', 2000, 35),
  ('radio', 4000, 18),
  ('fan', 7000, 7)
  on conflict (id) do nothing;
alter table public.scrap_items enable row level security;
revoke all on public.scrap_items from anon, authenticated;

create table if not exists public.scrap_settings (
  id int primary key default 1 check (id = 1),
  hand int not null default 6 check (hand between 1 and 1000),
  cart int not null default 40 check (cart between 1 and 1000),
  cart_price int not null default 120000 check (cart_price between 0 and 100000000),
  window_min int not null default 30 check (window_min between 1 and 1440),
  share int not null default 30 check (share between 1 and 100),
  gap_ms int not null default 3000 check (gap_ms between 0 and 600000)
);
insert into public.scrap_settings (id) values (1) on conflict (id) do nothing;
alter table public.scrap_settings enable row level security;
revoke all on public.scrap_settings from anon, authenticated;

create table if not exists public.scrap_gear (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cart boolean not null default false,
  picked_at timestamptz
);
alter table public.scrap_gear enable row level security;
revoke all on public.scrap_gear from anon, authenticated;

create table if not exists public.scrap_bag (
  user_id uuid not null references auth.users (id) on delete cascade,
  item text not null references public.scrap_items (id),
  n int not null check (n >= 0),
  primary key (user_id, item)
);
alter table public.scrap_bag enable row level security;
revoke all on public.scrap_bag from anon, authenticated;

-- The last half hour in which I cleared a spot.
create table if not exists public.scrap_picked (
  user_id uuid not null references auth.users (id) on delete cascade,
  point text not null,
  win bigint not null,
  primary key (user_id, point)
);
alter table public.scrap_picked enable row level security;
revoke all on public.scrap_picked from anon, authenticated;

-- Milliseconds since 1970, as the game counts time.
create or replace function public.scrap_ms(p timestamptz) returns bigint
language sql immutable as $$ select floor(extract(epoch from p) * 1000)::bigint $$;

-- Does this spot ("ix_iz", half metres) have a pile in this window?
-- The same sum as spotOut() in src/core/scrap.js.
create or replace function public.scrap_out(p_point text, p_win bigint, p_share int) returns boolean
language plpgsql immutable as $$
declare
  m text[] := regexp_match(p_point, '^(-?\d{1,6})_(-?\d{1,6})$');
  h bigint;
begin
  if m is null then return false; end if;
  h := mod(mod(m[1]::bigint * 73856093 + m[2]::bigint * 19349663 + p_win * 83492791, 1000003) + 1000003, 1000003);
  return mod(mod(h * h, 1000003), 100) < p_share;
end $$;

create or replace function public.scrap_bag_json(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_object_agg(item, n) from public.scrap_bag where user_id = p_uid and n > 0), '{}'::jsonb)
$$;
revoke all on function public.scrap_bag_json(uuid) from public, anon, authenticated;

create or replace function public.scrap_info() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.scrap_settings;
  g public.scrap_gear;
  v_win bigint;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.scrap_settings where id = 1;
  select * into g from public.scrap_gear where user_id = uid;
  v_win := floor(public.scrap_ms(now()) / (cfg.window_min * 60000.0))::bigint;
  return jsonb_build_object(
    'status', 'ok', 'now', public.scrap_ms(now()), 'win', v_win,
    'cart', coalesce(g.cart, false), 'hand', cfg.hand, 'cartCap', cfg.cart, 'cartPrice', cfg.cart_price,
    'windowMin', cfg.window_min, 'share', cfg.share, 'gapMs', cfg.gap_ms,
    'items', (select jsonb_object_agg(id, price) from public.scrap_items),
    'bag', public.scrap_bag_json(uid),
    'picked', coalesce((select jsonb_agg(point) from public.scrap_picked where user_id = uid and win = v_win), '[]'::jsonb));
end $$;
revoke all on function public.scrap_info() from public, anon;
grant execute on function public.scrap_info() to authenticated;

-- Pick up the pile at a spot. Returns { status: 'ok', item, bag, n (pieces
-- in the load), cap } or signin, point (no such spot), gone (no pile there
-- now, or I took it), fast (too soon after the last one: { wait } ms),
-- full ({ n, cap }).
create or replace function public.scrap_pick(p_point text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.scrap_settings;
  g public.scrap_gear;
  v_win bigint;
  v_n int;
  v_cap int;
  v_total int;
  v_at int;
  v_item text;
  r record;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_point is null or p_point !~ '^-?\d{1,6}_-?\d{1,6}$' then return jsonb_build_object('status', 'point'); end if;
  select * into cfg from public.scrap_settings where id = 1;
  v_win := floor(public.scrap_ms(now()) / (cfg.window_min * 60000.0))::bigint;
  if not public.scrap_out(p_point, v_win, cfg.share) then return jsonb_build_object('status', 'gone'); end if;

  -- One row a player, locked: two taps at once run one after the other.
  insert into public.scrap_gear (user_id) values (uid) on conflict (user_id) do nothing;
  select * into g from public.scrap_gear where user_id = uid for update;
  if g.picked_at is not null and now() < g.picked_at + make_interval(secs => cfg.gap_ms / 1000.0) then
    return jsonb_build_object('status', 'fast',
      'wait', public.scrap_ms(g.picked_at) + cfg.gap_ms - public.scrap_ms(now()));
  end if;
  if exists (select 1 from public.scrap_picked where user_id = uid and point = p_point and win = v_win) then
    return jsonb_build_object('status', 'gone');
  end if;
  v_cap := case when g.cart then cfg.cart else cfg.hand end;
  select coalesce(sum(n), 0) into v_n from public.scrap_bag where user_id = uid;
  if v_n >= v_cap then return jsonb_build_object('status', 'full', 'n', v_n, 'cap', v_cap); end if;

  -- The roll.
  select coalesce(sum(w), 0) into v_total from public.scrap_items;
  if v_total <= 0 then return jsonb_build_object('status', 'gone'); end if;
  v_at := floor(random() * v_total)::int;
  for r in select id, w from public.scrap_items where w > 0 order by id loop
    v_item := r.id;
    v_at := v_at - r.w;
    exit when v_at < 0;
  end loop;

  insert into public.scrap_picked (user_id, point, win) values (uid, p_point, v_win)
    on conflict (user_id, point) do update set win = excluded.win;
  -- (spots cleared in an earlier half hour are of no use any more)
  delete from public.scrap_picked where user_id = uid and win < v_win - 1;
  insert into public.scrap_bag (user_id, item, n) values (uid, v_item, 1)
    on conflict (user_id, item) do update set n = public.scrap_bag.n + 1;
  update public.scrap_gear set picked_at = now() where user_id = uid;
  return jsonb_build_object('status', 'ok', 'item', v_item, 'bag', public.scrap_bag_json(uid), 'n', v_n + 1, 'cap', v_cap);
end $$;
revoke all on function public.scrap_pick(text) from public, anon;
grant execute on function public.scrap_pick(text) to authenticated;

-- Buy the handcart. Returns { status: 'ok', charged, price, coins, ver } or
-- signin, nosave (no wallet yet), have (already mine), price (it changed:
-- { price }), coins (not enough).
create or replace function public.scrap_buy_cart(p_request_id uuid, p_price int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.scrap_settings;
  w public.wallets;
  g public.scrap_gear;
  v_row public.coin_ledger;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.scrap_settings where id = 1;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;

  select * into v_row from public.coin_ledger where user_id = uid and op_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'charged', false, 'price', -v_row.n, 'coins', w.coins, 'ver', w.ver);
  end if;

  insert into public.scrap_gear (user_id) values (uid) on conflict (user_id) do nothing;
  select * into g from public.scrap_gear where user_id = uid for update;
  if g.cart then return jsonb_build_object('status', 'have'); end if;
  if p_price is distinct from cfg.cart_price then return jsonb_build_object('status', 'price', 'price', cfg.cart_price); end if;
  if w.coins < cfg.cart_price then return jsonb_build_object('status', 'coins', 'coins', w.coins, 'ver', w.ver); end if;

  update public.wallets set coins = coins - cfg.cart_price, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'scrap', -cfg.cart_price, -cfg.cart_price, 'ok', 'scrap:cart', w.coins);
  update public.scrap_gear set cart = true where user_id = uid;
  return jsonb_build_object('status', 'ok', 'charged', true, 'price', cfg.cart_price, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.scrap_buy_cart(uuid, int) from public, anon;
grant execute on function public.scrap_buy_cart(uuid, int) to authenticated;

-- Sell the whole load. Returns { status: 'ok', paid, sold (how many),
-- coins, ver } or signin, nosave, none (nothing to sell).
create or replace function public.scrap_sell(p_request_id uuid) returns jsonb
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
    return jsonb_build_object('status', 'ok', 'paid', v_row.n, 'sold', 0, 'coins', w.coins, 'ver', w.ver);
  end if;

  select coalesce(sum(i.price::bigint * b.n), 0), coalesce(sum(b.n), 0) into v_paid, v_sold
    from public.scrap_bag b join public.scrap_items i on i.id = b.item
    where b.user_id = uid and b.n > 0;
  if v_sold = 0 then return jsonb_build_object('status', 'none'); end if;

  delete from public.scrap_bag where user_id = uid;
  update public.wallets set coins = coins + v_paid, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'scrap', v_paid, v_paid, 'ok', 'scrap:sell', w.coins);
  return jsonb_build_object('status', 'ok', 'paid', v_paid, 'sold', v_sold, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.scrap_sell(uuid) from public, anon;
grant execute on function public.scrap_sell(uuid) to authenticated;

notify pgrst, 'reload schema';
