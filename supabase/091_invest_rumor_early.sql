-- 091: a rumour is worth more the earlier you act on it (Yozi 2026-12-02:
-- "소문도 늦게 사면 변동률이 적게 하는 건 어때?"), and there are more of them
-- ("하루 3개는 조금 적은 거 아냐?").
--
-- Why: an order fills at the next price, and 090 put the rumour's whole move
-- into that same price, so following a rumour earned nothing. Now a rumour
-- goes round for the 90 minutes before its price. An order for that company
-- placed as it comes out fills at the price as it would be without the news
-- (so a true good rumour is bought cheap, a false one dear); the share falls
-- in a straight line to nothing at the price time. Orders still fill once,
-- at the price time, and whether the rumour was true stays on the server
-- until then. invest_orders.lead keeps the share that was applied.
--
-- More rumours: one before every price time (invest_rumor_rate 1), about two
-- companies (invest_rumor_more 1), true 60% of the time (invest_rumor_hit).
-- For someone who orders the moment a rumour is out, one rumour is worth about
-- +0.7% on average; to tune:
--   update public.wallet_settings set invest_rumor_hit = 0.55 where id = 1;
--
-- Run after 090. Safe to run twice.

alter table public.wallet_settings add column if not exists invest_rumor_more numeric not null default 1
  check (invest_rumor_more >= 0 and invest_rumor_more <= 1);   -- the chance of a second company's rumour
update public.wallet_settings set invest_rumor_rate = 1, invest_rumor_hit = 0.6 where id = 1;
alter table public.invest_orders add column if not exists lead numeric;   -- the rumour's move taken off the fill price (null: none)

-- When a rumour about the price at p_at starts going round (Korean wall
-- clock): 90 minutes before, or when it was made if that was later.
create or replace function public.invest_rumor_from(p_at timestamp, p_made timestamptz) returns timestamp
language sql immutable as $$
  select greatest(p_at - interval '90 minutes', p_made at time zone 'Asia/Seoul')
$$;
revoke all on function public.invest_rumor_from(timestamp, timestamptz) from public, anon, authenticated;

-- The part of a rumour's move an order placed at p_placed is ahead of: the
-- whole move as the rumour comes out, none at the price time; 0 with no rumour.
create or replace function public.invest_rumor_edge(p_theme text, p_at timestamp, p_placed timestamptz) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare
  ru public.invest_rumors;
  f timestamp;
  k numeric;
begin
  select * into ru from public.invest_rumors x where x.at = p_at and x.theme = p_theme;
  if not found then return 0; end if;
  f := public.invest_rumor_from(ru.at, ru.made_at);
  if f >= ru.at then return 0; end if;
  k := extract(epoch from (ru.at - (p_placed at time zone 'Asia/Seoul'))) / extract(epoch from (ru.at - f));
  k := greatest(0, least(1, k));
  return round(k * (case when ru.truth then ru.dir else -ru.dir end) * ru.size, 6);
end $$;
revoke all on function public.invest_rumor_edge(text, timestamp, timestamptz) from public, anon, authenticated;

-- Filling (as 084), with the rumour's share taken off the price.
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
  m numeric;
begin
  perform 1 from public.invest_orders where status = 'pending' and fill_at <= p_at order by id for update;
  for o in select * from public.invest_orders where status = 'pending' and fill_at <= p_at
           order by user_id, side, placed_at loop
    select price into p from public.invest_prices where theme = o.theme and at = p_at;
    continue when p is null;   -- a theme with no price then waits for the next
    -- A rumour about this price: an order placed early fills near the price before the news,
    -- a late one at the price after it (091).
    m := public.invest_rumor_edge(o.theme, p_at, o.placed_at);
    if m <> 0 then p := greatest(round(p / (1 + m), 2), 0.01); end if;
    if o.side = 'buy' then
      u := trunc(o.won / p, 8);
      insert into public.invest_holdings (user_id, theme, units, cost) values (o.user_id, o.theme, u, o.won + o.fee)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
          cost = invest_holdings.cost + excluded.cost;
      update public.invest_orders set status = 'filled', units = u, price = p, lead = nullif(m, 0), done_at = now() where id = o.id;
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
      update public.invest_orders set status = 'filled', won = g, fee = f, price = p, lead = nullif(m, 0), done_at = now() where id = o.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.invest_fill(timestamp) from public, anon, authenticated;

-- Making prices (as 090), a second company's rumour by invest_rumor_more.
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
  moved numeric;   -- the themes' moves at this price time, added up
  movers int;
  idx numeric := 0;   -- the index's own move at this price time
  smove jsonb;        -- each sector's move at this price time
  mood numeric := 0;  -- the whole market's lean, from the news sentiment index (-2 … 2)
  ru public.invest_rumors;
  nd timestamp;
  steps int := 0;
