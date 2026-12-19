-- The tea house in Sinchon (신촌 명물길) 「웃음이 남은 자리」, all four chapters
-- in one room: 159_escape_cheshire.sql again, with thirteen more steps. The
-- same rules as src/core/escape-cheshire-rules.js, escape-cheshire-garden.js
-- and escape-cheshire-court.js (the offline game and the tests' copy): keep
-- them alike.
--   make: the white peony, the turtle's dance and the rabbit's watch are drawn
--         by lot; the rest never changes
--   clue: what the team may see now (the white one only once it was washed,
--         the dance and the watch only when they are come to)
--   act:  every move (there are no number locks)
-- 70 minutes, sixteen steps, 20,000 won of game money each; one to four at once,
-- nothing that needs two people.
-- The times of chapter 1 alone cannot be compared with sixteen steps: they are
-- kept under the room name 'cheshire-1', and the board starts over.
-- Run once, after 159 and at the moment the new version of the site is live
-- (a game begun before it ends by the old steps only there): Supabase → SQL
-- Editor → paste → Run. Safe to run again.

begin;

update public.escape_clears set room = 'cheshire-1'
  where room = 'cheshire' and exists (select 1 from public.escape_room_defs where room = 'cheshire' and puzzles = 3);

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, open, ops_only)
  values ('cheshire', 16, array[0, 1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095, 8191, 16383, 32767], array[]::int[], 70, 70, 8, 20000, true, false)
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

-- The hedgehog on its board of 7 by 6: where it stops, or null when it is out by the gate (north, at x 3).
create or replace function public.escape_cheshire_roll(ball jsonb, dir text) returns jsonb
language plpgsql immutable security definer set search_path = public as $$
declare
  x int := (ball ->> 0)::int;
  y int := (ball ->> 1)::int;
  dx int := case dir when 'e' then 1 when 'w' then -1 else 0 end;
  dy int := case dir when 's' then 1 when 'n' then -1 else 0 end;
begin
  for i in 1 .. 7 loop
    if y + dy < 0 and x + dx = 3 then return null; end if;
    exit when x + dx < 0 or y + dy < 0 or x + dx > 6 or y + dy > 5
      or ((x + dx) || ',' || (y + dy)) in ('1,5', '3,1', '4,0', '1,3', '6,3', '2,4', '6,2', '0,0'); -- (the stones)
    x := x + dx; y := y + dy;
  end loop;
  return jsonb_build_array(x, y);
end $$;
revoke all on function public.escape_cheshire_roll(jsonb, text) from public, anon, authenticated;

create or replace function public.escape_make_cheshire() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_dance text[] := '{}';
  v_side text;
  v_watch int := 8 + floor(random() * 57)::int; -- (in steps of five minutes; never near a time that reads the same in a mirror)
begin
  for i in 1 .. 5 loop -- (never the same side twice running; the first to me or from me, or it would show no mirror)
    select s into v_side from unnest(array['n', 'e', 's', 'w']) s where (i = 1 and s in ('n', 's')) or s <> v_dance[i - 1] order by random() limit 1;
    v_dance := v_dance || v_side;
  end loop;
  if random() < 0.5 then v_watch := 144 - v_watch; end if;
  return '{"ans": [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null], "reveal": ["chair", "cup", "brass", "seat", "peony", "mushroom", "hedgehog", "shadow", "dance", "nobody", "bean", "stair", "clock", "drawers", "tin", "seat"]}'::jsonb
    || jsonb_build_object('white', 1 + floor(random() * 3)::int, 'dance', to_jsonb(v_dance), 'watch', v_watch); -- (white: never at an end of the row)
