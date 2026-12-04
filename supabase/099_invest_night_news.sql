-- Modu Seoul: news in the night, and a big day that lands at the open (Yozi 2026-12-04).
--
-- "지금 뉴스가 밤에도 몇 개 나와야 되는 거 아냐?" / "대형 사건 갭을 그때 넣어 주는 게 제일 좋겠네."
--
-- With 098 the news was made for the next price only, so between the close
-- and the next open (17 hours, a weekend 65) almost none came out. Now:
--
--  * After the day's last price, invest_night_news (3) companies get news
--    about their first price of the next trading day. It comes out some time
--    before that day opens (a weekend's over the weekend). The day's own
--    company news is cut by as many, so a day still has about seven and the
--    return of following them all stays what 098 worked out.
--  * A big day (20 to 30%, few happen) is told only in the night now
--    (invest_big_night), and lands at the next trading day's first moment
--    whether or not that is the company's own: the price gaps at the open,
--    as a real one does. As many a month as before.
--
--  * "장 마감 후에 사는 사람들은 어차피 그 수익을 못 받잖아? 기다림은 원래 주식에도
--    있으니까 넣자": with the market shut (after 15:30, weekends, and a
--    weekday morning before its first price) an order waits for the next
--    trading day's first price, and fills at that price as made. So the gap of
--    a big day is for those who already held. The night's company news is
--    about its company's own first price, which is most often later in the
--    day, so it can still be acted on, after the wait.
--
-- Nothing here is sent to the game but an order's 'day' (as before 098).
--
-- Back to 098's way:  update public.wallet_settings set invest_night_news = 0, invest_big_night = false where id = 1;
--
-- Run once in the Supabase SQL editor (after 098). Safe to run again.

alter table public.wallet_settings add column if not exists invest_night_news int not null default 3;
alter table public.wallet_settings add column if not exists invest_big_night boolean not null default true;

