-- 097: news at any time (Yozi 2026-12-03: "뉴스는 아무때나 떠도되는거아냐?").
-- Until now every piece of news came out 90 minutes before its price (09:00,
-- 10:30, 12:00, 14:00). Now each has its own time, anywhere from the price
-- before to invest_news_gap (15) minutes before its own: news for the 10:30
-- price can come out the evening or the weekend before, as real news does.
--
-- Being early: an order placed 90 minutes or more before the price gets the
-- whole move of the news; inside the last 90 minutes the share runs down to 0
-- at the price, and news that comes out inside them starts whole as it comes
-- out. (Running it down over a whole night would leave next to nothing for
-- anyone reading the news in the morning.)
--
-- Needs 096. Safe to run twice. News already drawn keeps its old time (90
-- minutes before). To go back: update public.wallet_settings set
-- invest_news_any = false; (news drawn from then on is the old way again).

alter table public.wallet_settings add column if not exists invest_news_any boolean not null default true;
alter table public.wallet_settings add column if not exists invest_news_gap int not null default 15;   -- minutes before the price no news comes out in
alter table public.invest_rumors add column if not exists show_at timestamp;   -- Korean wall clock; null: 90 minutes before the price

-- When a piece of news can be seen from.
create or replace function public.invest_news_from(p_at timestamp, p_show timestamp, p_made timestamptz) returns timestamp
language sql immutable as $$
  select greatest(coalesce(p_show, p_at - interval '90 minutes'), p_made at time zone 'Asia/Seoul')
$$;
revoke all on function public.invest_news_from(timestamp, timestamp, timestamptz) from public, anon, authenticated;

-- When being early starts to count: the later of that and 90 minutes before the price.
create or replace function public.invest_news_edge_from(p_at timestamp, p_show timestamp, p_made timestamptz) returns timestamp
language sql immutable as $$
  select greatest(public.invest_news_from(p_at, p_show, p_made), p_at - interval '90 minutes')
$$;
revoke all on function public.invest_news_edge_from(timestamp, timestamp, timestamptz) from public, anon, authenticated;

-- The part of the news an order placed at p_placed is ahead of (as 096).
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
    f := public.invest_news_edge_from(ru.at, ru.show_at, ru.made_at);
    continue when f >= ru.at;
    k := extract(epoch from (ru.at - (p_placed at time zone 'Asia/Seoul'))) / extract(epoch from (ru.at - f));
    k := greatest(0, least(1, k));
    m := m + k * sg * public.invest_rumor_move(ru);
  end loop;
  return round(m, 6);
end $$;
revoke all on function public.invest_rumor_edge(text, timestamp, timestamptz) from public, anon, authenticated;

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
    span := greatest(0, extract(epoch from (nd - d)) - s.invest_news_gap * 60);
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
        insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, lvl, kind, show_at)
          values (nd, cid, way, 1 + floor(random() * 3)::int, random() < hit,
                  public.invest_level_size(lv, true), public.invest_level_size(lv, false), lv, 'co',
                  case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end)
          on conflict do nothing;
      end loop;
      pick := '{}';
    end if;
    -- Market news: several sectors at once.
    if random() < s.invest_macro_rate then
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind, show_at)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 8)::int,
               random() < s.invest_rumor_hit, round((0.01 + random() * 0.01)::numeric, 4), 'macro',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end
        from public.invest_themes x where x.composite and not x.inverse and x.active limit 1
      on conflict do nothing;
    end if;
    -- Odd news: a coin toss nobody can read (dir is the way it will go; the game is not told).
    if random() < s.invest_odd_rate then
      insert into public.invest_rumors (at, theme, dir, n, truth, size, kind, show_at)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 10)::int, true, 0.02, 'odd',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end
        from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) x   -- (the draw in its own query: an ORDER BY random() beside these would hand them its own number)
      on conflict do nothing;
    end if;
    -- A big day in the air: few of them happen.
    if random() < s.invest_big_rate then
      sz := round((0.20 + random() * 0.10)::numeric, 4);
      insert into public.invest_rumors (at, theme, dir, n, truth, size, miss, kind, show_at)
        select nd, x.id, case when random() < 0.5 then -1 else 1 end, 1 + floor(random() * 3)::int,
               random() < s.invest_big_hit, sz, round(sz * 0.17, 4), 'big',
               case when s.invest_news_any then d + make_interval(secs => floor(random() * span)) end
        from (select id from public.invest_themes where active and listed and sector is not null order by random() limit 1) x
      on conflict do nothing;
    end if;
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- The market (as 096): news from its own time.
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
    -- (news comes out at its own time; `from` is when being early starts to count)
    'rumors', coalesce((select jsonb_agg(jsonb_build_object('theme', x.theme, 'kind', x.kind,
        'dir', case when x.kind = 'odd' then 0 else x.dir end, 'n', x.n,
        'past', case when x.kind = 'co' then (select coalesce(jsonb_agg(e -> 0), '[]'::jsonb) from jsonb_array_elements(public.invest_past(x.theme, x.at)) e) end,
        'from', to_char(public.invest_news_edge_from(x.at, x.show_at, x.made_at), 'YYYY-MM-DD HH24:MI:SS'),
        'shown', to_char(public.invest_news_from(x.at, x.show_at, x.made_at), 'YYYY-MM-DD HH24:MI')) order by (x.kind = 'macro') desc, x.theme)
      from public.invest_rumors x where x.at = public.invest_next_at(now())
        and (now() at time zone 'Asia/Seoul') >= public.invest_news_from(x.at, x.show_at, x.made_at)), '[]'::jsonb),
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

-- The news of the last days (as 096).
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
              and (r.at <= d or (now() at time zone 'Asia/Seoul') >= public.invest_news_from(r.at, r.show_at, r.made_at))
            order by r.at desc limit 300) x), '[]'::jsonb));
end $$;
revoke all on function public.invest_news(int) from public, anon;
grant execute on function public.invest_news(int) to authenticated;

-- Check:
--   select invest_news_any, invest_news_gap from public.wallet_settings;   -- true, 15
--   select at, theme, kind, show_at from public.invest_rumors order by at desc limit 8;   -- show_at filled on news drawn after this ran
