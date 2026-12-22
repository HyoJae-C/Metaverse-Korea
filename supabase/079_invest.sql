-- 079: theme investing (투자하기). Players put won into themes (반도체, AI,
-- K팝 …) and take it out later at whatever the theme is worth then.
-- Run once, after 078_savings.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Rules (Yozi 2026-12-02):
--   * Orders fill at the NEXT close, never at a price already known: an order
--     placed on a weekday before 15:30 KST fills at that day's close, later
--     (or on a weekend) at the next weekday's close. It can be cancelled until
--     that close.
--   * No limit on how much a player invests or wins ("부자되는건 막지말자").
--     One order is at most 1,000,000,000 won (the receipt column is an int);
--     place more orders for more.
--   * Every won in and out is a coin_ledger line: invest_buy (paid when the
--     order is placed), invest_sell (paid when a sell fills), invest_cancel
--     (a cancelled buy's money back).
--
-- Where prices come from (Yozi 2026-12-02: a market inside the game, not
-- real indexes; the free index feed forbids commercial use and changes):
-- the server makes each weekday's close itself at 15:30 KST, a market move
-- everyone shares plus the theme's own, sized by invest_themes.vol, capped at
-- ±invest_cap, with a small upward drift (invest_drift). Worked out whenever
-- anyone next asks (no timer job).
-- Trend (Yozi 2026-12-02, "시장흐름 따로 읽어서"): an operator reads the real
-- market's mood and sets each theme's trend, -2 급락 … 0 보합 … +2 급등. Each
-- level leans the day's move by a quarter of the theme's usual size (상승 on a
-- 4% theme: about +1% a day on average, still down some days). It stays until
-- changed. No real index numbers are copied in. Prices made today use the
-- trend set before 15:30, and orders still fill at the next close.
--   select public.invest_set_trend('semi', 1);   -- as an operator, or:
--   update public.invest_themes set trend = 1 where id = 'semi';
-- A day a theme moves more than its usual
-- size gets a news line (news 1-3: the game picks the words for that theme
-- and direction).
--
-- Settings (change without a release):
--   update public.wallet_settings set invest_open = true where id = 1;   -- open to everyone
--   invest_open false: only operators can trade (to try it first)
--
--   invest_market()                 { status, open, day, next, themes: [{ id, ko, en, price, change, news }] }
--   invest_history(theme)           [{ day, price, change }] last 60 closes
--   invest_mine()                   { status, coins, ver, holdings: [...], orders: [...] }
--   invest_order(op, theme, side, n)  side 'buy': n won; side 'sell': n units
--   invest_cancel(op, order)        a pending order back
--
-- Who holds what: select p.name, h.theme, h.units, h.cost from public.invest_holdings h
--   left join public.player_names p on p.user_id = h.user_id order by h.cost desc limit 50;

alter table public.wallet_settings add column if not exists invest_open boolean not null default false;
alter table public.wallet_settings add column if not exists invest_cap numeric not null default 0.30;
alter table public.wallet_settings add column if not exists invest_drift numeric not null default 0.0005;

create table if not exists public.invest_themes (
  id text primary key,
  ord int not null,
  ko text not null,
  en text not null,
  vol numeric not null,          -- a usual day's move (0.04 = about ±4%)
  trend smallint not null default 0 check (trend between -2 and 2),
  active boolean not null default true
);
alter table public.invest_themes add column if not exists trend smallint not null default 0 check (trend between -2 and 2);
alter table public.invest_themes enable row level security;
revoke all on public.invest_themes from anon, authenticated;

insert into public.invest_themes (id, ord, ko, en, vol) values
  ('semi',    1, '반도체',       'Chips',            0.040),
  ('ai',      2, 'AI',           'AI',               0.055),
  ('kpop',    3, 'K팝·엔터',     'K-pop & Media',    0.045),
  ('game',    4, '게임',         'Games',            0.050),
  ('auto',    5, '자동차',       'Cars',             0.030),
  ('battery', 6, '배터리',       'Batteries',        0.050),
  ('beauty',  7, '뷰티',         'Beauty',           0.040),
  ('bio',     8, '바이오',       'Bio & Health',     0.060),
  ('bank',    9, '은행',         'Banks',            0.020),
  ('build',  10, '건설',         'Construction',     0.030),
  ('steel',  11, '철강',         'Steel',            0.025),
  ('energy', 12, '에너지·화학',  'Energy & Chemicals', 0.030),
  ('ship',   13, '조선·방산',    'Ships & Defense',  0.040)
on conflict (id) do nothing;

create table if not exists public.invest_days (
  day date primary key,          -- a close that has happened
  made_at timestamptz not null default now()
);
alter table public.invest_days enable row level security;
revoke all on public.invest_days from anon, authenticated;

create table if not exists public.invest_prices (
  theme text not null references public.invest_themes (id),
  day date not null,
  price numeric(20, 4) not null check (price > 0),
  change numeric(10, 6) not null default 0,     -- 0.05 = +5% on the close before
  news smallint not null default 0,             -- 1-3: a news line for a big day
  primary key (theme, day)
);
alter table public.invest_prices enable row level security;
revoke all on public.invest_prices from anon, authenticated;

create table if not exists public.invest_holdings (
  user_id uuid not null references auth.users (id) on delete cascade,
  theme text not null references public.invest_themes (id),
  units numeric(30, 8) not null default 0 check (units >= 0),
  cost bigint not null default 0 check (cost >= 0),  -- won paid for the units held
  primary key (user_id, theme)
);
alter table public.invest_holdings enable row level security;
revoke all on public.invest_holdings from anon, authenticated;

create table if not exists public.invest_orders (
  id uuid primary key,                           -- the op id the game sent
  user_id uuid not null references auth.users (id) on delete cascade,
  theme text not null references public.invest_themes (id),
  side text not null check (side in ('buy', 'sell')),
  won bigint not null default 0,                 -- buy: paid; sell: what it brought
  units numeric(30, 8) not null default 0,       -- sell: sold; buy: what it bought
  cost bigint not null default 0,                -- sell: the cost of the units sold
  fill_day date not null,                        -- the close it fills at (or the next one)
  status text not null default 'pending' check (status in ('pending', 'filled', 'cancelled')),
  price numeric(20, 4),
  placed_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists invest_orders_pending on public.invest_orders (fill_day) where status = 'pending';
create index if not exists invest_orders_user on public.invest_orders (user_id, placed_at desc);
alter table public.invest_orders enable row level security;
revoke all on public.invest_orders from anon, authenticated;

-- One row: catching up on closes happens one caller at a time.
create table if not exists public.invest_state (id int primary key check (id = 1), updated_at timestamptz);
insert into public.invest_state (id) values (1) on conflict (id) do nothing;
alter table public.invest_state enable row level security;
revoke all on public.invest_state from anon, authenticated;

-- The close an order placed at p_at fills at: that weekday if before 15:30
-- KST, otherwise the next weekday.
create or replace function public.invest_fill_day(p_at timestamptz) returns date
language plpgsql immutable as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  d date := k::date;
begin
  if extract(isodow from d) > 5 or k::time >= time '15:30' then
    d := d + 1;
    while extract(isodow from d) > 5 loop d := d + 1; end loop;
  end if;
  return d;
end $$;

-- The latest weekday whose 15:30 KST close has passed by p_at.
create or replace function public.invest_last_close(p_at timestamptz) returns date
language plpgsql immutable as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  d date := k::date;
begin
  if k::time < time '15:30' then d := d - 1; end if;
  while extract(isodow from d) > 5 loop d := d - 1; end loop;
  return d;
end $$;

-- A normal draw (mean 0, spread 1).
create or replace function public.invest_normal() returns double precision
language sql volatile as $$
  select sqrt(-2 * ln(1 - random())) * cos(2 * pi() * random())
$$;

-- Fill every pending order whose close is p_day or earlier at p_day's prices.
-- Locks all those orders first (cancel locks its order first too), then per
-- player holdings before wallet, like invest_order.
create or replace function public.invest_fill(p_day date) returns int
language plpgsql security definer set search_path = public as $$
declare
  o public.invest_orders;
  p numeric;
  u numeric;
  g bigint;
  w public.wallets;
  n int := 0;
begin
  perform 1 from public.invest_orders where status = 'pending' and fill_day <= p_day order by id for update;
  for o in select * from public.invest_orders where status = 'pending' and fill_day <= p_day
           order by user_id, side, placed_at loop
    select price into p from public.invest_prices where theme = o.theme and day = p_day;
    continue when p is null;   -- a theme with no close that day waits for the next
    if o.side = 'buy' then
      u := trunc(o.won / p, 8);
      insert into public.invest_holdings (user_id, theme, units, cost) values (o.user_id, o.theme, u, o.won)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
          cost = invest_holdings.cost + excluded.cost;
      update public.invest_orders set status = 'filled', units = u, price = p, done_at = now() where id = o.id;
    else
      g := floor(o.units * p)::bigint;
      update public.wallets set coins = coins + g, ver = ver + 1, updated_at = now()
        where user_id = o.user_id returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (o.user_id, md5(o.id::text || ':fill')::uuid, 'invest_sell', g, g, 'ok',
                'invest ' || o.theme, o.id, w.coins, 'invest')
        on conflict (user_id, op_id) do nothing;
      update public.invest_orders set status = 'filled', won = g, price = p, done_at = now() where id = o.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.invest_fill(date) from public, anon, authenticated;

-- Make and settle every close that has passed and isn't in yet.
create or replace function public.invest_catch_up() returns date
language plpgsql security definer set search_path = public as $$
declare
  s public.wallet_settings;
  last_close date := public.invest_last_close(now());
  have date;
  d date;
  m double precision;
  t public.invest_themes;
  prev numeric;
  r numeric;
  steps int := 0;
begin
  select * into s from public.wallet_settings where id = 1;
  select max(day) into have from public.invest_days;
  if have is not null and have >= last_close then return have; end if;

  perform 1 from public.invest_state where id = 1 for update;
  select max(day) into have from public.invest_days;   -- again, now that it's ours
  if have is not null and have >= last_close then return have; end if;

  if have is null then
    -- The first close: everything starts at 10,000.
    insert into public.invest_prices (theme, day, price) select id, last_close, 10000 from public.invest_themes
      on conflict do nothing;
    insert into public.invest_days (day) values (last_close);
    perform public.invest_fill(last_close);
    return last_close;
  end if;

  d := have;
  loop
    d := d + 1;
    exit when d > last_close or steps > 400;
    continue when extract(isodow from d) > 5;
    steps := steps + 1;
    m := public.invest_normal();
    for t in select * from public.invest_themes where active loop
      select price into prev from public.invest_prices where theme = t.id and day < d order by day desc limit 1;
      if prev is null then
        r := 0; prev := 10000;
      else
        r := s.invest_drift + t.vol * (0.25 * t.trend + 0.6 * m + 0.8 * public.invest_normal());
        r := greatest(-s.invest_cap, least(s.invest_cap, r));
      end if;
      insert into public.invest_prices (theme, day, price, change, news)
        values (t.id, d, greatest(round(prev * (1 + r), 4), 1), round(r, 6),
                case when abs(r) > t.vol then 1 + floor(random() * 3)::int else 0 end)
        on conflict do nothing;
    end loop;
    insert into public.invest_days (day) values (d);
    perform public.invest_fill(d);
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_close;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- Operators set a theme's trend (-2 … 2). Returns { status }: ok, theme, bad, denied.
create or replace function public.invest_set_trend(p_theme text, p_trend int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.operators o where o.user_id = uid) then
    return jsonb_build_object('status', 'denied');
  end if;
  if p_trend is null or p_trend not between -2 and 2 then return jsonb_build_object('status', 'bad'); end if;
  perform public.invest_catch_up();   -- closes already passed keep the trend they had
  update public.invest_themes set trend = p_trend where id = p_theme;
  if not found then return jsonb_build_object('status', 'theme'); end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.invest_set_trend(text, int) from public, anon;
grant execute on function public.invest_set_trend(text, int) to authenticated;

create or replace function public.invest_can(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select invest_open from public.wallet_settings where id = 1), false)
      or exists (select 1 from public.operators o where o.user_id = p_uid)
$$;
revoke all on function public.invest_can(uuid) from public, anon, authenticated;

create or replace function public.invest_market() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  d date;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'open', public.invest_can(uid), 'day', d,
    'next', public.invest_fill_day(now()),
    'themes', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ko', t.ko, 'en', t.en,
        'price', p.price, 'change', p.change, 'news', p.news) order by t.ord)
      from public.invest_themes t
      left join lateral (select price, change, news from public.invest_prices x where x.theme = t.id
                         order by day desc limit 1) p on true
      where t.active), '[]'::jsonb));
