-- 081: theme investing, four prices a weekday instead of one.
-- Run once, after 079_invest.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: one price a day (15:30) was a long wait; every 30 minutes
-- was tiring. So the market's 390 minutes (09:00-15:30 KST) are cut 90, 90,
-- 90 and 120: a price at 10:30, 12:00, 13:30 and 15:30 every weekday.
--   * An order still fills at the NEXT price, never one already known, and
--     can be cancelled until then. After 15:30 (or on a weekend) that is the
--     next weekday's 10:30.
--   * A whole day moves as much as before, split over its four prices: each
--     one moves about half a theme's usual day (invest_themes.vol), and a
--     trend level still leans a whole day by a quarter of it.
--   * "change" is now against the day before's last price (전일 대비), and a
--     day still moves at most ±invest_cap from it.
-- Each price has its time, "at": Korean wall-clock time (no time zone).
--
--   invest_market()   adds at, next ('YYYY-MM-DD HH24:MI') and times
--   invest_history()  the last 80 prices (20 days), each with its at
--   invest_mine()     orders carry fill ('YYYY-MM-DD HH24:MI')
--   invest_order()    answers at, the time it fills

alter table public.invest_days add column if not exists at timestamp;
update public.invest_days set at = day + time '15:30' where at is null;
alter table public.invest_days alter column at set not null;

alter table public.invest_prices add column if not exists at timestamp;
update public.invest_prices set at = day + time '15:30' where at is null;
alter table public.invest_prices alter column at set not null;

alter table public.invest_orders add column if not exists fill_at timestamp;
update public.invest_orders set fill_at = fill_day + time '15:30' where fill_at is null;
alter table public.invest_orders alter column fill_at set not null;
create index if not exists invest_orders_pending_at on public.invest_orders (fill_at) where status = 'pending';

-- The keys: a day has four prices now.
do $$
begin
  if exists (select 1 from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
             where c.conname = 'invest_days_pkey' and c.conrelid = 'public.invest_days'::regclass and a.attname = 'day') then
    alter table public.invest_days drop constraint invest_days_pkey;
    alter table public.invest_days add primary key (at);
  end if;
  if exists (select 1 from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
             where c.conname = 'invest_prices_pkey' and c.conrelid = 'public.invest_prices'::regclass and a.attname = 'day') then
    alter table public.invest_prices drop constraint invest_prices_pkey;
    alter table public.invest_prices add primary key (theme, at);
  end if;
end $$;

-- When prices are made, every weekday (Korean time).
create or replace function public.invest_times() returns time[]
language sql immutable as $$
  select array[time '10:30', time '12:00', time '13:30', time '15:30']
$$;

-- The price an order placed at p_at fills at: the first one after it.
create or replace function public.invest_next_at(p_at timestamptz) returns timestamp
language plpgsql immutable as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  d date := k::date;
  t time;
begin
  if extract(isodow from d) <= 5 then
    foreach t in array public.invest_times() loop
      if k::time < t then return d + t; end if;
    end loop;
  end if;
  d := d + 1;
  while extract(isodow from d) > 5 loop d := d + 1; end loop;
  return d + (public.invest_times())[1];
end $$;

-- The latest price time that has passed by p_at.
create or replace function public.invest_last_at(p_at timestamptz) returns timestamp
language plpgsql immutable as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  d date := k::date;
  ts time[] := public.invest_times();
  i int;
begin
  if extract(isodow from d) <= 5 then
    for i in reverse array_length(ts, 1)..1 loop
      if k::time >= ts[i] then return d + ts[i]; end if;
    end loop;
  end if;
  d := d - 1;
  while extract(isodow from d) > 5 loop d := d - 1; end loop;
  return d + ts[array_length(ts, 1)];
end $$;

