-- 094: news that adds up (Yozi 2026-12-03: "관련 뉴스를 누적시켜서 곱연산하는 건
-- 어때? … 항상 60%라면 그냥 확률 60%짜리 절반 게임 같아서", "7일 전 뉴스 같은 게
-- 등락률을 결정할 수 있잖아"), market news that moves several sectors at once
-- ("국제유가라던가, 정책 변경으로 다 같이 호재 악재"), news nobody can read
-- ("대표가 길에서 막춤 … 이건 그냥 50%") and, rarely, a ±30% day.
--
--  1. A company's news of the last 7 days adds up. When news comes out about
--     a company, the server counts what actually happened to it lately (each
--     earlier result the same way +1, the other way -1, fading in a straight
--     line to nothing at 7 days; market news that touched its sector counts
--     too) and adds 1 for the news itself: the level, 0 … 3
--     (invest_rumors.lvl, never sent). The chance it comes true is
--     hit^lvl / (hit^lvl + (1-hit)^lvl) with invest_rumor_hit 0.62:
--       level 0: 50%   1: 62%   2: 73%   3: 81%
--     and the size of the move follows the level too:
--       if it comes true   3% → 4% → 3% → 2.5%
--       if it does not     3% → 4% → 6% → 8%   (invest_rumors.miss)
--     so waiting for three in a row is safer but leaves less, and hurts more
--     when it breaks. For an order placed as the news comes out, one piece is
--     worth about +0.96% (level 1), +0.54% (2), +0.54% (3), 0 (0).
--     The game is sent what happened lately ('past': 1 up, -1 down), never the level.
--  2. The second company each time is, 7 times in 10 (invest_story_stick),
--     one that had news in the last 4 days: stories build.
--  3. Market news (kind 'macro', theme 'all', n: which of 8 made-up events,
--     public.invest_macro_sign): about one price in 8 (invest_macro_rate), true
--     invest_rumor_hit of the time, moves the sectors it names 1 to 2% each
--     their own way. Early orders for those sectors' companies are ahead of it
--     like any news.
--  4. Odd news (kind 'odd'): about one a day (invest_odd_rate a price). Up or
--     down 2%, a coin toss; the game is not told which (dir 0) until the
--     price is out; it never counts toward a level.
--  5. A big day (kind 'big'): a warning, or a promise, of something huge
--     (invest_big_rate a price, about 11 a month); invest_big_hit (15%) of
--     them happen, 20 to 30% ("가끔 20%대도"), the rest go a sixth of that
--     (3.4 to 5.1%) the other way. (Half happening, as first proposed, would
--     have paid +13% to whoever ordered on every promise; like this both
--     sides come out about even.) The day's move
--     is still held inside ±invest_cap (30%) of yesterday's close.
--
-- Tune without a release:
--   update public.wallet_settings set invest_rumor_hit = 0.6 where id = 1;   -- flatter
--   update public.wallet_settings set invest_big_rate = 0 where id = 1;     -- no big days
--
-- Run after 091. Safe to run twice.

alter table public.wallet_settings add column if not exists invest_story_stick numeric not null default 0.7
  check (invest_story_stick >= 0 and invest_story_stick <= 1);
alter table public.wallet_settings add column if not exists invest_macro_rate numeric not null default 0.125
  check (invest_macro_rate >= 0 and invest_macro_rate <= 1);
alter table public.wallet_settings add column if not exists invest_odd_rate numeric not null default 0.25
  check (invest_odd_rate >= 0 and invest_odd_rate <= 1);
alter table public.wallet_settings add column if not exists invest_big_rate numeric not null default 0.13
  check (invest_big_rate >= 0 and invest_big_rate <= 1);
alter table public.wallet_settings add column if not exists invest_big_hit numeric not null default 0.15
  check (invest_big_hit >= 0 and invest_big_hit <= 1);
update public.wallet_settings set invest_rumor_hit = 0.62 where id = 1;

alter table public.invest_rumors add column if not exists kind text not null default 'co'
  check (kind in ('co', 'macro', 'odd', 'big'));
alter table public.invest_rumors add column if not exists miss numeric;   -- the move when it does not come true (null: size)
alter table public.invest_rumors add column if not exists lvl numeric;    -- how much news had added up (never sent)
alter table public.invest_rumors drop constraint if exists invest_rumors_size_check;
alter table public.invest_rumors add constraint invest_rumors_size_check check (size > 0 and size <= 0.35);
alter table public.invest_rumors drop constraint if exists invest_rumors_n_check;
alter table public.invest_rumors add constraint invest_rumors_n_check check (n >= 1 and n <= 10);

-- Which way market news n moves a sector when it happens as said upward (0: not at all).
-- 1 oil, 2 interest rates, 3 the won, 4 electric car support, 5 chip export rules,
-- 6 visitor visas, 7 housing plans, 8 rules on games and shows. All made up.
create or replace function public.invest_macro_sign(p_n int, p_sector text) returns int
language sql immutable as $$
  select coalesce(((case p_n
    when 1 then '{"energy":1,"ship":1,"auto":-1,"steel":-1}'
    when 2 then '{"build":1,"bio":1,"ai":1,"bank":-1}'
    when 3 then '{"auto":1,"semi":1,"ship":1,"energy":-1}'
    when 4 then '{"battery":1,"auto":1}'
    when 5 then '{"semi":1,"ai":1}'
    when 6 then '{"beauty":1,"kpop":1}'
    when 7 then '{"build":1,"bank":1,"steel":1}'
    when 8 then '{"game":1,"kpop":1}'
    else '{}' end)::jsonb ->> p_sector)::int, 0)
$$;
revoke all on function public.invest_macro_sign(int, text) from public, anon, authenticated;

-- The move a piece of news made, or will make, signed (for a company's own news;
-- market news: times invest_macro_sign for the sector).
create or replace function public.invest_rumor_move(ru public.invest_rumors) returns numeric
language sql immutable as $$
  select case when ru.truth then ru.dir * ru.size else -ru.dir * coalesce(ru.miss, ru.size) end
$$;
revoke all on function public.invest_rumor_move(public.invest_rumors) from public, anon, authenticated;

-- What happened to a company in the 7 days before the price at p_at, oldest
-- first: [[way (1 up, -1 down), weight (1 just now … 0 at 7 days)], …].
-- Its own news and big days, and market news that touched its sector; odd news never.
create or replace function public.invest_past(p_theme text, p_at timestamp) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_array(q.way, q.w) order by q.at), '[]'::jsonb) from (
    select x.at, sign(public.invest_rumor_move(x) * (case when x.kind = 'macro' then public.invest_macro_sign(x.n, t.sector) else 1 end))::int as way,
           round(greatest(0, 1 - extract(epoch from (p_at - x.at)) / 604800.0)::numeric, 3) as w
    from public.invest_rumors x, public.invest_themes t
    where t.id = p_theme and x.at < p_at and x.at > p_at - interval '7 days'
      and ((x.theme = p_theme and x.kind in ('co', 'big')) or (x.kind = 'macro' and public.invest_macro_sign(x.n, t.sector) <> 0))
  ) q