begin
  select * into s from public.wallet_settings where id = 1;
  select coalesce(x.mood, 0) * s.invest_mood_weight into mood from public.invest_state x where x.id = 1;
  select max(at) into have from public.invest_days;
  if have is not null and have >= last_at then return have; end if;

  perform 1 from public.invest_state where id = 1 for update;
  select max(at) into have from public.invest_days;   -- again, now that it's ours
  if have is not null and have >= last_at then return have; end if;

  if have is null then
    -- The first price: every theme at its own start.
    insert into public.invest_prices (theme, day, at, price) select id, last_at::date, last_at, start from public.invest_themes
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
    moved := 0; movers := 0; idx := 0; smove := '{}'::jsonb;
    -- the sectors, then their companies, then the index and its inverse
    for t in select * from public.invest_themes where active order by composite, (sector is not null), ord loop
      -- A sector's own lean runs out: draw the next, for 3 to 7 days.
      if not t.composite and t.sector is null and (t.auto_until is null or d::date > t.auto_until) then
        t.auto := greatest(-1.5, least(1.5, round((public.invest_normal() * s.invest_auto_size)::numeric, 2)));
        t.auto_until := d::date + 2 + floor(random() * 5)::int;
        update public.invest_themes set auto = t.auto, auto_until = t.auto_until where id = t.id;
      end if;
      select price into prev from public.invest_prices where theme = t.id and at < d order by at desc limit 1;
      -- (the day before's last price; on a theme's first day, where it started)
      select price into base from public.invest_prices where theme = t.id and day < d::date order by at desc limit 1;
      if base is null then
        select price into base from public.invest_prices where theme = t.id order by at limit 1;
      end if;
      if prev is null then
        p := t.start; chg := 0;
      else
        if t.inverse then
          -- The opposite of the index's move just made.
          r := -idx;
        elsif t.composite then
          -- The average of the themes' moves just made.
          r := case when movers > 0 then moved / movers else 0 end;
        elsif t.sector is not null then
          -- A company: its sector's move just made, its own stir on top,
          -- and once in a long while news of its own (a jump of 8 to 18%,
          -- either way).
          r := coalesce((smove ->> t.sector)::numeric, 0) + t.own * public.invest_normal() / 2;
          if random() < 0.004 then r := r + (case when random() < 0.5 then -1 else 1 end) * (0.08 + random() * 0.10); end if;
          -- A rumour about this price: the way it said if true, the other way if not.
          select * into ru from public.invest_rumors x where x.at = d and x.theme = t.id;
          if found then r := r + (case when ru.truth then ru.dir else -ru.dir end) * ru.size; end if;
        else
          -- A sector: a quarter of a day's drift and lean (the operators'
          -- trend, the market's mood and its own lean of these days), half of its spread: four of these
          -- make a day like 079's one.
          r := s.invest_drift / 4 + t.vol * (0.25 * (t.trend + mood + t.auto) / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
        end if;
        p := prev * (1 + r);
        p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
        -- On the price steps real Korean boards use; the indexes to two places.
        if t.composite then p := greatest(round(p, 2), 0.01);
        else p := greatest(round(p / public.invest_tick(p)) * public.invest_tick(p), 1);
        end if;
        chg := round(p / base - 1, 6);
        if t.sector is not null then moved := moved + (p / prev - 1); movers := movers + 1; end if;   -- the index: the companies
        if not t.composite and t.sector is null then smove := smove || jsonb_build_object(t.id, p / prev - 1); end if;
        if t.composite and not t.inverse then idx := p / prev - 1; end if;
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
    -- Rumours for the next price: one company, now and then a second.
    nd := public.invest_next_at(d at time zone 'Asia/Seoul');
    if random() < s.invest_rumor_rate then
      insert into public.invest_rumors (at, theme, dir, n, truth, size)
        select nd, c.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
               random() < s.invest_rumor_hit, round((0.02 + random() * 0.03)::numeric, 4)
        from (select id from public.invest_themes where active and listed and sector is not null
              order by random() limit case when random() < s.invest_rumor_more then 2 else 1 end) c
      on conflict do nothing;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 090): a rumour shows for the 90 minutes before its price, with when it came out.
create or replace function public.invest_market() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  d timestamp;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.invest_mood_refresh();   -- (at most one try every 6 hours; never fails the market)
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'open', public.invest_can(uid), 'day', d::date,
    'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'next', to_char(public.invest_next_at(now()), 'YYYY-MM-DD HH24:MI'),
    'times', (select jsonb_agg(to_char(x, 'HH24:MI') order by x) from unnest(public.invest_times()) x),
    'fee', greatest(0, least(0.2, coalesce((select invest_home_fee from public.wallet_settings where id = 1), 0.01))),
    'desk', public.invest_at_desk(uid),
    'mood', (select mood from public.invest_state where id = 1),
    'mood_day', (select to_char(mood_day, 'YYYY-MM-DD') from public.invest_state where id = 1),
    -- (a rumour goes round for the 90 minutes before its price: none overnight)
    'rumors', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'dir', x.dir, 'n', x.n,
        'from', to_char(public.invest_rumor_from(x.at, x.made_at), 'YYYY-MM-DD HH24:MI:SS')) order by x.theme)
      from public.invest_rumors x where x.at = public.invest_next_at(now())
        and (now() at time zone 'Asia/Seoul') >= x.at - interval '90 minutes'), '[]'::jsonb),
    -- how the rumours about the price just made came out (the price is out, so it is no secret now)
    'results', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'dir', x.dir, 'n', x.n, 'truth', x.truth) order by x.theme)
      from public.invest_rumors x where x.at = d), '[]'::jsonb),
    'themes', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ko', t.ko, 'en', t.en, 'sector', t.sector,
        'price', p.price, 'change', p.change, 'news', p.news) order by t.ord)
      from public.invest_themes t
      left join lateral (select price, change, news from public.invest_prices x where x.theme = t.id
                         order by at desc limit 1) p on true
      where t.active and t.listed), '[]'::jsonb));
end $$;
revoke all on function public.invest_market() from public, anon;
grant execute on function public.invest_market() to authenticated;

-- Check:
--   select invest_rumor_rate, invest_rumor_more, invest_rumor_hit from public.wallet_settings;   -- 1, 1, 0.6
