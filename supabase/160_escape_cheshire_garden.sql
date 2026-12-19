-- The tea house in Sinchon (신촌 명물길) 「웃음이 남은 자리」, chapters 1 and 2 in
-- one room: 159_escape_cheshire.sql again, with three more steps (the moving
-- seats, the painted peonies, the mushroom). The same rules as
-- src/core/escape-cheshire-rules.js and escape-cheshire-garden.js (the offline
-- game and the tests' copy): keep them alike.
--   make: which peony is the white one is drawn by lot; the rest never changes
--   clue: what the team may see now (the white one only once it was washed)
--   act:  every move (there are no number locks)
-- 50 minutes, six steps, 20,000 won of game money each; one to four at once,
-- nothing that needs two people.
-- The times of chapter 1 alone cannot be compared with six steps: they are
-- kept under the room name 'cheshire-1', and the board starts over.
-- Run once, after 159 and at the moment the new version of the site is live
-- (a game begun before it ends by the old steps only there): Supabase → SQL
-- Editor → paste → Run. Safe to run again.

begin;

update public.escape_clears set room = 'cheshire-1'
  where room = 'cheshire' and exists (select 1 from public.escape_room_defs where room = 'cheshire' and puzzles = 3);

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, open, ops_only)
  values ('cheshire', 6, array[0, 1, 3, 7, 15, 31], array[]::int[], 50, 50, 10, 20000, true, false)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- The tea that never ends: tea = { at: [seat of each guest], cups: [bool × 5], leaf }.
-- The gong: from the one in front back, each goes on to the next place that is free and has a cup.
create or replace function public.escape_cheshire_ring(tea jsonb) returns jsonb
language plpgsql immutable security definer set search_path = public as $$
declare
  a int[] := array(select x::int from jsonb_array_elements_text(tea -> 'at') with ordinality q(x, o) order by o);
  c boolean[] := array(select x::boolean from jsonb_array_elements_text(tea -> 'cups') with ordinality q(x, o) order by o);
  i int;
  t int;
begin
  for i in 1 .. 3 loop
    t := (a[i] + 1) % 5;
    while t <> a[i] and not c[t + 1] loop t := (t + 1) % 5; end loop;
    if not t = any (a) then a[i] := t; end if;
  end loop;
  return jsonb_build_object('at', to_jsonb(a), 'cups', to_jsonb(c),
    'leaf', case when 2 = any (a) then 0 else least(3, (tea ->> 'leaf')::int + 1) end);
end $$;
revoke all on function public.escape_cheshire_ring(jsonb) from public, anon, authenticated;

create or replace function public.escape_make_cheshire() returns jsonb
language sql volatile security definer set search_path = public as $$
  select '{"ans": [null, null, null, null, null, null], "reveal": ["chair", "cup", "brass", "seat", "peony", "mushroom"]}'::jsonb
    || jsonb_build_object('white', 1 + floor(random() * 3)::int); -- (never at an end of the row)
$$;
revoke all on function public.escape_make_cheshire() from public, anon, authenticated;

create or replace function public.escape_clue_cheshire(r public.escape_runs, me int, away int[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', greatest(1, r.n),
    'tidy', coalesce((r.extra ->> 'tidy')::boolean, false),
    'prop', coalesce((r.extra ->> 'prop')::boolean, false),
    'bowl', coalesce(r.extra ->> 'bowl', 'cracked'),
    'full', coalesce((r.extra ->> 'full')::boolean, false),
    'pulls', coalesce((r.extra ->> 'pulls')::int, 0),
    'tea', coalesce(r.extra -> 'tea', '{"at": [4, 2, 1], "cups": [true, true, true, true, true], "leaf": 0}'::jsonb),
    'wet', coalesce(r.extra -> 'wet', '[]'::jsonb),
    'white', case when r.done & 16 = 16 or coalesce(r.extra -> 'wet', '[]'::jsonb) @> (r.puz -> 'white') then r.puz -> 'white' else 'null'::jsonb end);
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
  v_tea jsonb := coalesce(r.extra -> 'tea', '{"at": [4, 2, 1], "cups": [true, true, true, true, true], "leaf": 0}'::jsonb);
  v_i int := case when jsonb_typeof(coalesce(arg -> 'seat', arg -> 'tree')) = 'number' and coalesce(arg ->> 'seat', arg ->> 'tree') in ('0', '1', '2', '3', '4')
    then coalesce(arg ->> 'seat', arg ->> 'tree')::int end; -- (a place or a peony, 0 to 4; null for anything else)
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
  when 'ring' then -- the gong: all move one place on, and the screen folds by a leaf, or is leaned shut
    if d & 8 = 8 or d & 7 <> 7 then return stage; end if;
    v_tea := public.escape_cheshire_ring(v_tea);
    if (v_tea ->> 'leaf')::int >= 3 then return jsonb_build_object('right', true, 'set_done', 8, 'extra', ex || jsonb_build_object('tea', v_tea)); end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('tea', v_tea));
  when 'cup' then -- a cup taken from an empty place: one at a time
    if d & 8 = 8 or d & 7 <> 7 or v_i is null or (v_tea -> 'cups') @> 'false'::jsonb or (v_tea -> 'at') @> to_jsonb(v_i) then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('tea', jsonb_set(v_tea, array['cups', v_i::text], 'false'::jsonb)));
  when 'putcup' then
    if d & 8 = 8 or d & 7 <> 7 or v_i is null or (v_tea -> 'cups' -> v_i) <> 'false'::jsonb then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('tea', jsonb_set(v_tea, array['cups', v_i::text], 'true'::jsonb)));
  when 'wash' then -- water poured over a peony
    if d & 16 = 16 or d & 15 <> 15 or v_i is null then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('wet', (select jsonb_agg(x order by x) from (
      select v_i as x union select y::int from jsonb_array_elements_text(coalesce(ex -> 'wet', '[]'::jsonb)) y) q)));
  when 'shove' then -- a peony pushed: only the one planted last night gives
    if d & 16 = 16 or d & 15 <> 15 or v_i is null then return stage; end if;
    if v_i = (r.puz ->> 'white')::int then return '{"right": true, "set_done": 16}'::jsonb; end if;
    return '{"wrong": true, "right": false, "penalty_ms": 30000}'::jsonb;
  when 'gate' then -- in at the hole, small, from the top of the wall
    if d & 32 = 32 or d & 31 <> 31 or not v_small or coalesce(arg ->> 'wall', '') <> 'true' then return stage; end if;
    return '{"right": true, "set_done": 32}'::jsonb;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_cheshire(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