-- Prices and news (as 098, with the night's news and the big day at the open).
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
  c record;
  pick text[] := '{}';
  cid text;
  way int;
  lv numeric;
  hit double precision;
  sz numeric;
  np numeric := 4;   -- market moments on d's day: a sector's step is that share of a day
  nc numeric;        -- a company's own prices that day
  tt timestamp[];
  lean jsonb;        -- each sector's step at this moment: the part that leans (drift, trend, mood) …
  stir jsonb;        -- … and the part that is chance
  rl numeric;
  rn numeric;
  mac numeric;       -- market news at this moment, for a company's sector
  kn numeric := 1;   -- news per moment: a day has a little less than with four prices (3.5 for 4), as everyone gets its whole move now
  na timestamp;      -- the price a piece of news is about: its company's next
  kc numeric := 1;   -- the share of company news left to the day, the night's taken out (099)
  op timestamp;      -- the next trading day's opening (09:00)
  cl timestamp;      -- this day's close (15:30)
  span double precision;   -- seconds news for the next price can come out in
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
    exit when d is null or d > last_at or steps > 1600;
    np := greatest(1, coalesce(cardinality(public.invest_day_times(d::date)), 1));
    steps := steps + 1;
    m := public.invest_normal();
    moved := 0; movers := 0; idx := 0; smove := '{}'::jsonb; lean := '{}'::jsonb; stir := '{}'::jsonb;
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
          -- A company: its sector's move, its own stir on top, and once in a
          -- long while a jump of its own (8 to 18%, either way).
          -- Market news at this moment reaches every company of the sectors it names, at once.
          mac := 0;
          select * into ru from public.invest_rumors x where x.at = d and x.kind = 'macro' limit 1;
          if found then mac := public.invest_macro_sign(ru.n, t.sector) * public.invest_rumor_move(ru); end if;
          -- Its own price only at its own times (098): its sector's step at this
          -- very moment, made as big as its share of the day (a company that
          -- changes once takes a day's worth), its own stir, and its news.
          -- Nothing is carried from one moment to a later one: a company that
          -- has not changed yet owes nothing to what its sector has done since,
          -- or one that moved would tell where the next is going.
          tt := public.invest_theme_times(t.id, d::date);
          if d = any (tt) then
            nc := greatest(1, cardinality(tt));
            r := coalesce((lean ->> t.sector)::numeric, 0) * np / nc + coalesce((stir ->> t.sector)::numeric, 0) * sqrt(np / nc)
                 + t.own * public.invest_normal() / sqrt(nc) + mac;
            if random() < 0.016 / nc then r := r + (case when random() < 0.5 then -1 else 1 end) * (0.08 + random() * 0.10); end if;
            -- News about this price: the way it said if true, the other way if not.
            select * into ru from public.invest_rumors x where x.at = d and x.theme = t.id and x.kind <> 'macro';
            if found then r := r + public.invest_rumor_move(ru); end if;
          else
            r := mac;   -- not its moment: the price stands (but for market news)
            -- … and for a big day told overnight (099): it lands at the day's first moment, whoever's it is.
            select * into ru from public.invest_rumors x where x.at = d and x.theme = t.id and x.kind = 'big';
            if found then r := r + public.invest_rumor_move(ru); end if;
          end if;
        else
          -- A sector (never shown): at every market moment, its share of a day's drift and lean (the operators'
          -- trend, the market's mood and its own lean of these days), its spread over sqrt(np): a day's
          -- moments together make a day like 079's one.
          rl := s.invest_drift / np + t.vol * 0.25 * (t.trend + mood + t.auto) / np;
          rn := t.vol * (0.6 * m + 0.8 * public.invest_normal()) / sqrt(np);
          lean := lean || jsonb_build_object(t.id, rl); stir := stir || jsonb_build_object(t.id, rn);
          r := rl + rn;
          -- Market news about this price: each sector it names moves its own way.
          select * into ru from public.invest_rumors x where x.at = d and x.kind = 'macro' limit 1;
          if found then r := r + public.invest_macro_sign(ru.n, t.id) * public.invest_rumor_move(ru); end if;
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
    -- News. A company (about its own next price), and a second that is most often one
    -- already in the news these days; what has added up for each sets its odds and size.
    nd := public.invest_next_at(d at time zone 'Asia/Seoul');
    continue when nd is null;
    kn := 3.5 / greatest(1, coalesce(cardinality(public.invest_day_times(nd::date)), 1));
    kc := 1;
    if s.invest_rumor_rate * (1 + s.invest_rumor_more) > 0 then
      kc := greatest(0, 1 - s.invest_night_news / (3.5 * s.invest_rumor_rate * (1 + s.invest_rumor_more)));
    end if;
    if random() < least(1, s.invest_rumor_rate * kn * kc) then
      for c in select x.id, row_number() over () as k from (select id from public.invest_themes
                 where active and listed and sector is not null order by random() limit 1) x loop
        pick := array_append(pick, c.id);
      end loop;
      if random() < s.invest_rumor_more then
        cid := null;
        if random() < s.invest_story_stick then
          select x.theme into cid from public.invest_rumors x
            where x.kind = 'co' and x.at <= d and x.at > nd - interval '4 days' and x.theme <> all (pick)
            order by random() limit 1;
        end if;
        if cid is null then
          select id into cid from public.invest_themes where active and listed and sector is not null and id <> all (pick)
            order by random() limit 1;
        end if;
        if cid is not null then pick := array_append(pick, cid); end if;
      end if;
      foreach cid in array pick loop
        way := case when random() < 0.5 then -1 else 1 end;
        na := public.invest_theme_next(cid, d);
        continue when na is null;
        span := greatest(0, extract(epoch from (na - d)) - s.invest_news_gap * 60);
        lv := public.invest_level(cid, way, na);
        hit := power(s.invest_rumor_hit, lv) / (power(s.invest_rumor_hit, lv) + power(1 - s.invest_rumor_hit, lv));
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind, show_at)
          values (na, cid, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co',
                  case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end)
          on conflict do nothing;
      end loop;
      pick := '{}';
    end if;
    -- Market news: several sectors at once.
    if random() < least(1, s.invest_macro_rate * kn) then
      span := greatest(0, extract(epoch from (nd - d)) - s.invest_news_gap * 60);
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind, show_at)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 8)::int,
               random() < s.invest_rumor_hit, round((0.01 + random() * 0.01)::numeric, 4), 'macro',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end
        from public.invest_themes x where x.composite and not x.inverse and x.active limit 1
      on conflict do nothing;
    end if;
    -- Odd news: a coin toss nobody can read (dir is the way it will go; the game is not told).
    if random() < least(1, s.invest_odd_rate * kn) then
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind, show_at)
        select x.na, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 10)::int, true, 0.02, 'odd',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * greatest(0, extract(epoch from (x.na - d)) - s.invest_news_gap * 60))) end
        from (select y.id, public.invest_theme_next(y.id, d) as na from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) y) x
        where x.na is not null   -- (the draw in its own query: an ORDER BY random() beside these would hand them its own number)
      on conflict do nothing;
    end if;
    -- A big day in the air: few of them happen.
    if not s.invest_big_night and random() < least(1, s.invest_big_rate * kn) then
      sz := round((0.20 + random() * 0.10)::numeric, 4);
      insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, kind, show_at)
        select x.na, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
               random() < s.invest_big_hit, sz, round(sz * 0.17, 4), 'big',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * greatest(0, extract(epoch from (x.na - d)) - s.invest_news_gap * 60))) end
        from (select y.id, public.invest_theme_next(y.id, d) as na from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) y) x
        where x.na is not null
      on conflict do nothing;
    end if;
    -- After the day's last price (099): the night's news. Each is about its company's first price of the
    -- next trading day and comes out some time before that day opens, a weekend's over the weekend.
    if nd::date > d::date then
      op := nd::date + time '09:00';
      cl := greatest(d, d::date + time '15:30');   -- from the close on: until then orders still fill at once
      span := greatest(0, extract(epoch from (op - cl)) - s.invest_news_gap * 60);
      for c in select y.id, public.invest_theme_next(y.id, d) as na from (select id from public.invest_themes
                 where active and listed and sector is not null order by random() limit greatest(0, s.invest_night_news)) y loop
        continue when c.na is null or exists (select 1 from public.invest_rumors x where x.at = c.na and x.theme = c.id);
        way := case when random() < 0.5 then -1 else 1 end;
        lv := public.invest_level(c.id, way, c.na);
        hit := power(s.invest_rumor_hit, lv) / (power(s.invest_rumor_hit, lv) + power(1 - s.invest_rumor_hit, lv));
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind, show_at)
          values (c.na, c.id, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co',
                  cl + make_interval(secs => floor(random() * span)))
          on conflict do nothing;
      end loop;
      -- A big day in the air: told in the night, it lands when the market opens (the day's first
      -- moment), so the price gaps as a real one does. Few of them happen. A day's worth of the
      -- chances the day's moments had (3.5).
      if s.invest_big_night and random() < least(1, s.invest_big_rate * 3.5) then
        sz := round((0.20 + random() * 0.10)::numeric, 4);
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, kind, show_at)
          select nd, y.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
                 random() < s.invest_big_hit, sz, round(sz * 0.17, 4), 'big',
                 cl + make_interval(secs => floor(random() * span))
          from (select id from public.invest_themes z where z.active and z.listed and z.sector is not null
                  and not exists (select 1 from public.invest_rumors x where x.at = nd and x.theme = z.id)
                order by random() limit 1) y
        on conflict do nothing;
      end if;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- Is the market trading (099)? A weekday from its first price of the day to 15:30, Korean time.
