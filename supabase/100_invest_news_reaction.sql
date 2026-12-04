-- Modu Seoul: the market moves on news the moment it comes out (Yozi 2026-12-04).
--
-- "이미 뉴스가 나온 순간 1% 정도 오르거나 내린 걸 반영해 줘야 되지 않을까?"
-- "원래 주식은 뉴스 보고 사도 손해일 수 있잖아." / "니가 한번 최적화된 주식 시스템을 구상해서 짜 볼래?"
--
-- Until now good news was worth following blind: bought when it came out, it
-- gained 0.7% on average (62% right, 3% either way), about 1.9% a day for
-- someone who followed it all. Nothing to judge. Now:
--
--  * When a piece of company news comes out, its company's price moves its
--    way at once: anything from nothing to 1.5% (invest_jump_max), drawn with
--    the news and independent of whether it is true.
--  * That move is taken out of what the news does later, so in all the price
--    ends where it would have: true +3%, not true -3% (the stacked ones as 096).
--  * On average that is what a piece of news was worth (0.75% against 0.7%),
--    so bought blind, news earns nothing. What is left is reading: news the
--    market made little of is still worth buying; news it ran ahead on is
--    late; and bad news it fell too far on can be picked up. The line between
--    them is not told.
--    (A local run of 307 trading days: all good news bought once out +0.02%
--    a piece; those that had moved under 0.4% +0.49%, over 0.9% -0.75%; bad
--    news bought after a fall over 0.9% +0.29%. Picking well, about 0.7% a day.)
--  * With the market shut (the night's news, or before the day's first price)
--    the move lands at the next moment, before the orders that waited fill.
--  * Market news and odd news do not move anything early (an odd one would
--    give its way away), nor does a big day's: it is told in the night and
--    lands at the open in one go (099).
--
-- A move between two market moments is a price of its own in invest_prices (at
-- the second the news came out); the index takes no notice of it.
--
-- Sent to the game: for news already out, how far its company moved on it
-- ('jump'), which the board shows anyway. Never the worth, the odds or the times.
--
-- Back to 099's way:  update public.wallet_settings set invest_jump_max = 0 where id = 1;
--
-- Run once in the Supabase SQL editor (after 099). Safe to run again.

alter table public.wallet_settings add column if not exists invest_jump_max numeric not null default 0.015;
alter table public.invest_rumors add column if not exists jump numeric;          -- how far the market moves on it when it comes out (signed; null: not at all)
alter table public.invest_rumors add column if not exists jumped_at timestamp;   -- when it did

-- What a piece of news still does at its price: all of it, less what the market made of it already.
create or replace function public.invest_rumor_rest(ru public.invest_rumors) returns numeric
language sql immutable as $$
  select public.invest_rumor_move(ru) - case when ru.jumped_at is not null then coalesce(ru.jump, 0) else 0 end
$$;
revoke all on function public.invest_rumor_rest(public.invest_rumors) from public, anon, authenticated;

-- News that has come out while the market trades, up to p_until (Korean wall clock): each moves its
-- company at the second it came out, a price of its own. News that came out with the market shut is
-- left for the next market moment (invest_catch_up).
create or replace function public.invest_news_jumps(p_until timestamp) returns void
language plpgsql security definer set search_path = public as $$
declare
  ru record;
  s public.wallet_settings;
  ts timestamp[];
  prev numeric;
  base numeric;
  p numeric;
  vol numeric;
  told smallint;
