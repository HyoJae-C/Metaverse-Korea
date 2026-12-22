-- 104: more weekly titles (Yozi 2026-12-07), after 103.
-- Run once: Supabase → SQL Editor → New query → paste → Run. Safe to run again.
--
--   rich   주식부자    the most won made investing that week (모두증권)
--   fund   펀드매니저  the best return that week, among players who had at
--                      least title_settings.fund_min (₩1,000,000) at work
--   bike   엄복동      the longest bike ride that week
-- and two that anyone can reach, like 모범생 (103):
--   walk   땀나는 발바닥  title_settings.walk_steps (100,000) steps on foot that week
--   errand 특급 일처리    title_settings.errand_n (75) daily missions done that week
--                         (15 a day: five full days), from their reward receipts
--   hobby  취미는 낚시    title_settings.fish_n (300) fish landed that week
--   angler 낚시꾼        title_settings.angler_n (10) ★3–★5 fish landed that week
--
-- Fishing: the game decides which fish bites (core/fishing.js), so the
-- server only checks the clock. Each fish kept goes to title_fish_landed();
-- one landed sooner than title_settings.fish_gap (3 s, below the quickest
-- cast, bite and reel) after the last one is not counted, and auto fishing
-- (about 100 s a fish, never ★3+) needs fish_gap_auto (60 s).
--
-- Investing, all from the server's own records: what the player's
-- investments were worth when the week began and when it ended (units held,
-- worked back from invest_orders, at the prices of invest_prices then;
-- waiting orders count at what they hold), plus the money that came out
-- minus the money that went in during the week (coin_ledger 'invest_*').
-- Buying or selling moves nothing by itself; only prices do. A week starts
-- Wednesday 06:00, while the market is shut, so its starting prices are
-- Tuesday's last ones. The return is that gain over the week's starting
-- value plus what was bought during it.
--
-- Bike and steps: the game's location report (report_where, every few
-- seconds while moving) now says how you moved since the last one: 'bike'
-- (not a skateboard, scooter, car or motorbike) or 'foot' (walking or
-- running yourself, outdoors). The server adds the straight line between two
-- such reports of the same kind at most 15 seconds apart, and drops a step
-- faster than title_settings.bike_max (20 m/s, above the fastest tuned bike)
-- or foot_max (13 m/s, above running): a jump, a ride, or a made-up
-- position. Game metres; the map is Seoul at a quarter, so the board shows
-- them x4 as the real distance, and a step is 0.7 real metres.
--
-- Operator:
--   update public.title_settings set fund_min = 1000000, bike_max = 20, foot_max = 13, walk_steps = 100000, errand_n = 75;
--   update public.title_settings set fish_n = 300, angler_n = 10, fish_gap = 3, fish_gap_auto = 60;
--   This week's investing: select * from public.title_scores('rich', public.title_week());

alter table public.title_settings add column if not exists fund_min bigint not null default 1000000 check (fund_min >= 0);
alter table public.title_settings add column if not exists bike_max real not null default 20 check (bike_max > 0);
alter table public.title_settings add column if not exists foot_max real not null default 13 check (foot_max > 0);
alter table public.title_settings add column if not exists walk_steps int not null default 100000 check (walk_steps > 0);
alter table public.title_settings add column if not exists errand_n int not null default 75 check (errand_n > 0);
alter table public.title_settings add column if not exists fish_n int not null default 300 check (fish_n > 0);
alter table public.title_settings add column if not exists angler_n int not null default 10 check (angler_n > 0);
alter table public.title_settings add column if not exists fish_gap real not null default 3 check (fish_gap >= 0);
alter table public.title_settings add column if not exists fish_gap_auto real not null default 60 check (fish_gap_auto >= 0);

alter table public.title_holders drop constraint if exists title_holders_kind_check;
alter table public.title_holders add constraint title_holders_kind_check
  check (kind in ('job', 'delivery', 'saver', 'rich', 'fund', 'bike', 'student', 'walk', 'errand', 'hobby', 'angler'));

-- ---------- fishing ----------
create table if not exists public.title_fish (
  user_id uuid not null references auth.users (id) on delete cascade,
  week timestamptz not null,
  n int not null default 0,    -- fish landed
  rare int not null default 0, -- of them ★3–★5
  last_at timestamptz,         -- the last one counted
  primary key (user_id, week)
);
alter table public.title_fish enable row level security;
revoke all on public.title_fish from anon, authenticated;

create table if not exists public.title_fish_last (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null
);
alter table public.title_fish_last enable row level security;
revoke all on public.title_fish_last from anon, authenticated;