end $$;
revoke all on function public.invest_market() from public, anon;
grant execute on function public.invest_market() to authenticated;

create or replace function public.invest_history(p_theme text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', day, 'price', price, 'change', change) order by day), '[]'::jsonb)
  from (select day, price, change from public.invest_prices where theme = p_theme
        order by day desc limit 60) x
$$;
revoke all on function public.invest_history(text) from public, anon;
grant execute on function public.invest_history(text) to authenticated;

create or replace function public.invest_mine() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.invest_catch_up();
  return jsonb_build_object('status', 'ok',
    'coins', (select coins from public.wallets where user_id = uid),
    'ver', (select ver from public.wallets where user_id = uid),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('theme', h.theme, 'units', h.units, 'cost', h.cost,
        'value', floor(h.units * coalesce(p.price, 0))) order by h.theme)
      from public.invest_holdings h
      left join lateral (select price from public.invest_prices x where x.theme = h.theme
                         order by day desc limit 1) p on true
      where h.user_id = uid and h.units > 0), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'theme', o.theme, 'side', o.side,
        'won', o.won, 'units', o.units, 'status', o.status, 'day', o.fill_day, 'price', o.price,
        'at', o.placed_at) order by o.placed_at desc)
      from (select * from public.invest_orders where user_id = uid
            and (status = 'pending' or placed_at > now() - interval '14 days')
            order by placed_at desc limit 30) o), '[]'::jsonb));
