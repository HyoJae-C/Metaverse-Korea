-- 119: escape room, when each puzzle was solved (Yozi 2026-12-10: test the
-- difficulty with the ten puzzles there are before adding more).
-- A line for every puzzle a team solves: minutes into the game, and the
-- team's wrong tries and hints so far. Written by a trigger on the game's
-- own row, so no move of the game changes; read by operators only.
-- Run once, after 116: Supabase → SQL Editor → paste → Run. Safe to run again.

create table if not exists public.escape_solves (
  run_id uuid not null references public.escape_runs (id) on delete cascade,
  k smallint not null,          -- the puzzle, 0 to 9
  ms int not null,              -- since the game began
  tries int not null,           -- the team's wrong tries up to here
  hints smallint not null,      -- hints taken up to here
  hint_lv smallint not null,    -- how far this puzzle's own hints went (0 to 3)
  team smallint not null,
  at timestamptz not null default now(),
  primary key (run_id, k)
);
alter table public.escape_solves enable row level security;
revoke all on public.escape_solves from anon, authenticated;

create or replace function public.escape_solved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.done is distinct from old.done and new.started_at is not null then
    insert into public.escape_solves (run_id, k, ms, tries, hints, hint_lv, team)
      select new.id, k, (extract(epoch from now() - new.started_at) * 1000)::int, new.tries, new.hints, coalesce(new.hint_lv[k + 1], 0), new.n
      from generate_series(0, 9) k
      where (new.done >> k) & 1 = 1 and (coalesce(old.done, 0) >> k) & 1 = 0
      on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.escape_solved() from public, anon, authenticated;
drop trigger if exists escape_solved on public.escape_runs;
create trigger escape_solved after update of done on public.escape_runs
  for each row execute function public.escape_solved();
