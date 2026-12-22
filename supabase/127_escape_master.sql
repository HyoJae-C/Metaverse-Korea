-- 127: the operators' master key for the escape rooms (Yozi 2026-12-12:
-- "solving them all myself takes too long: I need something like a master
-- key"). An operator in a running game opens the next puzzle without its
-- answer, one puzzle a press, to walk through a room and see its doors,
-- models and ending.
--   - Operators only: the server asks am_operator(), not the game.
--   - A game the key was used in is marked (escape_runs.master) and leaves
--     nothing behind: no clear (so no first-escape reward, no place on the
--     board, no page in the book) and no solve times for the difficulty
--     numbers.
-- Works for every room (press and the rooms of 120). Run once, after 126:
-- Supabase → SQL Editor → paste → Run. Safe to run again.

alter table public.escape_runs add column if not exists master boolean not null default false;

-- The end of a game: as before (116), but a game opened with the master key
-- is only closed.
create or replace function public.escape_finish(p_run uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.escape_runs;
begin
  update public.escape_runs set status = 'clear', finished_at = now() where id = p_run returning * into r;
  if r.master then return; end if;
  insert into public.escape_clears (user_id, room, run_id, ms, hints, team, stars)
    select m.user_id, r.room, r.id, (extract(epoch from r.finished_at - r.started_at) * 1000)::int, r.hints, r.n,
      case when r.hints = 0 then 3 when r.hints <= 3 then 2 else 1 end
    from public.escape_members m where m.run_id = r.id and m.paid_op is not null and not m.quit
    on conflict (user_id, run_id) do nothing;
end $$;
revoke all on function public.escape_finish(uuid) from public, anon, authenticated;

-- Solve times (119, 120): not of a game the key was used in.
create or replace function public.escape_solved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.done is distinct from old.done and new.started_at is not null and not new.master then
    insert into public.escape_solves (run_id, k, ms, tries, hints, hint_lv, team)
      select new.id, k, (extract(epoch from now() - new.started_at) * 1000)::int, new.tries, new.hints, coalesce(new.hint_lv[k + 1], 0), new.n
      from generate_series(0, 15) k
      where (new.done >> k) & 1 = 1 and (coalesce(old.done, 0) >> k) & 1 = 0
      on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.escape_solved() from public, anon, authenticated;

-- Open the next puzzle of my running game. → { status: 'ok', k, done, clear }
-- or signin, denied (not an operator), gone, stage (nothing left to open).
create or replace function public.escape_master(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  v_n int;
  v_need int;
  v_k int;
  v_clear boolean;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'signin'); end if;
  if not coalesce(public.am_operator(), false) then return jsonb_build_object('status', 'denied'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.room = 'press' then v_n := 10;
  else
    d := public.escape_def(r.room);
    if d.room is null then return jsonb_build_object('status', 'bad'); end if;
    v_n := d.puzzles;
  end if;
  for k in 0 .. v_n - 1 loop
    v_need := case when r.room = 'press' then public.escape_need(k) else d.need[k + 1] end;
    if (r.done >> k) & 1 = 0 and r.done & v_need = v_need then v_k := k; exit; end if;
  end loop;
  if v_k is null then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  update public.escape_runs set done = done | (1 << v_k), wait_until = null, master = true,
    unlocked = case when r.room = 'press' and v_k = 2 then true else unlocked end, -- (the first room: its key used, its press run)
    step = case when r.room = 'press' and v_k = 7 then 3 else step end
    where id = p_run returning done into r.done;
  v_clear := r.done = (1 << v_n) - 1;
  if v_clear then perform public.escape_finish(p_run); end if;
  return jsonb_build_object('status', 'ok', 'k', v_k, 'done', r.done, 'clear', v_clear);
end $$;
revoke all on function public.escape_master(uuid) from public, anon;
grant execute on function public.escape_master(uuid) to authenticated;

notify pgrst, 'reload schema';
