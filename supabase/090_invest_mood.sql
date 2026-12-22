-- 090: investing: signs to read (지표). The whole market leans with the Bank
-- of Korea's News Sentiment Index (시장 분위기), each sector has a trend of
-- its own that lasts a few days (추세), and rumours go round before a price
-- (소문 뉴스).
-- Run once, after 087_invest_stocks.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again. Then store the ECOS key (below): until a
-- key is stored nothing is fetched and the market has no lean, as before.
--
-- Yozi 2026-12-02: "실제 한국주가랑 비슷하게 가면 좋은데". Real share prices
-- and indexes can't be used (the exchange's rights; the public index feed
-- forbids changes and commercial use). The Bank of Korea's News Sentiment
-- Index (뉴스심리지수, ECOS 523Y001, daily, an experimental statistic made by
-- the Bank itself from news articles, 100 = its long-run average) may be
-- used with its source named and, when processed, said to be processed: the
-- game says both where the mood is shown.
--   * Once a day at most the server asks ECOS for the last weeks of the
--     index (invest_mood_refresh, tried when someone opens the market, at
--     most every 6 hours, never while prices are being made).
--   * Mood = (the newest value - the average of the 20 values before it) / 6,
--     kept within -2 … 2: whether the news is brighter or darker than it
--     has been lately. Over the last year that number has a spread of
--     about 1 and averages 0, so it leans neither way in the long run.
--   * Every sector's lean at a price time is its own trend (operators'
--     /흐름, as before) plus mood x wallet_settings.invest_mood_weight (0.6).
--     A mood of 1 is worth six tenths of a 상승.
--   * No value of the index is copied into a price: only this lean. The
--     index itself is published a few days late, so the mood is the news of
--     a few days ago.
--
-- Trends and rumours (Yozi 2026-12-02: "진짜 순수하게 운으로 하는 건데, 게임
-- 내에서 지표가 조금이라도 있으면 좋겠는데"; picked "추세 + 소문 뉴스"):
--   * 추세: every sector has a hidden lean of its own (invest_themes.auto,
--     -1.5 … 1.5, most often small: wallet_settings.invest_auto_size, 0.8)
--     that the server redraws every 3 to 7 days. A sector that has begun to rise is a little more likely to keep
--     rising for a few days: the chart is worth reading. It adds to the
--     operators' /흐름 and the market's mood.
--   * 소문: after a price is made, the server may start a rumour about one
--     company (sometimes two) for the NEXT price: "○○ 대형 수주 소문", up or
--     down. Whether it is true is drawn then and kept on the server
--     (invest_rumors.truth, never sent to the game): true
--     wallet_settings.invest_rumor_hit of the time (0.65). At the next price
--     the company moves 2 to 5% the rumoured way if true, the other way if
--     not, on top of its usual move. Orders still fill at that next price.
--     (So an order placed on a rumour fills at the price that already has
--     the rumour's move in it: following one earns nothing by itself. 091
--     makes an early order worth more.) Change the odds without a release:
--       update public.wallet_settings set invest_rumor_hit = 0.6 where id = 1;
--     (0.5 makes rumours worthless; invest_rumor_rate 0 stops them.)
--
-- The ECOS key (free, from https://ecos.bok.or.kr → Open API → 인증키 신청).
-- Store it once, as the project owner, in the SQL Editor; it is kept in
-- Supabase Vault, never in this repository or the game:
--   select vault.create_secret('<your key>', 'ecos_key', 'Bank of Korea ECOS Open API key');
-- To change it later:
--   select vault.update_secret((select id from vault.secrets where name = 'ecos_key'), '<new key>');
-- To switch the mood off: update public.wallet_settings set invest_mood_weight = 0 where id = 1;
--
-- Check: select public.invest_mood_refresh(true);   -- asks now; answers what it did
--        select mood, mood_day, mood_at, mood_note from public.invest_state;
--        select * from public.invest_mood order by day desc limit 25;

create extension if not exists http with schema extensions;

alter table public.wallet_settings add column if not exists invest_mood_weight numeric not null default 0.6
  check (invest_mood_weight >= 0 and invest_mood_weight <= 2);
alter table public.invest_state add column if not exists mood numeric not null default 0 check (mood between -2 and 2);
alter table public.invest_state add column if not exists mood_day date;          -- the newest index day it was made from
alter table public.invest_state add column if not exists mood_at timestamptz;    -- when it was last made
alter table public.invest_state add column if not exists mood_try_at timestamptz; -- when ECOS was last asked
alter table public.invest_state add column if not exists mood_note text;         -- what the last try did

alter table public.wallet_settings add column if not exists invest_rumor_hit numeric not null default 0.65
  check (invest_rumor_hit >= 0 and invest_rumor_hit <= 1);
alter table public.wallet_settings add column if not exists invest_rumor_rate numeric not null default 0.6
  check (invest_rumor_rate >= 0 and invest_rumor_rate <= 1);   -- the chance a price time has a rumour before it
alter table public.wallet_settings add column if not exists invest_auto_size numeric not null default 0.8
  check (invest_auto_size >= 0 and invest_auto_size <= 2);   -- how strong sectors' own leans usually are (0: none)
alter table public.invest_themes add column if not exists auto numeric not null default 0 check (auto between -1.5 and 1.5);
alter table public.invest_themes add column if not exists auto_until date;   -- the last day of this lean

-- Rumours: one row a company and price time. truth is the server's alone.
create table if not exists public.invest_rumors (
  at timestamp not null,          -- the price time it is about (Korean wall clock)
  theme text not null references public.invest_themes (id),
  dir smallint not null check (dir in (-1, 1)),    -- what the rumour says
  n smallint not null default 1,                   -- which words (1-3)
  truth boolean not null,                          -- whether it is so (never sent to the game)
  size numeric not null check (size > 0 and size <= 0.1),
  made_at timestamptz not null default now(),
  primary key (at, theme)
);
alter table public.invest_rumors enable row level security;
revoke all on public.invest_rumors from anon, authenticated;

-- The index as received (source: Bank of Korea ECOS, 523Y001 뉴스심리지수).
create table if not exists public.invest_mood (
  day date primary key,
  value numeric not null,
  fetched_at timestamptz not null default now()
);
alter table public.invest_mood enable row level security;
revoke all on public.invest_mood from anon, authenticated;

-- Mood from the values stored: (newest - average of the 20 before) / 6,
-- within -2 … 2. Null with fewer than 11 earlier values.
create or replace function public.invest_mood_from_values() returns numeric
language sql stable security definer set search_path = public as $$
  with v as (select day, value, row_number() over (order by day desc) n from public.invest_mood)
  select case when (select count(*) from v where n between 2 and 21) < 11 then null
              else greatest(-2, least(2, round(((select value from v where n = 1)
                   - (select avg(value) from v where n between 2 and 21)) / 6, 3))) end
$$;
revoke all on function public.invest_mood_from_values() from public, anon, authenticated;

-- Ask ECOS for the last 45 days and remake the mood. Tried at most every 6
-- hours unless p_force. Answers what happened ('fresh', 'no key', 'waiting',
-- 'http 500', 'no rows', an error's text); never raises.
create or replace function public.invest_mood_refresh(p_force boolean default false) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  st public.invest_state;
  k text;
  url text;
  res record;
  body jsonb;
  n int := 0;
  m numeric;
  note text;
begin
  select * into st from public.invest_state where id = 1;
  if not p_force and st.mood_try_at is not null and st.mood_try_at > now() - interval '6 hours' then return 'waiting'; end if;
  -- One asker at a time, and the time of this try on record before asking.
  update public.invest_state set mood_try_at = now()
    where id = 1 and (p_force or mood_try_at is null or mood_try_at <= now() - interval '6 hours');
  if not found then return 'waiting'; end if;
  begin
    select decrypted_secret into k from vault.decrypted_secrets where name = 'ecos_key' limit 1;
    if k is null or btrim(k) = '' then
      note := 'no key';
    else
      url := 'https://ecos.bok.or.kr/api/StatisticSearch/' || btrim(k) || '/json/kr/1/60/523Y001/D/'
        || to_char((now() at time zone 'Asia/Seoul')::date - 45, 'YYYYMMDD') || '/'
        || to_char((now() at time zone 'Asia/Seoul')::date, 'YYYYMMDD');
      perform http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000');
      select status, content into res from http_get(url);
      if res.status <> 200 then
        note := 'http ' || res.status;
      else
        body := res.content::jsonb;
        insert into public.invest_mood (day, value)
          select to_date(r ->> 'TIME', 'YYYYMMDD'), (r ->> 'DATA_VALUE')::numeric
          from jsonb_array_elements(coalesce(body -> 'StatisticSearch' -> 'row', '[]'::jsonb)) r
          where r ->> 'TIME' ~ '^\d{8}$' and r ->> 'DATA_VALUE' ~ '^\d+(\.\d+)?$'
            and (r ->> 'DATA_VALUE')::numeric between 20 and 200
        on conflict (day) do update set value = excluded.value, fetched_at = now();
        get diagnostics n = row_count;
        if n = 0 then
          note := 'no rows: ' || left(coalesce(body -> 'RESULT' ->> 'MESSAGE', res.content), 80);
        else
          m := public.invest_mood_from_values();
          if m is null then
            note := 'too few values';
          else
            update public.invest_state set mood = m, mood_at = now(),
              mood_day = (select max(day) from public.invest_mood) where id = 1;
            note := 'fresh';
          end if;
        end if;
      end if;
    end if;
  exception when others then
    note := left(sqlerrm, 120);
  end;
  -- News older than two weeks is no mood at all.
  update public.invest_state set mood_note = note,
    mood = case when mood_day is null or mood_day < (now() at time zone 'Asia/Seoul')::date - 14 then 0 else mood end
    where id = 1;
  return note;
end $$;
revoke all on function public.invest_mood_refresh(boolean) from public, anon, authenticated;

-- Make and settle every price whose time has passed and isn't in yet (as
-- 087; a sector leans by the operators' trend, the market's mood and its own
-- lean; a rumoured company moves by its rumour; rumours for the next price).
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
              order by random() limit case when random() < 0.25 then 2 else 1 end) c
      on conflict do nothing;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 087), with the mood, the day of the index it came from and