begin
  if not exists (select 1 from public.invest_rumors x where x.jumped_at is null and x.jump is not null
                   and x.at > p_until - interval '6 days' and public.invest_news_from(x.at, x.show_at, x.made_at) <= p_until) then
    return;
  end if;
  perform 1 from public.invest_state where id = 1 for update;
  select * into s from public.wallet_settings where id = 1;
  for ru in select x.*, public.invest_news_from(x.at, x.show_at, x.made_at) as f from public.invest_rumors x
              where x.jumped_at is null and x.jump is not null and x.at > p_until - interval '6 days'
                and public.invest_news_from(x.at, x.show_at, x.made_at) <= p_until
              order by public.invest_news_from(x.at, x.show_at, x.made_at), x.theme loop
    continue when ru.f >= ru.at;   -- (out no sooner than its price: nothing to do early)
    ts := public.invest_day_times(ru.f::date);
    continue when not (coalesce(array_length(ts, 1), 0) > 0 and ru.f >= ts[1] and ru.f < ru.f::date + time '15:30');
    if ru.jump = 0 or exists (select 1 from public.invest_prices x where x.theme = ru.theme and x.at >= ru.f) then
      -- (nothing to move, or a price made since: let it be)
      update public.invest_rumors set jump = 0, jumped_at = ru.f where at = ru.at and theme = ru.theme;
      continue;
    end if;
    select price into prev from public.invest_prices where theme = ru.theme and at < ru.f order by at desc limit 1;
    continue when prev is null;
    select price into base from public.invest_prices where theme = ru.theme and day < ru.f::date order by at desc limit 1;
    if base is null then select price into base from public.invest_prices where theme = ru.theme order by at limit 1; end if;
    p := prev * (1 + ru.jump);
    p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
    p := greatest(round(p / public.invest_tick(p)) * public.invest_tick(p), 1);
    select t.vol into vol from public.invest_themes t where t.id = ru.theme;
    select news into told from public.invest_prices where theme = ru.theme and day = ru.f::date and news > 0 limit 1;
    insert into public.invest_prices (theme, day, at, price, change, news)
      values (ru.theme, ru.f::date, ru.f, p, round(p / base - 1, 6),
              case when abs(p / base - 1) > vol then coalesce(told, 1 + floor(random() * 3)::int) else 0 end)
      on conflict do nothing;
    -- (what it really moved, on the board's price steps: that is what comes off later)
    update public.invest_rumors set jump = round(p / prev - 1, 6), jumped_at = ru.f where at = ru.at and theme = ru.theme;
  end loop;
end $$;
revoke all on function public.invest_news_jumps(timestamp) from public, anon, authenticated;

-- News out before this was run has been traded on at the old prices: it does not move anything now.
-- (jump stays null for it.)

-- Prices and news (as 099, with the market's move on news as it comes out).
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
  if have is not null and have >= last_at then
    perform public.invest_news_jumps((now() at time zone 'Asia/Seoul')::timestamp);
    return have;
  end if;

  perform 1 from public.invest_state where id = 1 for update;
  select max(at) into have from public.invest_days;   -- again, now that it's ours
  if have is not null and have >= last_at then
    perform public.invest_news_jumps((now() at time zone 'Asia/Seoul')::timestamp);
    return have;
  end if;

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
    perform public.invest_news_jumps(d - interval '1 second');   -- (what came out before this moment, in its order)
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
            if found then r := r + public.invest_rumor_rest(ru); end if;
          else
            r := mac;   -- not its moment: the price stands (but for market news)
            -- … and for a big day told overnight (099): it lands at the day's first moment, whoever's it is.
            select * into ru from public.invest_rumors x where x.at = d and x.theme = t.id and x.kind = 'big';
            if found then r := r + public.invest_rumor_rest(ru); end if;
          end if;
          -- News that came out since the last moment with the market shut (in the night, or before
          -- the day's first price) moves its company now, as much as the market made of it (100).
          for ru in select * from public.invest_rumors x where x.theme = t.id and x.jumped_at is null and x.jump is not null
                      and x.at > d and public.invest_news_from(x.at, x.show_at, x.made_at) <= d loop
            r := r + ru.jump;
            update public.invest_rumors set jumped_at = d where at = ru.at and theme = ru.theme;
          end loop;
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
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind, show_at, jump)
          values (na, cid, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co',
                  case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end,
                  way * round((random() * s.invest_jump_max)::numeric, 4))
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
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind, show_at, jump)
          values (c.na, c.id, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co',
                  cl + make_interval(secs => floor(random() * span)),
                  way * round((random() * s.invest_jump_max)::numeric, 4))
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
  perform public.invest_news_jumps((now() at time zone 'Asia/Seoul')::timestamp);
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 098): for news already out, how far its company moved on it.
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
    'next', null,   -- (when a price comes next is nobody's to know)
    'times', '[]'::jsonb,
    'fee', greatest(0, least(0.2, coalesce((select invest_home_fee from public.wallet_settings where id = 1), 0.01))),
    'desk', public.invest_at_desk(uid),
    'instant', coalesce((select invest_instant from public.wallet_settings where id = 1), false),
    'mood', (select mood from public.invest_state where id = 1),
    'mood_day', (select to_char(mood_day, 'YYYY-MM-DD') from public.invest_state where id = 1),
    -- (news comes out at its own time, about its company's next price, whenever that is)
    'rumors', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'kind', x.kind,
        'dir', case when x.kind = 'odd' then 0 else x.dir end, 'n', x.n,
        'past', case when x.kind = 'co' then (select coalesce(jsonb_agg(e -> 0), '[]'::jsonb) from jsonb_array_elements(public.invest_past(x.theme, x.at)) e) end,
        'key', public.invest_key(x.at),
        'jump', case when x.jumped_at is not null and x.kind <> 'odd' then x.jump end,   -- (how far the price moved on it: anyone can see that on the board)
        'shown', to_char(public.invest_news_from(x.at, x.show_at, x.made_at), 'YYYY-MM-DD HH24:MI')) order by (x.kind = 'macro') desc, x.theme)
      from public.invest_rumors x where x.at > d
        and (now() at time zone 'Asia/Seoul') >= public.invest_news_from(x.at, x.show_at, x.made_at)), '[]'::jsonb),
    -- how the news about the prices just made came out (the last three market moments': they are out, so no secret now)
    'results', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'kind', x.kind, 'dir', x.dir, 'n', x.n, 'truth', x.truth, 'key', public.invest_key(x.at))
        order by x.at desc, (x.kind = 'macro') desc, x.theme)
      from public.invest_rumors x where x.at <= d
        and x.at >= coalesce((select y.at from public.invest_days y order by y.at desc offset 2 limit 1), d)), '[]'::jsonb),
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
--   select invest_jump_max from public.wallet_settings;   -- 0.015