$$;
revoke all on function public.invest_past(text, timestamp) from public, anon, authenticated;

-- The level of new news saying p_dir about a company: 1 for itself, plus what
-- happened lately the same way, minus the other way; 0 … 3.
create or replace function public.invest_level(p_theme text, p_dir int, p_at timestamp) returns numeric
language sql stable security definer set search_path = public as $$
  select round(greatest(0, least(3, 1 + coalesce(sum((e ->> 0)::int * p_dir * (e ->> 1)::numeric), 0))), 3)
  from jsonb_array_elements(public.invest_past(p_theme, p_at)) e
$$;
revoke all on function public.invest_level(text, int, timestamp) from public, anon, authenticated;

-- The sizes at a level: [if true, if not]. 0: 3/3, 1: 4/4, 2: 3/6, 3: 2.5/8 (%), straight lines between.
create or replace function public.invest_level_size(p_lvl numeric, p_true boolean) returns numeric
language sql immutable as $$
  select round((case
    when p_true then case when p_lvl <= 1 then 0.03 + 0.01 * p_lvl when p_lvl <= 2 then 0.04 - 0.01 * (p_lvl - 1) else 0.03 - 0.005 * (p_lvl - 2) end
    else case when p_lvl <= 1 then 0.03 + 0.01 * p_lvl else 0.04 + 0.02 * (p_lvl - 1) end end)::numeric, 4)
$$;
revoke all on function public.invest_level_size(numeric, boolean) from public, anon, authenticated;

-- The part of the news an order placed at p_placed is ahead of (as 091), now
-- with market news for the company's sector on top.
create or replace function public.invest_rumor_edge(p_theme text, p_at timestamp, p_placed timestamptz) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare
  ru public.invest_rumors;
  sec text;
  f timestamp;
  k numeric;
  m numeric := 0;
  sg int;
begin
  select sector into sec from public.invest_themes where id = p_theme;
  for ru in select * from public.invest_rumors x where x.at = p_at and (x.theme = p_theme or x.kind = 'macro') loop
    sg := case when ru.kind = 'macro' then public.invest_macro_sign(ru.n, sec) else 1 end;
    continue when sg = 0 or (ru.kind <> 'macro' and ru.theme <> p_theme);
    f := public.invest_rumor_from(ru.at, ru.made_at);
    continue when f >= ru.at;
    k := extract(epoch from (ru.at - (p_placed at time zone 'Asia/Seoul'))) / extract(epoch from (ru.at - f));
    k := greatest(0, least(1, k));
    m := m + k * sg * public.invest_rumor_move(ru);
  end loop;
  return round(m, 6);