-- Fill every pending order due at p_at or earlier at p_at's prices.
-- Locks all those orders first (cancel locks its order first too), then per
-- player holdings before wallet, like invest_order.
drop function if exists public.invest_fill(date);
create or replace function public.invest_fill(p_at timestamp) returns int
language plpgsql security definer set search_path = public as $$
declare
  o public.invest_orders;
  p numeric;
  u numeric;
  g bigint;
  w public.wallets;
  n int := 0;
begin
  perform 1 from public.invest_orders where status = 'pending' and fill_at <= p_at order by id for update;
  for o in select * from public.invest_orders where status = 'pending' and fill_at <= p_at
           order by user_id, side, placed_at loop
    select price into p from public.invest_prices where theme = o.theme and at = p_at;
    continue when p is null;   -- a theme with no price then waits for the next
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
revoke all on function public.invest_fill(timestamp) from public, anon, authenticated;

-- Make and settle every price whose time has passed and isn't in yet.
drop function if exists public.invest_catch_up();
create or replace function public.invest_catch_up() returns timestamp
language plpgsql security definer set search_path = public as $$
declare
  s public.wallet_settings;
  last_at timestamp := public.invest_last_at(now());
  have timestamp;
  d timestamp;
  m double precision;
  t public.invest_themes;
  prev numeric;
  base numeric;
  r numeric;
  p numeric;
  chg numeric;
  told smallint;
  steps int := 0;
begin
  select * into s from public.wallet_settings where id = 1;
  select max(at) into have from public.invest_days;
  if have is not null and have >= last_at then return have; end if;

  perform 1 from public.invest_state where id = 1 for update;
  select max(at) into have from public.invest_days;   -- again, now that it's ours
  if have is not null and have >= last_at then return have; end if;

  if have is null then
    -- The first price: everything starts at 10,000.
    insert into public.invest_prices (theme, day, at, price) select id, last_at::date, last_at, 10000 from public.invest_themes
      on conflict do nothing;
    insert into public.invest_days (day, at) values (last_at::date, last_at);
    perform public.invest_fill(last_at);
    return last_at;
  end if;

  d := have;
  loop
    d := public.invest_next_at(d at time zone 'Asia/Seoul');
    exit when d > last_at or steps > 1600;
    steps := steps + 1;
    m := public.invest_normal();
    for t in select * from public.invest_themes where active loop
      select price into prev from public.invest_prices where theme = t.id and at < d order by at desc limit 1;
      -- (the day before's last price; on a theme's first day, where it started)
      select price into base from public.invest_prices where theme = t.id and day < d::date order by at desc limit 1;
      if base is null then
        select price into base from public.invest_prices where theme = t.id order by at limit 1;
      end if;
      if prev is null then
        p := 10000; chg := 0;
      else
        -- A quarter of a day's drift and trend, half of its spread: four of
        -- these make a day like 079's one.
        r := s.invest_drift / 4 + t.vol * (0.25 * t.trend / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
        p := prev * (1 + r);
        p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
        p := greatest(round(p, 4), 1);
        chg := round(p / base - 1, 6);
      end if;
      -- News for a big day: the same line all that day.
      select news into told from public.invest_prices where theme = t.id and day = d::date and news > 0 limit 1;
      insert into public.invest_prices (theme, day, at, price, change, news)
        values (t.id, d::date, d, p, chg,
                case when abs(chg) > t.vol then coalesce(told, 1 + floor(random() * 3)::int) else 0 end)
        on conflict do nothing;
    end loop;
    insert into public.invest_days (day, at) values (d::date, d);
    perform public.invest_fill(d);
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

create or replace function public.invest_market() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  d timestamp;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'open', public.invest_can(uid), 'day', d::date,
    'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'next', to_char(public.invest_next_at(now()), 'YYYY-MM-DD HH24:MI'),
    'times', (select jsonb_agg(to_char(x, 'HH24:MI') order by x) from unnest(public.invest_times()) x),
    'themes', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ko', t.ko, 'en', t.en,
        'price', p.price, 'change', p.change, 'news', p.news) order by t.ord)
      from public.invest_themes t
      left join lateral (select price, change, news from public.invest_prices x where x.theme = t.id
                         order by at desc limit 1) p on true
      where t.active), '[]'::jsonb));