-- Before the first price an order waits for it (minutes), so nobody buys at yesterday's price
-- on the morning of a big day.
create or replace function public.invest_trading(p_at timestamptz) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  ts timestamp[] := public.invest_day_times(k::date);
begin
  return coalesce(array_length(ts, 1), 0) > 0 and k >= ts[1] and k < k::date + time '15:30';
end $$;
revoke all on function public.invest_trading(timestamptz) from public, anon, authenticated;

-- An order that waits fills at the price made, with no better price for having come early (091's
-- edge): that was for the days when every order waited. Left on, an order placed in the night after
-- news of a big day would be filled near yesterday's price.
create or replace function public.invest_rumor_edge(p_theme text, p_at timestamp, p_placed timestamptz) returns numeric
language sql stable security definer set search_path = public as $$ select 0::numeric $$;
revoke all on function public.invest_rumor_edge(text, timestamp, timestamptz) from public, anon, authenticated;

-- Buy or sell (as 098): at once while the market trades, else waiting for the next trading day's first price.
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
  v_now boolean;        -- fills now, at the price on the board (098)
  v_last timestamp;
  v_units numeric;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null or p_side not in ('buy', 'sell') then return jsonb_build_object('status', 'bad'); end if;
  if not public.invest_can(uid) then return jsonb_build_object('status', 'closed'); end if;
  if not exists (select 1 from public.invest_themes where id = p_theme and active and listed) then
    return jsonb_build_object('status', 'theme');
  end if;
  perform public.invest_catch_up();

  -- Done before (a retry): report it again, move nothing.
  if exists (select 1 from public.invest_orders where id = p_op) then
    select * into w from public.wallets where user_id = uid;
    select fill_at, fee, price, units, won, (status = 'filled' and done_at is not null and done_at - placed_at < interval '1 second')
      into v_at, v_fee, v_price, v_units, v_won, v_now from public.invest_orders where id = p_op and user_id = uid;
    if v_now then
      return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', coalesce(v_fee, 0),
        'filled', true, 'price', v_price, 'units', v_units, 'won', v_won, 'again', true);
    end if;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', coalesce(v_fee, 0),
      'day', v_at::date);
  end if;

  v_rate := public.invest_fee_rate(uid);
  select coalesce(invest_instant, false) into v_now from public.wallet_settings where id = 1;
  -- With the market shut (099) an order waits for the next trading day's first price, as a real one does:
  -- what the night's news does to the opening price is for those who already held.
  if v_now and not public.invest_trading(now()) then v_now := false; end if;
  if v_now then
    -- The price on the board: the last one made (catch_up above has made every price due).
    select price, at into v_price, v_last from public.invest_prices where theme = p_theme order by at desc limit 1;
    if v_price is null or v_price <= 0 then v_now := false; end if;
  end if;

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
    if v_now then
      v_units := trunc(v_won / v_price, 8);
      if v_units <= 0 then
        -- (too little for any of it: nothing moves)
        update public.wallets set coins = coins + v_won, ver = ver + 1, updated_at = now() where user_id = uid;
        return jsonb_build_object('status', 'amount');
      end if;
      insert into public.invest_orders (id, user_id, theme, side, won, fee, fee_rate, fill_day, fill_at, status, units, price, done_at)
        values (p_op, uid, p_theme, 'buy', v_won, v_fee, v_rate, v_last::date, v_last, 'filled', v_units, v_price, now());
      insert into public.invest_holdings (user_id, theme, units, cost) values (uid, p_theme, v_units, v_won + v_fee)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units,
          cost = invest_holdings.cost + excluded.cost;
    else
      insert into public.invest_orders (id, user_id, theme, side, won, fee, fee_rate, fill_day, fill_at)
        values (p_op, uid, p_theme, 'buy', v_won, v_fee, v_rate, v_at::date, v_at);
    end if;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, p_op, 'invest_buy', -v_won, -v_won, 'ok', 'invest ' || p_theme, w.coins, 'invest');
    if v_fee > 0 then
      update public.wallets set coins = coins - v_fee, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (uid, md5(p_op::text || ':fee')::uuid, 'invest_fee', -v_fee, -v_fee, 'ok',
                'invest ' || p_theme || ' home fee', p_op, w.coins, 'invest');
    end if;
    if v_now then
      return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', v_fee,
        'filled', true, 'price', v_price, 'units', v_units, 'won', v_won);
    end if;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', v_fee,
      'day', v_at::date);
  end if;

  -- Sell: the units leave the holding now and pay at the next price, less
  -- the fee at v_rate then.
  if p_n is null or p_n <= 0 then return jsonb_build_object('status', 'amount'); end if;
  select * into h from public.invest_holdings where user_id = uid and theme = p_theme for update;
  if not found or h.units < p_n then return jsonb_build_object('status', 'short'); end if;
  if not v_now then select price into v_price from public.invest_prices where theme = p_theme order by at desc limit 1; end if;
  if p_n * coalesce(v_price, 10000) > 1000000000 then return jsonb_build_object('status', 'big'); end if;
  v_cost := case when p_n = h.units then h.cost else floor(h.cost * p_n / h.units)::bigint end;
  update public.invest_holdings set units = units - p_n, cost = cost - v_cost where user_id = uid and theme = p_theme;
  if v_now then
    -- Paid now, less the fee (as invest_fill pays a waiting one).
    v_won := floor(p_n * v_price)::bigint;
    v_fee := case when v_rate > 0 and v_won > 0 then least(v_won, ceil(v_won * v_rate)::bigint) else 0 end;
    insert into public.invest_orders (id, user_id, theme, side, units, cost, fee_rate, fill_day, fill_at, status, won, fee, price, done_at)
      values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_rate, v_last::date, v_last, 'filled', v_won, v_fee, v_price, now());
    update public.wallets set coins = coins + v_won, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    if not found then raise exception 'no wallet'; end if;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
      values (uid, md5(p_op::text || ':fill')::uuid, 'invest_sell', v_won, v_won, 'ok', 'invest ' || p_theme, p_op, w.coins, 'invest');
    if v_fee > 0 then
      update public.wallets set coins = coins - v_fee, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (uid, md5(p_op::text || ':fee')::uuid, 'invest_fee', -v_fee, -v_fee, 'ok',
                'invest ' || p_theme || ' home fee', p_op, w.coins, 'invest');
    end if;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', v_fee, 'rate', v_rate,
      'filled', true, 'price', v_price, 'units', p_n, 'won', v_won);
  end if;
  insert into public.invest_orders (id, user_id, theme, side, units, cost, fee_rate, fill_day, fill_at)
    values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_rate, v_at::date, v_at);
  select * into w from public.wallets where user_id = uid;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', 0, 'rate', v_rate,
    'day', v_at::date);
