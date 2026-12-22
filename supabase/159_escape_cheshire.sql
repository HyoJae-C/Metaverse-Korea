-- The tea house in Sinchon (신촌 명물길) 「웃음이 남은 자리」, chapter 1: its
-- numbers and its three functions for the frame of 120_escape_rooms.sql. The
-- same rules as src/core/escape-cheshire-rules.js (the offline game and the
-- tests' copy): keep the two alike.
--   make: nothing is drawn by lot; only what the last hint names
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move (there are no number locks)
-- 50 minutes, three steps, 20,000 won of game money each; one to four at once, nothing that needs two
-- people. Open to everyone, as the room already is when played alone; the
-- game plays alone on the device until this has been run.
-- Run once, after 132: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are then).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, open, ops_only)
  values ('cheshire', 3, array[0, 1, 3], array[]::int[], 50, 50, 6, 20000, true, false)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

create or replace function public.escape_make_cheshire() returns jsonb
language sql immutable security definer set search_path = public as $$
  select '{"ans": [null, null, null], "reveal": ["chair", "cup", "brass"]}'::jsonb;
$$;
revoke all on function public.escape_make_cheshire() from public, anon, authenticated;

create or replace function public.escape_clue_cheshire(r public.escape_runs, me int, away int[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', greatest(1, r.n),
    'tidy', coalesce((r.extra ->> 'tidy')::boolean, false),
    'prop', coalesce((r.extra ->> 'prop')::boolean, false),
    'bowl', coalesce(r.extra ->> 'bowl', 'cracked'),
    'full', coalesce((r.extra ->> 'full')::boolean, false),
    'pulls', coalesce((r.extra ->> 'pulls')::int, 0));
$$;
revoke all on function public.escape_clue_cheshire(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move. → { status?, right?, wrong?, set_done?, extra? }
create or replace function public.escape_act_cheshire(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ex jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  stage jsonb := '{"status": "stage"}';
  v_bowl text := coalesce(r.extra ->> 'bowl', 'cracked');
  v_small boolean := coalesce(arg ->> 'small', '') = 'true';
begin
  case what
  when 'tidy' then -- the chair pushed in, as the owner asked
    return jsonb_build_object('extra', ex || '{"tidy": true}'::jsonb);
  when 'climb' then -- the chair on its marks, and up on it
    if d & 1 = 1 or coalesce(ex ->> 'tidy', '') <> 'true' then return stage; end if;
    return '{"right": true, "set_done": 1}'::jsonb;
  when 'prop' then -- something set on the sill while the door is held open
    if d & 2 = 2 or d & 1 <> 1 or coalesce(arg ->> 'thing', '') not in ('cup', 'saucer') then return stage; end if;
    if arg ->> 'thing' = 'saucer' then return '{"wrong": true, "right": false}'::jsonb; end if;
    return jsonb_build_object('right', true, 'extra', ex || '{"prop": true}'::jsonb);
  when 'through' then
    if d & 2 = 2 or d & 1 <> 1 or coalesce(ex ->> 'prop', '') <> 'true' or not v_small then return stage; end if;
    return '{"right": true, "set_done": 2}'::jsonb;
  when 'bowl' then -- another bowl set on the tray's arm (an empty one)
    if d & 4 = 4 or d & 3 <> 3 or coalesce(arg ->> 'id', '') not in ('cracked', 'cup', 'basket', 'brass') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('bowl', arg ->> 'id', 'full', false));
  when 'empty' then -- its water poured away
    if d & 4 = 4 or d & 3 <> 3 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"full": false}'::jsonb);
  when 'pull' then -- the cord: the kettle runs into whatever stands there
    if d & 4 = 4 or d & 3 <> 3 then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('full', v_bowl = 'brass', 'pulls', coalesce((ex ->> 'pulls')::int, 0) + 1));
  when 'cross' then -- off the far end, onto the second table
    if d & 4 = 4 or d & 3 <> 3 or coalesce(ex ->> 'full', '') <> 'true' or not v_small then return stage; end if;
    return '{"right": true, "set_done": 4}'::jsonb;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_cheshire(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