end $$;
revoke all on function public.invest_mine() from public, anon;
grant execute on function public.invest_mine() to authenticated;

-- Buy (p_side 'buy', p_n whole won) or sell (p_side 'sell', p_n units).
-- Returns { status, coins, ver, day }: ok, closed (not open to this player),
-- theme, amount, poor (not enough won), short (not that many units), big
-- (one order over 1,000,000,000 won), open (no server wallet yet), bad, signin.
create or replace function public.invest_order(p_op uuid, p_theme text, p_side text, p_n numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.wallets;
  h public.invest_holdings;
  v_day date := public.invest_fill_day(now());
  v_price numeric;
  v_cost bigint;
  v_won bigint;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null or p_side not in ('buy', 'sell') then return jsonb_build_object('status', 'bad'); end if;
  if not public.invest_can(uid) then return jsonb_build_object('status', 'closed'); end if;
  if not exists (select 1 from public.invest_themes where id = p_theme and active) then
    return jsonb_build_object('status', 'theme');
  end if;
  perform public.invest_catch_up();

  -- Done before (a retry): report it again, move nothing.
  if exists (select 1 from public.invest_orders where id = p_op) then
    select * into w from public.wallets where user_id = uid;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver,
      'day', (select fill_day from public.invest_orders where id = p_op and user_id = uid));
  end if;

  if p_side = 'buy' then
    if p_n is null or p_n <= 0 or p_n <> trunc(p_n) then return jsonb_build_object('status', 'amount'); end if;
    if p_n > 1000000000 then return jsonb_build_object('status', 'big'); end if;
    v_won := p_n::bigint;
    select * into w from public.wallets where user_id = uid for update;
    if not found then return jsonb_build_object('status', 'open'); end if;
    if w.coins < v_won then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver); end if;
    update public.wallets set coins = coins - v_won, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.invest_orders (id, user_id, theme, side, won, fill_day)
      values (p_op, uid, p_theme, 'buy', v_won, v_day);
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, p_op, 'invest_buy', -v_won, -v_won, 'ok', 'invest ' || p_theme, w.coins, 'invest');
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'day', v_day);
  end if;

  -- Sell: the units leave the holding now and pay at the close.
  if p_n is null or p_n <= 0 then return jsonb_build_object('status', 'amount'); end if;
  select * into h from public.invest_holdings where user_id = uid and theme = p_theme for update;
  if not found or h.units < p_n then return jsonb_build_object('status', 'short'); end if;
  select price into v_price from public.invest_prices where theme = p_theme order by day desc limit 1;
  if p_n * coalesce(v_price, 10000) > 1000000000 then return jsonb_build_object('status', 'big'); end if;
  v_cost := case when p_n = h.units then h.cost else floor(h.cost * p_n / h.units)::bigint end;
  update public.invest_holdings set units = units - p_n, cost = cost - v_cost where user_id = uid and theme = p_theme;
  insert into public.invest_orders (id, user_id, theme, side, units, cost, fill_day)
    values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_day);
  select * into w from public.wallets where user_id = uid;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'day', v_day);