-- A fish I kept: p_rarity 1–5 (the game's), p_auto when auto fishing caught it.
create or replace function public.title_fish_landed(p_rarity int, p_auto boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w timestamptz := public.title_week();
  s public.title_settings;
  prev timestamptz;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_rarity is null or p_rarity < 1 or p_rarity > 5 then return jsonb_build_object('status', 'bad'); end if;
  if p_auto and p_rarity >= 3 then return jsonb_build_object('status', 'bad'); end if; -- (auto fishing never hooks ★3+)
  select * into s from public.title_settings where id = 1;
  select at into prev from public.title_fish_last where user_id = uid for update;
  insert into public.title_fish_last (user_id, at) values (uid, now())
    on conflict (user_id) do update set at = excluded.at;
  if prev is not null and now() - prev < make_interval(secs => case when p_auto then s.fish_gap_auto else s.fish_gap end) then
    return jsonb_build_object('status', 'fast');
  end if;
  insert into public.title_fish (user_id, week, n, rare, last_at) values (uid, w, 1, (p_rarity >= 3)::int, now())
    on conflict (user_id, week) do update set n = title_fish.n + 1, rare = title_fish.rare + (p_rarity >= 3)::int, last_at = now();
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.title_fish_landed(int, boolean) from public, anon;
grant execute on function public.title_fish_landed(int, boolean) to authenticated;

-- ---------- bike and steps ----------
create table if not exists public.title_move (
  user_id uuid not null references auth.users (id) on delete cascade,
  week timestamptz not null,
  kind text not null check (kind in ('bike', 'foot')),
  m double precision not null default 0, -- game metres
  primary key (user_id, week, kind)
);
alter table public.title_move enable row level security;
revoke all on public.title_move from anon, authenticated;

create table if not exists public.title_move_last (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kind text not null,
  x real not null,
  z real not null,
  at timestamptz not null
);
alter table public.title_move_last enable row level security;
revoke all on public.title_move_last from anon, authenticated;

-- 068's report_where, and p_move: 'bike' or 'foot' since the last report.
create or replace function public.report_where(p_name text, p_place text, p_x real, p_z real, p_away boolean, p_move text) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  l public.title_move_last;
  d double precision;
  dt double precision;
  cap real;
begin
  if uid is null or p_x is null or p_z is null then return; end if;
  if abs(p_x) > 100000 or abs(p_z) > 100000 or p_x = 'NaN'::real or p_z = 'NaN'::real then return; end if;
  insert into public.player_where as w (user_id, name, place, x, z, away, updated_at)
  values (uid, left(coalesce(p_name, ''), 16), left(coalesce(p_place, ''), 48), p_x, p_z, coalesce(p_away, false), now())
  on conflict (user_id) do update
    set name = excluded.name, place = excluded.place, x = excluded.x, z = excluded.z, away = excluded.away, updated_at = now()
    where w.updated_at < now() - interval '1 second';
  if p_move is null or p_move not in ('bike', 'foot') then
    delete from public.title_move_last where user_id = uid;
    return;
  end if;
  select * into l from public.title_move_last where user_id = uid;
  if found then
    if l.at > now() - interval '1 second' then return; end if; -- (too soon: keep the older point)
    if l.kind = p_move then
      dt := extract(epoch from now() - l.at);
      d := sqrt(power(p_x - l.x, 2) + power(p_z - l.z, 2));
      select case p_move when 'bike' then bike_max else foot_max end into cap from public.title_settings where id = 1;
      if dt <= 15 and d <= dt * cap then
        insert into public.title_move (user_id, week, kind, m) values (uid, public.title_week(), p_move, d)
        on conflict (user_id, week, kind) do update set m = public.title_move.m + excluded.m;
      end if;
    end if;
  end if;
  insert into public.title_move_last (user_id, kind, x, z, at) values (uid, p_move, p_x, p_z, now())
  on conflict (user_id) do update set kind = excluded.kind, x = excluded.x, z = excluded.z, at = excluded.at;
end $$;
revoke all on function public.report_where(text, text, real, real, boolean, text) from public, anon;
grant execute on function public.report_where(text, text, real, real, boolean, text) to authenticated;

-- ---------- goals anyone can reach ----------
-- Each player's progress in the week starting w: student (study days, 103),
-- walk (steps), errand (daily missions). need: what earns the title.
create or replace function public.title_goals(w timestamptz)
returns table (user_id uuid, kind text, n bigint, need bigint)
language sql stable security definer set search_path = public as $$
  select s.user_id, 'student', s.n::bigint, (select student_days from public.title_settings where id = 1)::bigint
  from public.title_study(w) s
  union all
  select m.user_id, 'walk', floor(m.m * 4 / 0.7)::bigint, (select walk_steps from public.title_settings where id = 1)::bigint
  from public.title_move m where m.week = w and m.kind = 'foot'
  union all
  select l.user_id, 'errand', count(*)::bigint, (select errand_n from public.title_settings where id = 1)::bigint
  from public.coin_ledger l
  where l.kind = 'earn' and l.note = 'ledger.mission' and l.n > 0 and l.at >= w and l.at < w + interval '7 days'
  group by l.user_id
  union all
  select f.user_id, 'hobby', f.n::bigint, (select fish_n from public.title_settings where id = 1)::bigint
  from public.title_fish f where f.week = w
  union all
  select f.user_id, 'angler', f.rare::bigint, (select angler_n from public.title_settings where id = 1)::bigint
  from public.title_fish f where f.week = w
$$;
revoke all on function public.title_goals(timestamptz) from public, anon, authenticated;

-- ---------- investing ----------
-- A company's price at t (the last one made by then).
create or replace function public.title_price(p_theme text, t timestamptz) returns numeric
language sql stable security definer set search_path = public as $$
  select price from public.invest_prices where theme = p_theme and at <= (t at time zone 'Asia/Seoul') order by at desc limit 1
$$;
revoke all on function public.title_price(text, timestamptz) from public, anon, authenticated;

-- What uid's investments were worth at t: units held then (worked back from
-- today's holdings and the orders since) at that moment's prices, waiting
-- sells at what they hold and waiting buys at what was paid.
create or replace function public.title_invest_value(uid uuid, t timestamptz) returns numeric
language sql stable security definer set search_path = public as $$
  with th as (
    select theme from public.invest_holdings where user_id = uid
    union select theme from public.invest_orders where user_id = uid
  ), u as (
    select th.theme,
      coalesce((select h.units from public.invest_holdings h where h.user_id = uid and h.theme = th.theme), 0)
      - coalesce((select sum(o.units) from public.invest_orders o where o.user_id = uid and o.theme = th.theme
                  and o.side = 'buy' and o.status = 'filled' and o.done_at > t), 0)
      + coalesce((select sum(o.units) from public.invest_orders o where o.user_id = uid and o.theme = th.theme
                  and o.side = 'sell' and o.placed_at > t and o.status <> 'cancelled'), 0)
      - coalesce((select sum(o.units) from public.invest_orders o where o.user_id = uid and o.theme = th.theme
                  and o.side = 'sell' and o.placed_at <= t and o.status = 'cancelled' and o.done_at > t), 0)
      + coalesce((select sum(o.units) from public.invest_orders o where o.user_id = uid and o.theme = th.theme
                  and o.side = 'sell' and o.placed_at <= t and (o.status = 'pending' or o.done_at > t)), 0) as units,
      coalesce((select sum(o.won) from public.invest_orders o where o.user_id = uid and o.theme = th.theme
                and o.side = 'buy' and o.placed_at <= t and (o.status = 'pending' or o.done_at > t)), 0) as cash
    from th
  )
  select coalesce(sum(greatest(u.units, 0) * coalesce(public.title_price(u.theme, t), 0) + u.cash), 0) from u
$$;
revoke all on function public.title_invest_value(uuid, timestamptz) from public, anon, authenticated;

-- Per player who invested in the week starting w: gain (won) and base
-- (the week's starting value plus what was bought during it).
create or replace function public.title_invest(w timestamptz)
returns table (user_id uuid, gain bigint, base bigint)
language sql stable security definer set search_path = public as $$
  with who as (
    select h.user_id from public.invest_holdings h where h.units > 0
    union select o.user_id from public.invest_orders o where o.placed_at < w + interval '7 days' and coalesce(o.done_at, now()) >= w
  ), e as (select least(now(), w + interval '7 days') as t)
  select who.user_id,
    round(public.title_invest_value(who.user_id, e.t) - public.title_invest_value(who.user_id, w) + coalesce(c.cash, 0))::bigint,
    round(public.title_invest_value(who.user_id, w) + coalesce(c.bought, 0))::bigint
  from who cross join e
  left join lateral (
    select sum(l.n) as cash, -sum(l.n) filter (where l.kind = 'invest_buy') as bought
    from public.coin_ledger l
    where l.user_id = who.user_id and l.kind like 'invest\_%' and l.at >= w and l.at < e.t
  ) c on true
$$;
revoke all on function public.title_invest(timestamptz) from public, anon, authenticated;

-- ---------- rankings ----------
-- 103's, with rich (won), fund (return in hundredths of a percent: 1234 =
-- +12.34%) and bike (game metres).
create or replace function public.title_scores(p_kind text, w timestamptz)
returns table (user_id uuid, n bigint, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.user_id, count(*)::bigint, max(r.ended_at)
  from public.job_runs r
  where p_kind in ('job', 'delivery') and r.paid > 0 and r.ended_at >= w and r.ended_at < w + interval '7 days'
    and case p_kind when 'delivery' then r.job = 'delivery' else r.job <> 'delivery' end
    and not exists (select 1 from public.operators o where o.user_id = r.user_id)
  group by r.user_id
  union all
  select v.user_id, v.n, w
  from public.title_saved(w) v
  where p_kind = 'saver' and v.n > 0
    and not exists (select 1 from public.operators o where o.user_id = v.user_id)
  union all
  select v.user_id, case p_kind when 'rich' then v.gain else floor(v.gain * 10000.0 / v.base)::bigint end, w
  from public.title_invest(w) v
  where p_kind in ('rich', 'fund') and v.gain > 0
    and (p_kind = 'rich' or v.base >= (select fund_min from public.title_settings where id = 1))
    and not exists (select 1 from public.operators o where o.user_id = v.user_id)
  union all
  select b.user_id, floor(b.m)::bigint, w
  from public.title_move b
  where p_kind = 'bike' and b.week = w and b.kind = 'bike' and b.m >= 1
    and not exists (select 1 from public.operators o where o.user_id = b.user_id)
$$;
revoke all on function public.title_scores(text, timestamptz) from public, anon, authenticated;

create or replace function public.title_settle(w timestamptz) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  k text;
begin
  if w + interval '7 days' > now() then return; end if;
  insert into public.title_weeks (week) values (w) on conflict do nothing;
  if not found then return; end if; -- someone else settled it
  begin perform public.invest_catch_up(); exception when others then null; end; -- (prices up to now)
  foreach k in array array['job', 'delivery', 'saver', 'rich', 'fund', 'bike'] loop
    insert into public.title_holders (week, kind, user_id, n)
    select w, k, s.user_id, s.n from public.title_scores(k, w) s
    order by s.n desc, s.last_at asc, s.user_id limit 1;
  end loop;
  insert into public.title_holders (week, kind, user_id, n)
  select w, g.kind, g.user_id, g.n from public.title_goals(w) g where g.n >= g.need;
end $$;
revoke all on function public.title_settle(timestamptz) from public, anon, authenticated;

create or replace function public.title_wearers() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  w timestamptz := public.title_week();
begin
  perform public.title_settle(w - interval '7 days');
  return jsonb_build_object('status', 'ok', 'until', (extract(epoch from w + interval '7 days') * 1000)::bigint)
    || coalesce((select jsonb_object_agg(k, coalesce((select jsonb_agg(n.name) from public.title_holders h
         join public.player_names n using (user_id) where h.week = w - interval '7 days' and h.kind = k), '[]'::jsonb))
       from unnest(array['job', 'delivery', 'saver', 'rich', 'fund', 'bike', 'student', 'walk', 'errand', 'hobby', 'angler']) k), '{}'::jsonb);
end $$;
revoke all on function public.title_wearers() from public;
grant execute on function public.title_wearers() to anon, authenticated;

create or replace function public.title_board() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w timestamptz := public.title_week();
  k text;
  out jsonb;
  my_n bigint;
  my_at timestamptz;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  begin perform public.invest_catch_up(); exception when others then null; end;
  out := public.title_wearers();
  out := jsonb_build_object(
    'status', 'ok',
    'week', (extract(epoch from w) * 1000)::bigint,
    'until', (extract(epoch from w + interval '7 days') * 1000)::bigint,
    'need', (select student_days from public.title_settings where id = 1),
    'fund_min', (select fund_min from public.title_settings where id = 1),
    'wearers', out - 'status' - 'until',
    'mine', coalesce((select jsonb_agg(kind) from public.title_holders where week = w - interval '7 days' and user_id = uid), '[]'::jsonb),
    'study', jsonb_build_object('days', coalesce((select n from public.title_study(w) where user_id = uid), 0)),
    'goals', (select jsonb_object_agg(gk.id, jsonb_build_object(
        'n', coalesce((select g.n from public.title_goals(w) g where g.user_id = uid and g.kind = gk.id), 0),
        'need', case gk.id when 'student' then s.student_days when 'walk' then s.walk_steps
                          when 'hobby' then s.fish_n when 'angler' then s.angler_n else s.errand_n end))
      from unnest(array['student', 'walk', 'errand', 'hobby', 'angler']) as gk (id), public.title_settings s where s.id = 1));
  foreach k in array array['job', 'delivery', 'saver', 'rich', 'fund', 'bike'] loop
    my_n := null; my_at := null;
    select s.n, s.last_at into my_n, my_at from public.title_scores(k, w) s where s.user_id = uid;
    out := out || jsonb_build_object(k, jsonb_build_object(
      'top', public.title_board_peek(k),
      'me', case when my_n is null then jsonb_build_object('n', 0, 'rank', 0)
                 else jsonb_build_object('n', my_n, 'rank', 1 + (select count(*) from public.title_scores(k, w) s
                   where s.n > my_n or (s.n = my_n and s.last_at < my_at))) end));
  end loop;
  return out;
end $$;
revoke all on function public.title_board() from public, anon;
grant execute on function public.title_board() to authenticated;
