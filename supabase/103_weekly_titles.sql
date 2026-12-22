-- 103: weekly titles and the weekly ranking board (주간 칭호·랭킹표, Yozi 2026-12-06).
-- Run once, after 065 and 101: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Until it is run the ranking board says "being set up"
-- and nobody's title shows.
--
-- A week runs from Wednesday 06:00 Korean time to the next Wednesday 06:00.
-- What you earn in one week you wear the whole week after, then it goes:
--   job       알바왕   the most paid part-time shifts (mart, serving) that week
--   delivery  배달왕   the most paid delivery runs that week
--   saver     저축왕   the most kept in the bank all week: the least the
--                      savings account held during the week (078, 082) plus
--                      term deposits open the whole week (moving money in
--                      and out mid-week gains nothing)
--   student   모범생   anyone who studied on title_settings.student_days (5)
--                      different days of the week (a day = the word study
--                      streak's day: 10 questions that Korean day, 101)
-- Kings are one player each (a tie goes to whoever got there first);
-- operators are left out of the rankings. Only the server counts: shifts
-- come from job_runs (065, timed by the server), savings from savings and
-- deposits (082), study days from vocab_streak (101). Titles are only a look on the name tag: no money.
--
-- How it works:
--   study_days                one row per player and Korean day studied
--                             (filled by a trigger on vocab_streak)
--   title_save                a savings account's first and lowest amount
--                             in each week it changed (a trigger on savings)
--   title_holders             who earned what in which week, settled once
--                             the week is over (the first call after it)
--   title_board()             the ranking board: this week's top 10, my
--                             count and rank, my study days, who wears each
--                             title now
--   title_wearers()           the names allowed to wear each title this week
--                             (the game checks others' name tags with it)
--
-- Operator:
--   Days for 모범생:  update public.title_settings set student_days = 5;
--   Who wears what now:
--     select h.kind, n.name, h.n from public.title_holders h
--     left join public.player_names n using (user_id)
--     where h.week = public.title_week() - interval '7 days' order by 1, 3 desc;
--   This week so far:  select * from public.title_board_peek('job');

create table if not exists public.title_settings (
  id int primary key default 1 check (id = 1),
  student_days int not null default 5 check (student_days between 1 and 7),
  board_n int not null default 10 check (board_n between 1 and 50)
);
insert into public.title_settings (id) values (1) on conflict (id) do nothing;
alter table public.title_settings enable row level security;
revoke all on public.title_settings from anon, authenticated;

-- ---------- study days ----------
create table if not exists public.study_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null, -- Korean date
  primary key (user_id, day)
);
alter table public.study_days enable row level security;
revoke all on public.study_days from anon, authenticated;

-- vocab_streak.day changes to today the moment today becomes a streak day.
create or replace function public.study_days_note() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.day is not null and (tg_op = 'INSERT' or new.day is distinct from old.day) then
    insert into public.study_days (user_id, day) values (new.user_id, new.day) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists vocab_streak_days on public.vocab_streak;
create trigger vocab_streak_days after insert or update of day on public.vocab_streak
  for each row execute function public.study_days_note();

-- Days already studied: the current streak's days (up to two weeks back).
insert into public.study_days (user_id, day)
select s.user_id, s.day - g
from public.vocab_streak s, generate_series(0, least(greatest(s.days, 1), 14) - 1) g
where s.day is not null
on conflict do nothing;

-- ---------- weeks ----------
-- The start of the week holding t: the last Wednesday 06:00 Korean time.
create or replace function public.title_week(t timestamptz default now()) returns timestamptz
language sql stable set search_path = public as $$
  select ((d - ((extract(dow from d)::int + 4) % 7))::timestamp + interval '6 hours') at time zone 'Asia/Seoul'
  from (select ((t at time zone 'Asia/Seoul') - interval '6 hours')::date as d) s
$$;

create index if not exists job_runs_paid_ended on public.job_runs (ended_at) where paid > 0;

-- ---------- savings ----------
create table if not exists public.title_save (
  user_id uuid not null references auth.users (id) on delete cascade,
  week timestamptz not null,
  start bigint not null,                 -- in the account as the week's first change came
  low bigint not null,                   -- the least since the week began
  primary key (user_id, week)
);
alter table public.title_save enable row level security;
revoke all on public.title_save from anon, authenticated;

create or replace function public.title_save_note() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o bigint := case when tg_op = 'INSERT' then 0 else old.amount end;
begin
  if tg_op = 'UPDATE' and new.amount = old.amount then return new; end if;
  insert into public.title_save (user_id, week, start, low)
  values (new.user_id, public.title_week(), o, least(o, new.amount))
  on conflict (user_id, week) do update set low = least(public.title_save.low, excluded.low);
  return new;
end $$;
drop trigger if exists savings_title_low on public.savings;
create trigger savings_title_low after insert or update of amount on public.savings
  for each row execute function public.title_save_note();

-- Kept in the bank all through the week starting w, per player.
create or replace function public.title_saved(w timestamptz)
returns table (user_id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select x.user_id, sum(x.n)::bigint from (
    select s.user_id, coalesce(
      (select t.low from public.title_save t where t.user_id = s.user_id and t.week = w),
      (select t.start from public.title_save t where t.user_id = s.user_id and t.week > w order by t.week limit 1),
      s.amount) as n
    from public.savings s
    union all
    select d.user_id, d.n from public.deposits d
    where d.started <= w and coalesce(d.closed_at, 'infinity') >= w + interval '7 days'
  ) x
  group by x.user_id
$$;
revoke all on function public.title_saved(timestamptz) from public, anon, authenticated;

-- ---------- rankings ----------
-- Each player's score in the week starting w ('job', 'delivery' or 'saver').
-- last_at: when they got there (ties go to the earlier). Operators left out.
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
$$;
revoke all on function public.title_scores(text, timestamptz) from public, anon, authenticated;

-- Study days per player in the week starting w.
create or replace function public.title_study(w timestamptz)
returns table (user_id uuid, n int)
language sql stable security definer set search_path = public as $$
  select d.user_id, count(*)::int
  from public.study_days d
  where d.day >= (w at time zone 'Asia/Seoul')::date and d.day < (w at time zone 'Asia/Seoul')::date + 7
  group by d.user_id
$$;
revoke all on function public.title_study(timestamptz) from public, anon, authenticated;

-- ---------- holders ----------
create table if not exists public.title_weeks (
  week timestamptz primary key,          -- settled: holders written
  at timestamptz not null default now()
);
alter table public.title_weeks enable row level security;
revoke all on public.title_weeks from anon, authenticated;

create table if not exists public.title_holders (
  week timestamptz not null,             -- the week it was earned (worn the week after)
  kind text not null check (kind in ('job', 'delivery', 'saver', 'student')),
  user_id uuid not null references auth.users (id) on delete cascade,
  n bigint not null,                     -- shifts, won kept, or study days
  primary key (week, kind, user_id)
);
alter table public.title_holders enable row level security;
revoke all on public.title_holders from anon, authenticated;

-- Write who earned what in the week starting w, once, when it is over.
create or replace function public.title_settle(w timestamptz) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  need int;
  k text;
begin
  if w + interval '7 days' > now() then return; end if;
  insert into public.title_weeks (week) values (w) on conflict do nothing;
  if not found then return; end if; -- someone else settled it
  foreach k in array array['job', 'delivery', 'saver'] loop
    insert into public.title_holders (week, kind, user_id, n)
    select w, k, s.user_id, s.n from public.title_scores(k, w) s
    order by s.n desc, s.last_at asc, s.user_id limit 1;
  end loop;
  select student_days into need from public.title_settings where id = 1;
  insert into public.title_holders (week, kind, user_id, n)
  select w, 'student', s.user_id, s.n from public.title_study(w) s where s.n >= coalesce(need, 5);
end $$;
revoke all on function public.title_settle(timestamptz) from public, anon, authenticated;

-- { job, delivery, saver, student: [names], until (ms) }: who may
-- wear each title now (earned last week).
create or replace function public.title_wearers() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  w timestamptz := public.title_week();
begin
  perform public.title_settle(w - interval '7 days');
  return jsonb_build_object(
    'status', 'ok',
    'until', (extract(epoch from w + interval '7 days') * 1000)::bigint,
    'job', coalesce((select jsonb_agg(n.name) from public.title_holders h join public.player_names n using (user_id) where h.week = w - interval '7 days' and h.kind = 'job'), '[]'::jsonb),
    'delivery', coalesce((select jsonb_agg(n.name) from public.title_holders h join public.player_names n using (user_id) where h.week = w - interval '7 days' and h.kind = 'delivery'), '[]'::jsonb),
    'saver', coalesce((select jsonb_agg(n.name) from public.title_holders h join public.player_names n using (user_id) where h.week = w - interval '7 days' and h.kind = 'saver'), '[]'::jsonb),
    'student', coalesce((select jsonb_agg(n.name) from public.title_holders h join public.player_names n using (user_id) where h.week = w - interval '7 days' and h.kind = 'student'), '[]'::jsonb));
end $$;
revoke all on function public.title_wearers() from public;
grant execute on function public.title_wearers() to anon, authenticated;

-- This week's top board_n for 'job', 'delivery' or 'saver': [{ name, n }].
create or replace function public.title_board_peek(p_kind text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'n', t.n) order by t.n desc, t.last_at asc), '[]'::jsonb)
  from (
    select n.name, s.n, s.last_at from public.title_scores(p_kind, public.title_week()) s
    join public.player_names n using (user_id)
    order by s.n desc, s.last_at asc
    limit (select board_n from public.title_settings where id = 1)
  ) t
$$;
revoke all on function public.title_board_peek(text) from public, anon, authenticated;

-- The ranking board:
-- { status, week, until (ms), need (study days),
--   job: { top: [{ name, n }], me: { n, rank } }, delivery, saver: { … },
--   study: { days (mine this week) }, mine: [kinds I wear now],
--   wearers: { job, delivery, saver, student: [names] } }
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
  out := public.title_wearers();
  out := jsonb_build_object(
    'status', 'ok',
    'week', (extract(epoch from w) * 1000)::bigint,
    'until', (extract(epoch from w + interval '7 days') * 1000)::bigint,
    'need', (select student_days from public.title_settings where id = 1),
    'wearers', out - 'status' - 'until',
    'mine', coalesce((select jsonb_agg(kind) from public.title_holders where week = w - interval '7 days' and user_id = uid), '[]'::jsonb),
    'study', jsonb_build_object('days', coalesce((select n from public.title_study(w) where user_id = uid), 0)));
  foreach k in array array['job', 'delivery', 'saver'] loop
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
