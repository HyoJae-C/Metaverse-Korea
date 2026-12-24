-- 222: the husky sled race in Rovaniemi (game/arctic-husky.js, Yozi 2026-12-24):
-- the best times, timed by the server. Run once in the Supabase dashboard:
-- SQL Editor → New query → paste → Run. Safe to run again. Needs
-- 150_player_level.sql (xp_play_kinds) and player_names, operators.
--
--   husky_start()              at GO: → the run's id
--   husky_finish(run, ms)      over the line: → { ms, best, rank, top }
--   husky_top()                → { best, rank, top: [{ name, ms, me }] }
--
-- The browser says its time, but the server has its own clock: a time more than
-- 3 seconds away from it counts as what the server measured, one under 38 seconds
-- (the lap at top speed) is not taken, and a run counts once, within 5 minutes.
-- No prize and no money hang on it.

create table if not exists public.husky_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started timestamptz not null default clock_timestamp()
);
create index if not exists husky_runs_user on public.husky_runs (user_id);
create table if not exists public.husky_best (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ms int not null check (ms >= 38000),
  at timestamptz not null default now()
);
create index if not exists husky_best_ms on public.husky_best (ms, at);
alter table public.husky_runs enable row level security;
alter table public.husky_best enable row level security;
revoke all on public.husky_runs, public.husky_best from public, anon, authenticated;

create or replace function public.husky_start() returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v uuid;
begin
  if uid is null then return null; end if;
  delete from public.husky_runs where user_id = uid; -- one run at a time
  insert into public.husky_runs (user_id) values (uid) returning id into v;
  return v;
end $$;

create or replace function public.husky_top() returns jsonb
language sql stable security definer set search_path = public as $$
  with b as (
    select h.user_id, h.ms, h.at from public.husky_best h
    where not exists (select 1 from public.operators o where o.user_id = h.user_id)
  ), mine as (select ms, at from b where user_id = auth.uid())
  select jsonb_build_object(
    'best', (select ms from public.husky_best where user_id = auth.uid()),
    'rank', (select 1 + (select count(*) from b where b.ms < m.ms or (b.ms = m.ms and b.at < m.at)) from mine m),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'ms', x.ms, 'me', x.user_id = auth.uid()) order by x.ms, x.at)
      from (select n.name, b.ms, b.at, b.user_id from b join public.player_names n using (user_id) order by b.ms, b.at limit 10) x), '[]'::jsonb));
$$;

create or replace function public.husky_finish(p_run uuid, p_ms int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_start timestamptz; v_ms int; v_real int;
begin
  if uid is null or p_run is null or p_ms is null then return null; end if;
  delete from public.husky_runs where id = p_run and user_id = uid returning started into v_start;
  if v_start is null then return null; end if;
  v_real := least(600000, extract(epoch from clock_timestamp() - v_start) * 1000)::int;
  v_ms := case when abs(v_real - p_ms) <= 3000 then p_ms else v_real end;
  if v_ms >= 38000 and v_real <= 300000 then
    insert into public.husky_best as h (user_id, ms) values (uid, v_ms)
    on conflict (user_id) do update set ms = excluded.ms, at = now() where excluded.ms < h.ms;
  end if;
  return public.husky_top() || jsonb_build_object('ms', v_ms);
end $$;

revoke all on function public.husky_start(), public.husky_top(), public.husky_finish(uuid, int) from public, anon;
grant execute on function public.husky_start(), public.husky_top(), public.husky_finish(uuid, int) to authenticated;

-- XP: a finished race gives 15 (again after 40 seconds); the sauna and the ice hole, 15 (after 60).
insert into public.xp_play_kinds (kind, xp, gap_sec, what) values
  ('husky', 15, 40, 'a husky sled race in Rovaniemi, once round'),
  ('avanto', 15, 60, 'the sauna and the ice hole in Rovaniemi')
on conflict (kind) do update set xp = excluded.xp, gap_sec = excluded.gap_sec, what = excluded.what;