end $$;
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
    'white', case when r.done & 16 = 16 or coalesce(r.extra -> 'wet', '[]'::jsonb) @> (r.puz -> 'white') then r.puz -> 'white' else 'null'::jsonb end,
    'ball', coalesce(r.extra -> 'ball', '[3, 4]'::jsonb),
    'shade', coalesce(r.extra -> 'shade', '{"body": null, "legs": null, "tail": null}'::jsonb),
    'dance', case when r.done & 128 = 128 then r.puz -> 'dance' else 'null'::jsonb end,
    'found', coalesce(r.extra -> 'found', '[]'::jsonb),
    'watch', case when r.done & 2048 = 2048 then r.puz -> 'watch' else 'null'::jsonb end,
    'chair', coalesce((r.extra ->> 'chair')::boolean, false),
    'served', coalesce((r.extra ->> 'served')::boolean, false));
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
  v_ball jsonb;
  v_shade jsonb := coalesce(r.extra -> 'shade', '{"body": null, "legs": null, "tail": null}'::jsonb);
  v_found jsonb := coalesce(r.extra -> 'found', '[]'::jsonb);
  v_cards int[];
  v_at int := 0;
  k text;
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
  when 'strike' then -- the hedgehog, struck: it rolls till something stops it
    if d & 64 = 64 or d & 63 <> 63 or coalesce(arg ->> 'dir', '') not in ('n', 'e', 's', 'w') then return stage; end if;
    v_ball := public.escape_cheshire_roll(coalesce(ex -> 'ball', '[3, 4]'::jsonb), arg ->> 'dir');
    if v_ball is null then return '{"right": true, "set_done": 64}'::jsonb; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('ball', v_ball));
  when 'call' then -- called back to where it began
    if d & 64 = 64 or d & 63 <> 63 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"ball": [3, 4]}'::jsonb);
  when 'shade' then -- a thing set before the lamp, or taken away (null): one place at a time
    if d & 128 = 128 or d & 127 <> 127 or coalesce(arg ->> 'spot', '') not in ('body', 'legs', 'tail')
      or not arg ? 'thing' or coalesce(arg ->> 'thing', 'jar') not in ('jar', 'table', 'cane', 'basket', 'fan') then return stage; end if;
    foreach k in array array['body', 'legs', 'tail'] loop
      if v_shade ->> k = arg ->> 'thing' then v_shade := v_shade || jsonb_build_object(k, null); end if;
    end loop;
    v_shade := v_shade || jsonb_build_object(arg ->> 'spot', arg -> 'thing');
    if v_shade = '{"body": "jar", "legs": "table", "tail": "cane"}'::jsonb then return jsonb_build_object('right', true, 'set_done', 128, 'extra', ex || jsonb_build_object('shade', v_shade)); end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('shade', v_shade));
  when 'dance' then -- five steps, done as in a mirror: to me, from me; the sides stay
    if d & 256 = 256 or d & 255 <> 255 or jsonb_typeof(arg -> 'steps') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'steps') <> 5 then return stage; end if;
    if arg -> 'steps' = (select jsonb_agg(case s when 'n' then 's' when 's' then 'n' else s end order by o) from jsonb_array_elements_text(r.puz -> 'dance') with ordinality q(s, o)) then return '{"right": true, "set_done": 256}'::jsonb; end if;
    return '{"wrong": true, "right": false}'::jsonb;
  when 'find' then -- one of the yakgwa under the cloth
    if d & 512 = 512 or d & 511 <> 511 or not v_small or jsonb_typeof(arg -> 'i') is distinct from 'number' or arg ->> 'i' not in ('0', '1', '2', '3') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('found', (select jsonb_agg(x order by x) from (
      select (arg ->> 'i')::int as x union select y::int from jsonb_array_elements_text(v_found) y) q)));
  when 'verdict' then -- who took them: nobody, once they are all there to show
    if d & 512 = 512 or d & 511 <> 511 or coalesce(arg ->> 'who', '') not in ('jack', 'hatter', 'hare', 'nobody') then return stage; end if;
    if arg ->> 'who' = 'nobody' and jsonb_array_length(v_found) = 4 then return '{"right": true, "set_done": 512}'::jsonb; end if;
    return '{"wrong": true, "right": false, "penalty_ms": 30000}'::jsonb;
  when 'measure' then -- the King measures me with what I hand him: over forty-two of them, and out
    if d & 1024 = 1024 or d & 1023 <> 1023 or coalesce(arg ->> 'by', '') not in ('broom', 'chopstick', 'spoon', 'thimble', 'bean') then return stage; end if;
    if arg ->> 'by' = 'bean' then return '{"right": true, "set_done": 1024}'::jsonb; end if;
    return '{"wrong": true, "right": false}'::jsonb;
  when 'stair' then -- five cards set up, and climbed: no step over two, and the ledge at ten
    if d & 2048 = 2048 or d & 2047 <> 2047 or jsonb_typeof(arg -> 'cards') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'cards') <> 5
      or exists (select 1 from jsonb_array_elements_text(arg -> 'cards') c where c is null or c not in ('1', '3', '4', '5', '6', '8', '9'))
      or (select count(distinct c) from jsonb_array_elements_text(arg -> 'cards') c) <> 5 then return stage; end if;
    v_cards := array(select c::int from jsonb_array_elements_text(arg -> 'cards') with ordinality q(c, o) order by o) || 10;
    for i in 1 .. 6 loop
      if v_cards[i] - v_at > 2 then return '{"wrong": true, "right": false}'::jsonb; end if;
      v_at := v_cards[i];
    end loop;
    return '{"right": true, "set_done": 2048}'::jsonb;
  when 'clock' then -- the wall clock set (in steps of five minutes from twelve)
    if d & 4096 = 4096 or d & 4095 <> 4095 or jsonb_typeof(arg -> 't') is distinct from 'number' then return stage; end if;
    if (arg ->> 't')::numeric = 144 - (r.puz ->> 'watch')::int then return '{"right": true, "set_done": 4096}'::jsonb; end if;
    return '{"wrong": true, "right": false}'::jsonb;
  when 'drawers' then -- five pulled out, one after another: where the cat left its smile
    if d & 8192 = 8192 or d & 8191 <> 8191 or jsonb_typeof(arg -> 'order') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'order') <> 5 then return stage; end if;
    if arg -> 'order' = '["door", "cord", "screen", "hole", "shade"]'::jsonb then return '{"right": true, "set_done": 8192}'::jsonb; end if;
    return '{"wrong": true, "right": false}'::jsonb;
  when 'sash' then -- something under the window while it is held up
    if d & 16384 = 16384 or d & 16383 <> 16383 or coalesce(arg ->> 'thing', '') not in ('cushion', 'cup', 'tin') then return stage; end if;
    if arg ->> 'thing' = 'tin' then return '{"right": true, "set_done": 16384}'::jsonb; end if;
    return '{"wrong": true, "right": false}'::jsonb;
  when 'pullout' then -- the chair drawn out for the cat
    if d & 32768 = 32768 or d & 32767 <> 32767 then return stage; end if;
    if coalesce(ex ->> 'served', '') = 'true' then return jsonb_build_object('right', true, 'set_done', 32768, 'extra', ex || '{"chair": true}'::jsonb); end if;
    return jsonb_build_object('extra', ex || '{"chair": true}'::jsonb);
  when 'serve' then -- a cup set at that place
    if d & 32768 = 32768 or d & 32767 <> 32767 then return stage; end if;
    if coalesce(ex ->> 'chair', '') = 'true' then return jsonb_build_object('right', true, 'set_done', 32768, 'extra', ex || '{"served": true}'::jsonb); end if;
    return jsonb_build_object('extra', ex || '{"served": true}'::jsonb);
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_cheshire(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
