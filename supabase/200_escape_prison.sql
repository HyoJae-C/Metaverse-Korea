-- Itaewon's escape room (이태원 방탈출) 「강철교도소: 새벽 5시 점호」: its numbers
-- and its three functions for the frame of 120_escape_rooms.sql. The same
-- rules as src/core/escape-prison-rules.js (the offline game and the tests'
-- copy): keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move (this room has no number locks)
-- 45 minutes, twelve steps, ₩8,000; alone or as a team, no roles, nothing that
-- needs two people and nothing timed in seconds.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'prison';
-- Run once, after 132: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, ops_only)
  values ('prison', 12, array[0, 1, 0, 3, 8, 16, 16, 16, 128, 256, 512, 1024], array[]::int[], 45, 45, 6, 8000, true)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

create or replace function public.escape_make_prison() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_steps int := 1 + floor(random() * 4)::int;
  v_dummy jsonb := jsonb_build_object(
    'head', (array['door', 'wall'])[1 + floor(random() * 2)::int],
    'shoes', (array['under', 'foot'])[1 + floor(random() * 2)::int],
    'blanket', (array['shoulder', 'chest'])[1 + floor(random() * 2)::int]);
  v_pipes text[];
  v_names text[];
  v_today int := floor(random() * 7)::int;
  v_rest int[];
  v_off int := floor(random() * 6)::int;
  v_chief int := floor(random() * 5)::int;
  v_rail int[];
  v_sizes text[] := '{}';
  v_cuts int[] := '{}';
  v_out int := floor(random() * 2)::int;
  v_dark int := floor(random() * 3)::int;
  v_at int;
  i int;
