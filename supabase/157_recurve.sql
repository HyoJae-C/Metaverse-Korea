-- 157: Modu Archery Field (모두 양궁장, game/recurve-field.js): Olympic-style
-- archery in Ttukseom Han River Park. Each player's practice ends, ranking
-- rounds and matches, the week's best ranking rounds, and the XP they give.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 150 (xp_play_kinds).
--
-- No prize hangs on a score (only your own bests, your wins and the week's
-- list of the best five ranking rounds), so the browser's score is taken as
-- it is, within what can be shot: practice 6 arrows (0..60), ranking 12
-- (0..120), a match's set points (0..7). One a 20 seconds at most (a real
-- end takes minutes).
--
--   recurve_stats()  → { best6, best12, wins, ace }
--   recurve_score(p_mode 'p'|'r'|'n'|'f', p_score, p_xs, p_won, p_level) → recurve_stats()
--   recurve_week()   → [{ name, score, xs }] the week's (KST, from Monday) five best ranking rounds

create table if not exists public.recurve_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('p', 'r', 'n', 'f')),
  score int not null check (score between 0 and 120),
  xs int not null default 0 check (xs between 0 and 20),
  won boolean,
  level text check (level in ('club', 'pro', 'ace')),
  at timestamptz not null default now()
);
create index if not exists recurve_scores_user on public.recurve_scores (user_id, at desc);
create index if not exists recurve_scores_week on public.recurve_scores (mode, at desc);
alter table public.recurve_scores enable row level security;
revoke all on public.recurve_scores from anon, authenticated;

create or replace function public.recurve_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'best6', max(score) filter (where mode = 'p'),
    'best12', max(score) filter (where mode = 'r'),
    'wins', count(*) filter (where won),
    'ace', count(*) filter (where won and level = 'ace'))
  from public.recurve_scores where user_id = auth.uid();
$$;
revoke all on function public.recurve_stats() from public, anon;
grant execute on function public.recurve_stats() to authenticated;

create or replace function public.recurve_score(p_mode text, p_score int, p_xs int, p_won boolean, p_level text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_last timestamptz;
  v_max int := case p_mode when 'p' then 60 when 'r' then 120 when 'n' then 7 when 'f' then 7 else -1 end;
begin
  if uid is null or v_max < 0 or p_score is null or p_score < 0 or p_score > v_max then return null; end if;
  if p_level is not null and (p_mode <> 'n' or p_level not in ('club', 'pro', 'ace')) then return null; end if;
  select max(at) into v_last from public.recurve_scores where user_id = uid;
  if v_last is null or v_last < now() - interval '20 seconds' then
    insert into public.recurve_scores (user_id, mode, score, xs, won, level)
    values (uid, p_mode, p_score, greatest(0, least(coalesce(p_xs, 0), case when p_mode = 'r' then 12 when p_mode = 'p' then 6 else 20 end)),
      case when p_mode in ('n', 'f') then coalesce(p_won, false) end, case when p_mode = 'n' then p_level end);
  end if;
  return public.recurve_stats();
end $$;
revoke all on function public.recurve_score(text, int, int, boolean, text) from public, anon;
grant execute on function public.recurve_score(text, int, int, boolean, text) to authenticated;

-- This week's five best ranking rounds (one per player: their best), from
-- Monday 00:00 KST. Operators are left out, as on the other boards.
create or replace function public.recurve_week() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'score', x.score, 'xs', x.xs) order by x.score desc, x.xs desc, x.at asc), '[]'::jsonb)
  from (select * from (
    select distinct on (s.user_id) n.name, s.score, s.xs, s.at
    from public.recurve_scores s join public.player_names n using (user_id)
    where s.mode = 'r'
      and s.at >= (date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')
      and not exists (select 1 from public.operators o where o.user_id = s.user_id)
    order by s.user_id, s.score desc, s.xs desc, s.at asc
  ) b
  order by b.score desc, b.xs desc, b.at asc
  limit 5) x;
$$;
revoke all on function public.recurve_week() from public, anon;
grant execute on function public.recurve_week() to authenticated;

-- XP: practice or a ranking round, 15 (again after 60 s); a finished match, 25 (again after 120 s).
insert into public.xp_play_kinds (kind, xp, gap_sec, what) values
  ('recurve', 15, 60, 'an end or ranking round of Olympic-style archery'),
  ('recurve_match', 25, 120, 'an Olympic-style archery match (set system)')
on conflict (kind) do update set what = excluded.what;