end $$;
revoke all on function public.invest_rumor_edge(text, timestamp, timestamptz) from public, anon, authenticated;

-- Making prices (as 091): news by level, market news, odd news, big days.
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
          select * into ru from public.invest_rumors x where x.at = d and x.theme = t.id and x.kind <> 'macro';
          if found then r := r + public.invest_rumor_move(ru); end if;
        else
          -- A sector: a quarter of a day's drift and lean (the operators'
          -- trend, the market's mood and its own lean of these days), half of its spread: four of these
          -- make a day like 079's one.
          r := s.invest_drift / 4 + t.vol * (0.25 * (t.trend + mood + t.auto) / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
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
    -- News for the next price. A company, and a second that is most often one
    -- already in the news these days; what has added up for each sets its odds and size.
    nd := public.invest_next_at(d at time zone 'Asia/Seoul');
    if random() < s.invest_rumor_rate then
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
        lv := public.invest_level(cid, way, nd);
        hit := power(s.invest_rumor_hit, lv) / (power(s.invest_rumor_hit, lv) + power(1 - s.invest_rumor_hit, lv));
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind)
          values (nd, cid, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co')
          on conflict do nothing;
      end loop;
      pick := '{}';
    end if;
    -- Market news: several sectors at once.
    if random() < s.invest_macro_rate then
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 8)::int,
               random() < s.invest_rumor_hit, round((0.01 + random() * 0.01)::numeric, 4), 'macro'
        from public.invest_themes x where x.composite and not x.inverse and x.active limit 1
      on conflict do nothing;
    end if;
    -- Odd news: a coin toss nobody can read (dir is the way it will go; the game is not told).
    if random() < s.invest_odd_rate then
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 10)::int, true, 0.02, 'odd'
        from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) x   -- (the draw in its own query: an ORDER BY random() beside these would hand them its own number)
      on conflict do nothing;
    end if;
    -- A big day in the air: few of them happen.
    if random() < s.invest_big_rate then
      sz := round((0.20 + random() * 0.10)::numeric, 4);
      insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, kind)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
               random() < s.invest_big_hit, sz, round(sz * 0.17, 4), 'big'
        from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) x
      on conflict do nothing;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 091): each piece of news with its kind and what happened to the company lately.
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
    'rumors', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'kind', x.kind,
        'dir', case when x.kind = 'odd' then 0 else x.dir end, 'n', x.n,
        'past', case when x.kind = 'co' then (select coalesce(jsonb_agg(e -> 0), '[]'::jsonb) from jsonb_array_elements(public.invest_past(x.theme, x.at)) e) end,
        'from', to_char(public.invest_rumor_from(x.at, x.made_at), 'YYYY-MM-DD HH24:MI:SS')) order by (x.kind = 'macro') desc, x.theme)
      from public.invest_rumors x where x.at = public.invest_next_at(now())
        and (now() at time zone 'Asia/Seoul') >= x.at - interval '90 minutes'), '[]'::jsonb),
    -- how the news about the price just made came out (the price is out, so it is no secret now)
    'results', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'kind', x.kind, 'dir', x.dir, 'n', x.n, 'truth', x.truth)
        order by (x.kind = 'macro') desc, x.theme)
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

-- The news of the last days (as 090), with its kind; odd news keeps its way until the price is out.
create or replace function public.invest_news(p_days int default 31) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d timestamp;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('at', to_char(x.at, 'YYYY-MM-DD HH24:MI'), 'theme', x.theme, 'kind', x.kind,
        'dir', case when x.kind = 'odd' and x.at > d then 0 else x.dir end, 'n', x.n,
        'truth', case when x.at <= d then x.truth end) order by x.at desc, x.theme)
      from (select * from public.invest_rumors r
            where r.at >= (d - make_interval(days => greatest(1, least(92, coalesce(p_days, 31)))))
              and (r.at <= d or (now() at time zone 'Asia/Seoul') >= r.at - interval '90 minutes')
            order by r.at desc limit 300) x), '[]'::jsonb));
end $$;
revoke all on function public.invest_news(int) from public, anon;
grant execute on function public.invest_news(int) to authenticated;

-- Check:
--   select invest_rumor_hit, invest_story_stick, invest_macro_rate, invest_odd_rate, invest_big_rate, invest_big_hit from public.wallet_settings;
--   -- 0.62, 0.7, 0.125, 0.25, 0.13, 0.15
--   select public.invest_level_size(1, true), public.invest_level_size(3, false);   -- 0.0400, 0.0800