-- the rumours about the next price (what they say, never whether it is so)
-- and how the last price's rumours came out.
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
    'rumors', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'dir', x.dir, 'n', x.n) order by x.theme)
      from public.invest_rumors x where x.at = public.invest_next_at(now())), '[]'::jsonb),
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

-- The month's news (Yozi 2026-12-02: "뉴스가 빠르게 지나가면 모르니까 … 이달의
-- 뉴스 확인"): every rumour of the last p_days days, newest first. `truth`
-- is how it came out once its price is out, null while it is still only said.
-- (The words are the game's: data/invest-rumors.js by sector, dir and n.)
create or replace function public.invest_news(p_days int default 31) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d timestamp;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('at', to_char(x.at, 'YYYY-MM-DD HH24:MI'), 'theme', x.theme,
        'dir', x.dir, 'n', x.n, 'truth', case when x.at <= d then x.truth end) order by x.at desc, x.theme)
      from (select * from public.invest_rumors r
            where r.at >= (d - make_interval(days => greatest(1, least(92, coalesce(p_days, 31)))))
            order by r.at desc limit 300) x), '[]'::jsonb));
end $$;
revoke all on function public.invest_news(int) from public, anon;
grant execute on function public.invest_news(int) to authenticated;

-- Check: see the top of this file.