end $$;
revoke all on function public.invest_order(uuid, text, text, numeric) from public, anon;
grant execute on function public.invest_order(uuid, text, text, numeric) to authenticated;

-- Cancel a pending order before its close. Returns { status, coins, ver }:
-- ok, late (its close has passed), none, bad, signin.
create or replace function public.invest_cancel(p_op uuid, p_order uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  o public.invest_orders;
  w public.wallets;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null or p_order is null then return jsonb_build_object('status', 'bad'); end if;
  select * into o from public.invest_orders where id = p_order and user_id = uid for update;
  if not found then return jsonb_build_object('status', 'none'); end if;
  if o.status = 'cancelled' then
    select * into w from public.wallets where user_id = uid;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver);
  end if;
  -- Its close has passed (filled, or about to be): too late, whatever is known.
  if o.status <> 'pending' or public.invest_last_close(now()) >= o.fill_day then
    return jsonb_build_object('status', 'late');
  end if;

  if o.side = 'buy' then
    select * into w from public.wallets where user_id = uid for update;
    update public.wallets set coins = coins + o.won, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
      values (uid, p_op, 'invest_cancel', o.won, o.won, 'ok', 'invest ' || o.theme, o.id, w.coins, 'invest');
  else
    insert into public.invest_holdings (user_id, theme, units, cost) values (uid, o.theme, o.units, o.cost)
      on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
        cost = invest_holdings.cost + excluded.cost;
    select * into w from public.wallets where user_id = uid;
  end if;
  update public.invest_orders set status = 'cancelled', done_at = now() where id = o.id;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.invest_cancel(uuid, uuid) from public, anon;
grant execute on function public.invest_cancel(uuid, uuid) to authenticated;

-- Check (as a player): select public.invest_market(); select public.invest_mine();
