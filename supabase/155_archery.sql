-- 155: Modu Archery Range (모두 활터, game/archery-range.js): each player's
-- rounds of 국궁, and the XP a finished round gives.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 150 (xp_play_kinds).
--
-- A round is five arrows; the game sends how many hit (0..5) when it ends.
-- No prize hangs on it (only your own best and how many 몰기, five of five,
-- you shot), so the browser's count is taken as it is; a round can be sent
-- at most once every 20 seconds (a real round takes about a minute).

create table if not exists public.archery_rounds (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  hits int not null check (hits between 0 and 5),
  at timestamptz not null default now()
);
create index if not exists archery_rounds_user on public.archery_rounds (user_id, at desc);
alter table public.archery_rounds enable row level security;
revoke all on public.archery_rounds from anon, authenticated;

-- My record: { best, molgi (rounds of 5 of 5), rounds }; best is null before the first round.
create or replace function public.archery_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'best', max(hits),
    'molgi', count(*) filter (where hits = 5),
    'rounds', count(*))
  from public.archery_rounds where user_id = auth.uid();
$$;
revoke all on function public.archery_stats() from public, anon;
grant execute on function public.archery_stats() to authenticated;

-- A round just ended with p_hits on the target: keep it, give back my record.
create or replace function public.archery_round(p_hits int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_last timestamptz;
begin
  if uid is null or p_hits is null or p_hits < 0 or p_hits > 5 then return null; end if;
  select max(at) into v_last from public.archery_rounds where user_id = uid;
  if v_last is null or v_last < now() - interval '20 seconds' then
    insert into public.archery_rounds (user_id, hits) values (uid, p_hits);
  end if;
  return public.archery_stats();
end $$;
revoke all on function public.archery_round(int) from public, anon;
grant execute on function public.archery_round(int) to authenticated;

-- XP: a finished round (five arrows, about a minute) gives 15, again after 40 s.
insert into public.xp_play_kinds (kind, xp, gap_sec, what) values
  ('archery', 15, 40, 'a round of Korean archery (five arrows)')
on conflict (kind) do update set what = excluded.what;
