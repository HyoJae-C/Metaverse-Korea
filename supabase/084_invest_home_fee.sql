-- 084: trading from the computer at home, for a small fee.
-- Run once, after 081_invest_slots.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: every home has a computer, and players can buy and sell
-- from it ("집에서 컴퓨터 켜서 주식창 매도매수"), but trading from home costs a
-- little ("집에서하면 수수료가 좀 있게"). At the Modu Securities desk (63
-- tower) it stays free.
--   * The fee is wallet_settings.invest_home_fee (0.01 = 1%), changeable
--     without a release:
--       update public.wallet_settings set invest_home_fee = 0.01 where id = 1;
--   * A buy: the fee comes out of the money put in (₩100,000 at 1%: ₩1,000
--     fee, ₩99,000 invested). A sell: out of the money it brings when it
--     fills, at the rate set when the order was placed.
--   * Each fee is its own receipt line in coin_ledger, kind 'invest_fee'
--     (negative; a cancelled buy gives it back, positive).
--   * A cancelled buy gives back everything, fee included.
--
-- Desk or home: the server decides, not the game. An order is free only when
-- the player's own spot report (008_player_where.sql) says they are in Modu
-- Securities (place 'modu-securities') and is under 2 minutes old; anything
-- else pays the home fee. (A game already reports its shop when it walks in.)
-- A cheater who fakes that report saves the fee and nothing more: no won is
-- ever made by it.
--
--   invest_market()  adds fee (the home rate) and desk (true: this order would be free)
--   invest_mine()    orders carry fee
--   invest_order()   answers fee (won taken as the fee: a buy now, a sell 0 until it fills)

alter table public.wallet_settings add column if not exists invest_home_fee numeric not null default 0.01;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'wallet_settings_invest_home_fee_check') then
    alter table public.wallet_settings add constraint wallet_settings_invest_home_fee_check
      check (invest_home_fee >= 0 and invest_home_fee <= 0.2);
  end if;
end $$;

alter table public.invest_orders add column if not exists fee bigint not null default 0;          -- won taken as the fee
alter table public.invest_orders add column if not exists fee_rate numeric not null default 0;     -- the rate it was placed at

-- At the securities desk right now, by the player's own spot report.
create or replace function public.invest_at_desk(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.player_where w where w.user_id = p_uid
                 and w.place = 'modu-securities' and w.updated_at > now() - interval '2 minutes')
$$;
revoke all on function public.invest_at_desk(uuid) from public, anon, authenticated;

-- The fee rate for p_uid's order now: 0 at the desk, else the home rate.
create or replace function public.invest_fee_rate(p_uid uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select case when public.invest_at_desk(p_uid) then 0
              else greatest(0, least(0.2, coalesce((select invest_home_fee from public.wallet_settings where id = 1), 0.01))) end
$$;
revoke all on function public.invest_fee_rate(uuid) from public, anon, authenticated;

-- Fill every pending order due at p_at or earlier at p_at's prices (as in
-- 081), a sell paying its fee as its own receipt line.
create or replace function public.invest_fill(p_at timestamp) returns int
language plpgsql security definer set search_path = public as $$
declare
  o public.invest_orders;
  p numeric;
  u numeric;
  g bigint;
  f bigint;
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
      insert into public.invest_holdings (user_id, theme, units, cost) values (o.user_id, o.theme, u, o.won + o.fee)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
          cost = invest_holdings.cost + excluded.cost;
      update public.invest_orders set status = 'filled', units = u, price = p, done_at = now() where id = o.id;
    else
      g := floor(o.units * p)::bigint;
      f := case when o.fee_rate > 0 and g > 0 then least(g, ceil(g * o.fee_rate)::bigint) else 0 end;
      update public.wallets set coins = coins + g, ver = ver + 1, updated_at = now()
        where user_id = o.user_id returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (o.user_id, md5(o.id::text || ':fill')::uuid, 'invest_sell', g, g, 'ok',
                'invest ' || o.theme, o.id, w.coins, 'invest')
        on conflict (user_id, op_id) do nothing;
      if f > 0 then
        update public.wallets set coins = coins - f, ver = ver + 1, updated_at = now()
          where user_id = o.user_id returning * into w;
        insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
          values (o.user_id, md5(o.id::text || ':fee')::uuid, 'invest_fee', -f, -f, 'ok',
                  'invest ' || o.theme || ' home fee', o.id, w.coins, 'invest')
          on conflict (user_id, op_id) do nothing;
      end if;
      update public.invest_orders set status = 'filled', won = g, fee = f, price = p, done_at = now() where id = o.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.invest_fill(timestamp) from public, anon, authenticated;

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
    'fee', greatest(0, least(0.2, coalesce((select invest_home_fee from public.wallet_settings where id = 1), 0.01))),
    'desk', public.invest_at_desk(uid),
    'themes', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ko', t.ko, 'en', t.en,
        'price', p.price, 'change', p.change, 'news', p.news) order by t.ord)
      from public.invest_themes t
      left join lateral (select price, change, news from public.invest_prices x where x.theme = t.id
                         order by at desc limit 1) p on true
      where t.active), '[]'::jsonb));
