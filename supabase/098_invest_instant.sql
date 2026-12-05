-- 098: orders fill at once, and each company's price changes when nobody knows
-- (Yozi 2026-12-03: "주식체결이 실시간으로 안되는건 좀아쉬운데", "장중 8번
-- 시간을 정하지않고 바뀌게", "최소1번 최대 8번", "종목마다 다르게").
--
-- 1. An order fills as it is placed, at the price on the board (the last one
--    made). A price changes only when one is made, so buying and selling in
--    between moves nothing: whoever holds across a change takes what it
--    brings. (A price that crept towards the news in between would be free
--    money: buy as the news comes out, sell before the price.) Being early no
--    longer matters; ordering before the change does, and nobody knows when
--    that is. Orders already waiting fill at the next market moment, as before.
-- 2. The market moves at invest_pool (16) moments a weekday, at minutes the
--    server alone knows, between 09:00 and 15:30 (Korean time). Each company
--    takes invest_min_prices to invest_max_prices (1 to 8) of the day's
--    moments for its own, drawn afresh every day: only then does its price
--    change, by more on a day it changes seldom, so every day moves as much as
--    before. The index (and its inverse) moves at every moment, with the
--    companies that did.
-- 3. News is about its company's own next price, whenever that is (in ten
--    minutes, or tomorrow). A little less of it a day than before (7 for 8): everyone who
--    orders before the price gets its whole move now, and following every
--    piece of good news should stay under +2% a day (worked out: +1.9%).
-- The game is never told a time to come: a price says when it was made once
-- it is out, and news is kept by a key that says nothing (invest_key).
--
-- Needs 097. Safe to run twice. To go back to waiting orders:
--   update public.wallet_settings set invest_instant = false where id = 1;
-- Busier companies: update public.wallet_settings set invest_min_prices = 4 where id = 1;

alter table public.wallet_settings add column if not exists invest_instant boolean not null default true;
alter table public.wallet_settings add column if not exists invest_pool int not null default 16;
alter table public.wallet_settings add column if not exists invest_min_prices int not null default 1;
alter table public.wallet_settings add column if not exists invest_max_prices int not null default 8;
alter table public.invest_state add column if not exists salt text;
alter table public.invest_state add column if not exists free_from timestamp;   -- (Korean wall clock) prices after this come at times of the server's own
update public.invest_state set salt = gen_random_uuid()::text || gen_random_uuid()::text where id = 1 and salt is null;
update public.invest_state set free_from = now() at time zone 'Asia/Seoul' where id = 1 and free_from is null;

create or replace function public.invest_hash(p text) returns bigint
language sql immutable as $$
  select ('x' || substr(md5(p), 1, 8))::bit(32)::bigint
$$;

-- A day's market moments. Until free_from the four of 081 (10:30, 12:00,
-- 13:30, 15:30); after it invest_pool of them: the market's 390 minutes from
-- 09:00 cut in that many parts, a minute drawn in each. All from a secret only
-- the server holds (invest_state.salt): the same every time it is asked, never
-- to be worked out from outside.
create or replace function public.invest_day_times(p_day date) returns timestamp[]
language plpgsql stable security definer set search_path = public as $$
declare
  k text;
  f timestamp;
  n int;
  i int;
  a int;
  b int;
  x timestamp;
  ts timestamp[] := '{}';
  t time;
begin
  if extract(isodow from p_day) > 5 then return ts; end if;
  select salt, free_from into k, f from public.invest_state where id = 1;
  if k is null or f is null or p_day <= f::date then
    foreach t in array array[time '10:30', time '12:00', time '13:30', time '15:30'] loop
      if k is null or f is null or p_day + t <= f then ts := ts || (p_day + t); end if;
    end loop;
    if k is null or f is null or p_day < f::date then return ts; end if;
  end if;
  select greatest(8, least(24, coalesce(invest_pool, 16))) into n from public.wallet_settings where id = 1;
  for i in 1..n loop
    a := round((i - 1) * 390.0 / n)::int; b := round(i * 390.0 / n)::int;   -- this part, in minutes from 09:00
    x := p_day + time '09:00' + make_interval(mins => a + 1 + (public.invest_hash(k || ':t:' || p_day::text || ':' || i::text) % (b - a))::int);
    if x > f then ts := ts || x; end if;
  end loop;
  return ts;
end $$;
revoke all on function public.invest_day_times(date) from public, anon, authenticated;

-- The moments of p_day a theme's own price changes at: every one for the
-- index, its inverse and the sectors; for a company the old four until
-- free_from, then invest_min_prices … invest_max_prices of the day's, its own
-- draw (how many, and which).
create or replace function public.invest_theme_times(p_theme text, p_day date) returns timestamp[]
language plpgsql stable security definer set search_path = public as $$
declare
  k text;
  f timestamp;
  lo int;
  hi int;
  n int;
  ts timestamp[] := public.invest_day_times(p_day);
begin
  if not exists (select 1 from public.invest_themes where id = p_theme and sector is not null) then return ts; end if;
  select salt, free_from into k, f from public.invest_state where id = 1;
  if k is null or f is null or p_day < f::date then return ts; end if;
  select greatest(1, least(24, coalesce(invest_min_prices, 1))), greatest(1, least(24, coalesce(invest_max_prices, 8))) into lo, hi
    from public.wallet_settings where id = 1;
  hi := greatest(lo, hi);
  n := lo + (public.invest_hash(k || ':n:' || p_theme || ':' || p_day::text) % (hi - lo + 1))::int;
  return (select coalesce(array_agg(y.x order by y.x), '{}') from (
    select x from unnest(ts) x where x <= f
    union all
    (select x from unnest(ts) x where x > f order by public.invest_hash(k || ':p:' || p_theme || ':' || x::text), x limit n)) y);