begin
  select array_agg(x order by random()) into v_pipes from unnest(array['steam', 'rust', 'cable']) x;
  select array_agg(x order by o) into v_names from (select x, random() o from unnest(array['KANG', 'MIN', 'SEO', 'YOON', 'HAN', 'BAEK', 'JO', 'NAM', 'OH', 'RYU']) x order by o limit 6) y;
  select array_agg(x order by o) into v_rest from (select x, random() o from generate_series(0, 6) x order by o limit 6) y;
  if v_chief >= v_off then v_chief := v_chief + 1; end if;
  -- (rest days are 0-based; the arrays 1-based: guard g's is v_rest[g + 1])
  -- (nobody rests today: the one on leave has the 휴가 stamp instead; six guards, six of seven days, so one day is free)
  i := array_position(v_rest, v_today);
  if i is not null then v_rest[i] := (select d from generate_series(0, 6) d where not d = any(v_rest)); end if;
  select array_agg(x order by random()) into v_rail from generate_series(0, 5) x;
  for i in 1..6 loop v_sizes := v_sizes || (array['90', '95', '100', '105'])[1 + floor(random() * 4)::int]; end loop;
  for i in 1..5 loop v_cuts := v_cuts || floor(random() * 4)::int; end loop;
  if v_cuts[1] = v_cuts[2] and v_cuts[2] = v_cuts[3] and v_cuts[3] = v_cuts[4] and v_cuts[4] = v_cuts[5] then v_cuts[3] := (v_cuts[1] + 1) % 4; end if;
  v_at := 2 * 5 + (5 - 1 - v_steps);
  return jsonb_build_object(
    'steps', v_steps, 'dummy', v_dummy, 'pipes', to_jsonb(v_pipes), 'names', to_jsonb(v_names), 'today', v_today,
    'rest', to_jsonb(v_rest), 'off', v_off, 'chief', v_chief, 'rail', to_jsonb(v_rail), 'sizes', to_jsonb(v_sizes),
    'cuts', to_jsonb(v_cuts), 'out', v_out, 'dark', v_dark,
    'ans', jsonb_build_array(null, v_at, null, null, array_position(v_pipes, 'steam') - 1, array_position(v_rail, v_off) - 1,
      null, null, null, v_rest[v_chief + 1], v_out, v_dark),
    'reveal', jsonb_build_array(true, v_at, v_dummy, true, array_position(v_pipes, 'steam') - 1, array_position(v_rail, v_off) - 1,
      true, to_jsonb(v_cuts), 'stairs', v_rest[v_chief + 1], v_out, v_dark));
end $$;
revoke all on function public.escape_make_prison() from public, anon, authenticated;

create or replace function public.escape_clue_prison(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  o jsonb;
begin
  o := jsonb_build_object('n', greatest(1, r.n), 'items', coalesce(ex -> 'items', '["spoon"]'), 'calls', coalesce(ex -> 'calls', '[]'),
    'dressed', coalesce((ex ->> 'dressed')::boolean, false), 'dug', coalesce((ex ->> 'dug')::int, 0), 'door', coalesce((ex ->> 'door')::boolean, false),
    'steps', p -> 'steps', 'rules', p -> 'dummy');
  if d & 8 = 8 then o := o || jsonb_build_object('pipes', p -> 'pipes'); end if;
  if d & 16 = 16 then
    o := o || jsonb_build_object(
      'roster', jsonb_build_object('names', p -> 'names', 'today', p -> 'today', 'rest', p -> 'rest', 'off', p -> 'off', 'chief', p -> 'chief'),
      'rail', jsonb_build_object('names', (select jsonb_agg(p -> 'names' -> (e #>> '{}')::int order by n) from jsonb_array_elements(p -> 'rail') with ordinality t (e, n)), 'sizes', p -> 'sizes'),
      'cuts', p -> 'cuts');
  end if;
  if d & 1024 = 1024 then o := o || jsonb_build_object('dark', p -> 'dark'); end if;
  if d & 512 = 512 then o := o || jsonb_build_object('out', p -> 'out'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_prison(public.escape_runs, int, int[]) from public, anon, authenticated;

-- (the team's things with some gone and some come; each once)
create or replace function public.escape_pr_swap(items jsonb, gone text[], come text[]) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(x order by o), '[]'::jsonb) from (
    select x, o from jsonb_array_elements_text(items) with ordinality t (x, o) where not x = any(gone)
    union all
    select c, 100 + o from unnest(come) with ordinality u (c, o) where not items ? c) y;
$$;
revoke all on function public.escape_pr_swap(jsonb, text[], text[]) from public, anon, authenticated;

-- Every move. → { status?, right?, wrong?, lock_ms?, penalty_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_prison(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  need int[] := array[0, 1, 0, 3, 8, 16, 16, 16, 128, 256, 512, 1024];
  items jsonb := coalesce(r.extra -> 'items', '["spoon"]');
  hand text := arg ->> 'hand';
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  v_i int;
  v_dug int;
  v_calls jsonb := coalesce(r.extra -> 'calls', '[]');
  v_ok boolean;
  k int;
begin
  -- (a guess too soon after a wrong one; taking, tying, using a key and the roll call are never held up)
  if what in ('tile', 'dummy', 'way', 'wear', 'carve', 'sneak', 'hookkey', 'channel', 'climb') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  -- (the step a move plays, ready: not done, and what it needs done)
  k := case what when 'grind' then 0 when 'tile' then 1 when 'dummy' then 2 when 'dig' then 3 when 'way' then 4 when 'wear' then 5
    when 'cap' then 6 when 'carve' then 7 when 'sneak' then 8 when 'hookkey' then 9 when 'channel' then 10 when 'climb' then 11 else null end;
  if k is not null and (d & (1 << k) <> 0 or d & need[k + 1] <> need[k + 1]) then return stage; end if;
  v_i := case when jsonb_typeof(arg -> 'i') = 'number' then (arg ->> 'i')::numeric::int else null end;
  case what
  when 'grind' then -- the spoon in hand, on the bed's edge
    if not (items ? 'spoon' and hand = 'spoon') then return stage; end if;
    return jsonb_build_object('right', true, 'set_done', 1, 'extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, array['spoon'], array['flat'])));
  when 'tile' then -- the flat spoon in hand, into the grout round one tile
    if not (items ? 'flat' and hand = 'flat') or jsonb_typeof(arg -> 'at') is distinct from 'number' then return stage; end if;
    return case when (arg ->> 'at')::numeric = (p #>> '{ans,1}')::numeric then '{"right": true, "set_done": 2}'::jsonb else wrong end;
  when 'dummy' then -- the sleeper, as the rules board shows one
    if not (arg ->> 'head' in ('door', 'wall') and arg ->> 'shoes' in ('under', 'foot') and arg ->> 'blanket' in ('shoulder', 'chest')) then return stage; end if;
    v_ok := arg ->> 'head' = p #>> '{dummy,head}' and arg ->> 'shoes' = p #>> '{dummy,shoes}' and arg ->> 'blanket' = p #>> '{dummy,blanket}';
    return case when v_ok then '{"right": true, "set_done": 4}'::jsonb else wrong end;
  when 'dig' then -- the flat spoon in hand, at the tunnel's face: four goes
    if not (items ? 'flat' and hand = 'flat') then return stage; end if;
    v_dug := coalesce((ex ->> 'dug')::int, 0) + 1;
    if v_dug >= 4 then return jsonb_build_object('right', true, 'set_done', 8, 'extra', ex || jsonb_build_object('dug', v_dug)); end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('dug', v_dug));
  when 'way' then -- the tunnel's fork
    if v_i is null or v_i < 0 or v_i > 2 then return stage; end if;
    return case when v_i = (p #>> '{ans,4}')::int then '{"right": true, "set_done": 16}'::jsonb else wrong end;
  when 'wear' then -- a shirt off the rail
    if v_i is null or v_i < 0 or v_i > 5 then return stage; end if;
    if v_i <> (p #>> '{ans,5}')::int then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 32, 'extra', ex || '{"dressed": true}');
  when 'cap' then -- the washer's filter cap
    return jsonb_build_object('right', true, 'set_done', 64, 'extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, '{}', array['sheet'])));
  when 'grapple' then -- off the workshop's tool wall
    if d & 16 = 0 or items ? 'grapple' or items ? 'rope' then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, '{}', array['grapple'])));
  when 'tie' then -- the sheet and the grapple, tied into a rope
    if not (items ? 'sheet' and items ? 'grapple') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, array['sheet', 'grapple'], array['rope'])));
  when 'carve' then -- five depths filed into the pine blank
    if jsonb_typeof(arg -> 'cuts') is distinct from 'array' or jsonb_array_length(arg -> 'cuts') <> 5 then return stage; end if;
    if exists (select 1 from jsonb_array_elements(arg -> 'cuts') e where jsonb_typeof(e) <> 'number') then return stage; end if;
    if (select jsonb_agg((e #>> '{}')::numeric::int order by n) from jsonb_array_elements(arg -> 'cuts') with ordinality t (e, n)) <> p -> 'cuts' then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 128, 'extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, '{}', array['wkey'])));
  when 'door' then -- the wooden key in hand, on the workshop's door
    if d & 128 = 0 or not (items ? 'wkey' and hand = 'wkey') then return stage; end if;
    return jsonb_build_object('extra', ex || '{"door": true}');
  when 'sneak' then -- the guard room's door: the round on the stairs (the corridor's clock: the first two minutes of four in the corridor), in a guard's shirt
    if not coalesce((ex ->> 'door')::boolean, false) then return stage; end if;
    if floor(extract(epoch from now()) / 60)::bigint % 4 < 2 then return '{"wrong": true, "right": false, "lock_ms": 5000, "penalty_ms": 180000, "seen": "guard"}'::jsonb; end if;
    if not coalesce((ex ->> 'dressed')::boolean, false) then return '{"wrong": true, "right": false, "lock_ms": 5000, "penalty_ms": 180000, "seen": "camera"}'::jsonb; end if;
    return '{"right": true, "set_done": 256}'::jsonb;
  when 'hookkey' then -- a key off the board, tried in the drawer
    if v_i is null or v_i < 0 or v_i > 6 then return stage; end if;
    if v_i <> (p #>> '{ans,9}')::int then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 512, 'extra', ex || jsonb_build_object('items', public.escape_pr_swap(items, '{}', array['tape'])));
  when 'channel' then -- the sewer's fork
    if v_i is null or v_i not in (0, 1) then return stage; end if;
    return case when v_i = (p ->> 'out')::int then '{"right": true, "set_done": 1024}'::jsonb else wrong end;
  when 'climb' then -- the rope in hand, thrown at one stretch of the wall
    if not (items ? 'rope' and hand = 'rope' and items ? 'tape') or v_i is null or v_i < 0 or v_i > 2 then return stage; end if;
    return case when v_i = (p ->> 'dark')::int then '{"right": true, "open": true, "set_done": 2048}'::jsonb
      else '{"wrong": true, "right": false, "lock_ms": 3000, "penalty_ms": 180000, "seen": "light"}'::jsonb end;
  when 'rollcall' then -- a guard looks in (04:25 and 04:45 by the game's clock: 35 and 15 minutes left); once each
    k := case when jsonb_typeof(arg -> 'n') = 'number' then (arg ->> 'n')::numeric::int else null end;
    if k is null or k not in (1, 2) or v_calls @> to_jsonb(k) then return stage; end if;
    if extract(epoch from r.ends_at - now()) > (case k when 1 then 35 else 15 end) * 60 + 30 then return stage; end if; -- (not yet)
    v_ok := d & 4 = 4 or (arg -> 'bed') = 'true'::jsonb;
    return jsonb_build_object('extra', ex || jsonb_build_object('calls', v_calls || to_jsonb(k)), 'rollcall', case when v_ok then 'ok' else 'empty' end)
      || case when v_ok then '{}'::jsonb else '{"penalty_ms": 180000}'::jsonb end;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_prison(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