end $$;
revoke all on function public.invest_market() from public, anon;
grant execute on function public.invest_market() to authenticated;

create or replace function public.invest_history(p_theme text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', day, 'at', to_char(at, 'YYYY-MM-DD HH24:MI'),
    'price', price, 'change', change) order by at), '[]'::jsonb)
  from (select day, at, price, change from public.invest_prices where theme = p_theme
        order by at desc limit 80) x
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
                         order by at desc limit 1) p on true
      where h.user_id = uid and h.units > 0), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'theme', o.theme, 'side', o.side,
        'won', o.won, 'units', o.units, 'status', o.status, 'day', o.fill_at::date,
        'fill', to_char(o.fill_at, 'YYYY-MM-DD HH24:MI'), 'price', o.price,
        'at', o.placed_at) order by o.placed_at desc)
      from (select * from public.invest_orders where user_id = uid
            and (status = 'pending' or placed_at > now() - interval '14 days')
            order by placed_at desc limit 30) o), '[]'::jsonb));
end $$;
revoke all on function public.invest_mine() from public, anon;
grant execute on function public.invest_mine() to authenticated;

-- Buy (p_side 'buy', p_n whole won) or sell (p_side 'sell', p_n units).
-- Returns { status, coins, ver, day, at }: ok, closed (not open to this
-- player), theme, amount, poor (not enough won), short (not that many units),
-- big (one order over 1,000,000,000 won), open (no server wallet yet), bad,
-- signin.
create or replace function public.invest_order(p_op uuid, p_theme text, p_side text, p_n numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.wallets;
  h public.invest_holdings;
  v_at timestamp := public.invest_next_at(now());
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
    select fill_at into v_at from public.invest_orders where id = p_op and user_id = uid;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver,
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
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
    insert into public.invest_orders (id, user_id, theme, side, won, fill_day, fill_at)
      values (p_op, uid, p_theme, 'buy', v_won, v_at::date, v_at);
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, p_op, 'invest_buy', -v_won, -v_won, 'ok', 'invest ' || p_theme, w.coins, 'invest');
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver,
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
  end if;

  -- Sell: the units leave the holding now and pay at the next price.
  if p_n is null or p_n <= 0 then return jsonb_build_object('status', 'amount'); end if;
  select * into h from public.invest_holdings where user_id = uid and theme = p_theme for update;
  if not found or h.units < p_n then return jsonb_build_object('status', 'short'); end if;
  select price into v_price from public.invest_prices where theme = p_theme order by at desc limit 1;
  if p_n * coalesce(v_price, 10000) > 1000000000 then return jsonb_build_object('status', 'big'); end if;
  v_cost := case when p_n = h.units then h.cost else floor(h.cost * p_n / h.units)::bigint end;
  update public.invest_holdings set units = units - p_n, cost = cost - v_cost where user_id = uid and theme = p_theme;
  insert into public.invest_orders (id, user_id, theme, side, units, cost, fill_day, fill_at)
    values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_at::date, v_at);
  select * into w from public.wallets where user_id = uid;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver,
    'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
end $$;
revoke all on function public.invest_order(uuid, text, text, numeric) from public, anon;
grant execute on function public.invest_order(uuid, text, text, numeric) to authenticated;

-- Cancel a pending order before its price is made. Returns { status, coins,
-- ver }: ok, late (its time has passed), none, bad, signin.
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
  -- Its time has passed (filled, or about to be): too late, whatever is known.
  if o.status <> 'pending' or public.invest_last_at(now()) >= o.fill_at then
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

-- The old one-a-day helpers are no longer used.
drop function if exists public.invest_fill_day(timestamptz);
drop function if exists public.invest_last_close(timestamptz);

-- Check (as a player): select public.invest_market(); select public.invest_mine();