end $$;
revoke all on function public.invest_theme_times(text, date) from public, anon, authenticated;

-- The first market moment after p_at.
create or replace function public.invest_next_at(p_at timestamptz) returns timestamp
language plpgsql stable security definer set search_path = public as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  x timestamp;
  i int;
begin
  for i in 0..40 loop
    foreach x in array public.invest_day_times(k::date + i) loop
      if k < x then return x; end if;
    end loop;
  end loop;
  return null;
end $$;

-- The latest market moment that has passed by p_at.
create or replace function public.invest_last_at(p_at timestamptz) returns timestamp
language plpgsql stable security definer set search_path = public as $$
declare
  k timestamp := p_at at time zone 'Asia/Seoul';
  ts timestamp[];
  i int;
  j int;
begin
  for i in 0..40 loop
    ts := public.invest_day_times(k::date - i);
    for j in reverse coalesce(array_length(ts, 1), 0)..1 loop
      if k >= ts[j] then return ts[j]; end if;
    end loop;
  end loop;
  return null;
end $$;
-- (asked straight, these would give the minute away)
revoke all on function public.invest_next_at(timestamptz) from public, anon, authenticated;
revoke all on function public.invest_last_at(timestamptz) from public, anon, authenticated;

-- A theme's own first price after p_at.
create or replace function public.invest_theme_next(p_theme text, p_at timestamp) returns timestamp
language plpgsql stable security definer set search_path = public as $$
declare
  x timestamp;
  i int;
begin
  for i in 0..40 loop
    foreach x in array public.invest_theme_times(p_theme, p_at::date + i) loop
      if p_at < x then return x; end if;
    end loop;
  end loop;
  return null;
end $$;
revoke all on function public.invest_theme_next(text, timestamp) from public, anon, authenticated;

-- A name for a price time the game can keep a piece of news by (the same
-- sentence before and after its price) that says nothing of when it is.
create or replace function public.invest_key(p_at timestamp) returns text
language sql stable security definer set search_path = public as $$
  select case when p_at <= coalesce((select free_from from public.invest_state where id = 1), 'infinity')
    then to_char(p_at, 'YYYY-MM-DD HH24:MI')
    else substr(md5((select salt from public.invest_state where id = 1) || ':k:' || p_at::text), 1, 12) end
$$;
revoke all on function public.invest_key(timestamp) from public, anon, authenticated;

-- News drawn for a price time there no longer is: about its company's next price instead.
update public.invest_rumors r
  set at = case when r.kind = 'macro' then public.invest_next_at(now()) else public.invest_theme_next(r.theme, now() at time zone 'Asia/Seoul') end
  where r.at > (select free_from from public.invest_state where id = 1)
    and not (r.at = any (public.invest_day_times(r.at::date)))
    and not exists (select 1 from public.invest_rumors x where x.theme = r.theme
      and x.at = case when r.kind = 'macro' then public.invest_next_at(now()) else public.invest_theme_next(r.theme, now() at time zone 'Asia/Seoul') end);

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
    if random() < least(1, s.invest_rumor_rate * kn) then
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
    if random() < least(1, s.invest_big_rate * kn) then
      sz := round((0.20 + random() * 0.10)::numeric, 4);
      insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, kind, show_at)
        select x.na, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
               random() < s.invest_big_hit, sz, round(sz * 0.17, 4), 'big',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * greatest(0, extract(epoch from (x.na - d)) - s.invest_news_gap * 60))) end
        from (select y.id, public.invest_theme_next(y.id, d) as na from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) y) x
        where x.na is not null
      on conflict do nothing;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 097): orders fill at once, and no word of when prices come.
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

-- The news of the last days (as 097): news still to come out says when it was told, never when its price is.
create or replace function public.invest_news(p_days int default 31) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d timestamp;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('at', to_char(case when x.at <= d then x.at else public.invest_news_from(x.at, x.show_at, x.made_at) end, 'YYYY-MM-DD HH24:MI'),
        'key', public.invest_key(x.at), 'theme', x.theme, 'kind', x.kind,
        'dir', case when x.kind = 'odd' and x.at > d then 0 else x.dir end, 'n', x.n,
        'truth', case when x.at <= d then x.truth end) order by x.at desc, x.theme)
      from (select * from public.invest_rumors r
            where r.at >= (d - make_interval(days => greatest(1, least(92, coalesce(p_days, 31)))))
              and (r.at <= d or (now() at time zone 'Asia/Seoul') >= public.invest_news_from(r.at, r.show_at, r.made_at))
            order by r.at desc limit 300) x), '[]'::jsonb));
end $$;
revoke all on function public.invest_news(int) from public, anon;
grant execute on function public.invest_news(int) to authenticated;

-- Buy or sell (as 087): at once at the price on the board, or waiting for the next (invest_instant off).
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

-- A company's last prices (a row at every market moment now: more of them).
create or replace function public.invest_history(p_theme text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', day, 'at', to_char(at, 'YYYY-MM-DD HH24:MI'),
    'price', price, 'change', change) order by at), '[]'::jsonb)
  from (select day, at, price, change from public.invest_prices where theme = p_theme
        order by at desc limit 320) x
$$;
revoke all on function public.invest_history(text) from public, anon;
grant execute on function public.invest_history(text) to authenticated;

-- Check:
--   select invest_instant, invest_pool, invest_min_prices, invest_max_prices from public.wallet_settings;   -- true, 16, 1, 8
--   select free_from from public.invest_state;   -- when this was first run (Korean time)
--   (operators only, never tell) tomorrow's moments: select public.invest_day_times(current_date + 1);