end $$;
revoke all on function public.invest_order(uuid, text, text, numeric) from public, anon;
grant execute on function public.invest_order(uuid, text, text, numeric) to authenticated;

-- Mine (as 087): an order that waits says its day, never the minute (the day's first price is the server's secret).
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
    'moved', exists (select 1 from public.invest_converted c where c.user_id = uid and c.at > now() - interval '14 days'),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('theme', h.theme, 'units', h.units, 'cost', h.cost,
        'value', floor(h.units * coalesce(p.price, 0))) order by h.theme)
      from public.invest_holdings h
      left join lateral (select price from public.invest_prices x where x.theme = h.theme
                         order by at desc limit 1) p on true
      where h.user_id = uid and h.units > 0), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'theme', o.theme, 'side', o.side,
        'won', o.won, 'fee', o.fee, 'units', o.units, 'status', o.status, 'day', o.fill_at::date,
        'fill', to_char(o.fill_at, case when o.status = 'pending' then 'YYYY-MM-DD' else 'YYYY-MM-DD HH24:MI' end), 'price', o.price,
        'at', o.placed_at) order by o.placed_at desc)
      from (select * from public.invest_orders where user_id = uid
            and (status = 'pending' or placed_at > now() - interval '14 days')
            order by placed_at desc limit 30) o), '[]'::jsonb));
end $$;
revoke all on function public.invest_mine() from public, anon;
grant execute on function public.invest_mine() to authenticated;

-- Check:
--   select invest_night_news, invest_big_night from public.wallet_settings;   -- 3, true
--   select public.invest_trading(now());   -- true on a weekday between the day's first price and 15:30