end $$;
revoke all on function public.invest_market() from public, anon;
grant execute on function public.invest_market() to authenticated;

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
        'won', o.won, 'fee', o.fee, 'units', o.units, 'status', o.status, 'day', o.fill_at::date,
        'fill', to_char(o.fill_at, 'YYYY-MM-DD HH24:MI'), 'price', o.price,
        'at', o.placed_at) order by o.placed_at desc)
      from (select * from public.invest_orders where user_id = uid
            and (status = 'pending' or placed_at > now() - interval '14 days')
            order by placed_at desc limit 30) o), '[]'::jsonb));
end $$;
revoke all on function public.invest_mine() from public, anon;
grant execute on function public.invest_mine() to authenticated;

-- Buy (p_side 'buy', p_n whole won, fee included) or sell (p_side 'sell',
-- p_n units). Same answers as 081, plus fee.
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
  v_fee bigint := 0;
  v_rate numeric;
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
    select fill_at, fee into v_at, v_fee from public.invest_orders where id = p_op and user_id = uid;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', coalesce(v_fee, 0),
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
  end if;

  v_rate := public.invest_fee_rate(uid);

  if p_side = 'buy' then
    if p_n is null or p_n <= 0 or p_n <> trunc(p_n) then return jsonb_build_object('status', 'amount'); end if;
    if p_n > 1000000000 then return jsonb_build_object('status', 'big'); end if;
    v_fee := case when v_rate > 0 then ceil(p_n * v_rate)::bigint else 0 end;
    v_won := p_n::bigint - v_fee;
    if v_won <= 0 then return jsonb_build_object('status', 'amount'); end if;
    select * into w from public.wallets where user_id = uid for update;
    if not found then return jsonb_build_object('status', 'open'); end if;
    if w.coins < p_n then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver); end if;
    update public.wallets set coins = coins - v_won, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.invest_orders (id, user_id, theme, side, won, fee, fee_rate, fill_day, fill_at)
      values (p_op, uid, p_theme, 'buy', v_won, v_fee, v_rate, v_at::date, v_at);
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, p_op, 'invest_buy', -v_won, -v_won, 'ok', 'invest ' || p_theme, w.coins, 'invest');
    if v_fee > 0 then
      update public.wallets set coins = coins - v_fee, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (uid, md5(p_op::text || ':fee')::uuid, 'invest_fee', -v_fee, -v_fee, 'ok',
                'invest ' || p_theme || ' home fee', p_op, w.coins, 'invest');
    end if;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', v_fee,
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
  end if;

  -- Sell: the units leave the holding now and pay at the next price, less
  -- the fee at v_rate then.
  if p_n is null or p_n <= 0 then return jsonb_build_object('status', 'amount'); end if;
  select * into h from public.invest_holdings where user_id = uid and theme = p_theme for update;
  if not found or h.units < p_n then return jsonb_build_object('status', 'short'); end if;
  select price into v_price from public.invest_prices where theme = p_theme order by at desc limit 1;
  if p_n * coalesce(v_price, 10000) > 1000000000 then return jsonb_build_object('status', 'big'); end if;
  v_cost := case when p_n = h.units then h.cost else floor(h.cost * p_n / h.units)::bigint end;
  update public.invest_holdings set units = units - p_n, cost = cost - v_cost where user_id = uid and theme = p_theme;
  insert into public.invest_orders (id, user_id, theme, side, units, cost, fee_rate, fill_day, fill_at)
    values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_rate, v_at::date, v_at);
  select * into w from public.wallets where user_id = uid;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', 0, 'rate', v_rate,
    'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
end $$;
revoke all on function public.invest_order(uuid, text, text, numeric) from public, anon;
grant execute on function public.invest_order(uuid, text, text, numeric) to authenticated;

-- Cancel a pending order before its price is made (as in 081); a buy gives
-- back its fee too, as its own receipt line.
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
    if o.fee > 0 then
      update public.wallets set coins = coins + o.fee, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (uid, md5(p_op::text || ':fee')::uuid, 'invest_fee', o.fee, o.fee, 'ok',
                'invest ' || o.theme || ' home fee back', o.id, w.coins, 'invest');
    end if;
  else
    insert into public.invest_holdings (user_id, theme, units, cost) values (uid, o.theme, o.units, o.cost)
      on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
        cost = invest_holdings.cost + excluded.cost;
    select * into w from public.wallets where user_id = uid;
  end if;
  update public.invest_orders set status = 'cancelled', done_at = now() where id = o.id;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', o.fee);
end $$;
revoke all on function public.invest_cancel(uuid, uuid) from public, anon;
grant execute on function public.invest_cancel(uuid, uuid) to authenticated;

-- Fees taken so far: select sum(-n) from public.coin_ledger where kind = 'invest_fee';
-- Check (as a player): select public.invest_market(); select public.invest_mine();
