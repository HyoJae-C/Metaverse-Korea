-- Myeongdong's escape room (명동 방탈출) 「범인은 나」: its numbers and its three
-- functions for the frame of 120_escape_rooms.sql. The same rules as
-- src/core/escape-double-rules.js (the offline game and the tests' copy):
-- keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move (this room has no number locks)
-- 35 minutes, eight steps, ₩8,000; alone or as a team, no roles, nothing that
-- needs two people and nothing timed in seconds.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'double';
-- Run once, after 210: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, ops_only)
  values ('double', 8, array[0, 1, 2, 4, 8, 8, 48, 64], array[]::int[], 35, 35, 6, 8000, true)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

create or replace function public.escape_make_double() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_spot text := (array['clock', 'plant', 'minibar'])[1 + floor(random() * 3)::int];
  v_was jsonb := jsonb_build_object('chair', 1 + floor(random() * 3)::int, 'lamp', 1 + floor(random() * 3)::int, 'wardrobe', 1 + floor(random() * 2)::int);
  v_card int := floor(random() * 3)::int;
  v_towel int := v_card;
  v_out int := (v_card + 1 + floor(random() * 2)::int) % 3; -- (the towel left alone: never the card's at first, never the same twice running)
  v_swaps jsonb := '[]';
  v_view int := floor(random() * 5)::int;
  v_acts text[];
  v_slip int;
  v_tour int[];
  v_hide int := floor(random() * 4)::int;
  v_order int[];
  v_guests jsonb;
  a int;
  b int;
begin
  for i in 1..5 loop
    a := case when v_out = 0 then 1 else 0 end;
    b := case when v_out = 2 then 1 else 2 end;
    v_swaps := v_swaps || jsonb_build_array(jsonb_build_array(a, b));
    v_towel := case v_towel when a then b when b then a else v_towel end;
    v_out := (v_out + 1 + floor(random() * 2)::int) % 3;
  end loop;
  select array_agg(x order by o) into v_acts from (select x, random() o from unnest(array['reach', 'reach', 'reach', 'bow', 'stretch', 'look']) x) y;
  select n - 1 into v_slip from unnest(v_acts) with ordinality t (x, n) where x = 'reach' order by random() limit 1;
  select array_agg(x order by o) into v_tour from (select x, random() o from generate_series(0, 3) x) y;
  -- three left-handed, three who crack their neck, one of them both (v_order[1], the thief)
  select array_agg(x order by o) into v_order from (select x, random() o from generate_series(0, 7) x) y;
  select jsonb_agg(jsonb_build_object('left', array_position(v_order, g) <= 3, 'neck', array_position(v_order, g) in (1, 4, 5)) order by g) into v_guests from generate_series(0, 7) g;
  return jsonb_build_object(
    'spot', v_spot, 'was', v_was, 'card', v_card, 'swaps', v_swaps, 'view', v_view, 'acts', to_jsonb(v_acts), 'slip', v_slip,
    'tour', to_jsonb(v_tour), 'hide', v_hide, 'guests', v_guests, 'thief', v_order[1],
    'ans', jsonb_build_array(v_spot, null, v_towel, v_view, v_slip, v_hide, null, v_order[1]),
    'reveal', jsonb_build_array(v_spot, v_was, v_towel, v_view, v_slip, v_hide, 'dark', v_order[1]));
end $$;
revoke all on function public.escape_make_double() from public, anon, authenticated;

create or replace function public.escape_clue_double(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  v_curtain boolean := coalesce((r.extra ->> 'curtain')::boolean, false);
  v_light boolean := coalesce((r.extra ->> 'light')::boolean, true);
  o jsonb;
begin
  o := jsonb_build_object('n', greatest(1, r.n), 'items', coalesce(ex -> 'items', '[]'), 'at', coalesce(ex -> 'at', '{"chair": 0, "lamp": 0, "wardrobe": 0}'),
    'curtain', v_curtain, 'light', v_light, 'door', coalesce((ex ->> 'door')::boolean, false), 'mem', coalesce((ex ->> 'mem')::boolean, false), 'rec', ex -> 'rec');
  if d & 1 = 1 or (v_curtain and not v_light) then o := o || jsonb_build_object('spot', p -> 'spot'); end if;
  if d & 1 = 1 then o := o || jsonb_build_object('was', p -> 'was'); end if;
  if d & 2 = 2 then o := o || jsonb_build_object('towels', jsonb_build_object('card', p -> 'card', 'swaps', p -> 'swaps')); end if;
  if coalesce((ex ->> 'door')::boolean, false) then o := o || jsonb_build_object('view', p -> 'view'); end if;
  if coalesce((ex ->> 'mem')::boolean, false) then o := o || jsonb_build_object('acts', p -> 'acts', 'slip', p -> 'slip', 'tour', p -> 'tour', 'hide', p -> 'hide'); end if;
  if d & 64 = 64 then o := o || jsonb_build_object('guests', p -> 'guests'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_double(public.escape_runs, int, int[]) from public, anon, authenticated;

-- (the team's things with some gone and some come; each once)
create or replace function public.escape_db_swap(items jsonb, gone text[], come text[]) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(x order by o), '[]'::jsonb) from (
    select x, o from jsonb_array_elements_text(items) with ordinality t (x, o) where not x = any(gone)
    union all
    select c, 100 + o from unnest(come) with ordinality u (c, o) where not items ? c) y;
$$;
revoke all on function public.escape_db_swap(jsonb, text[], text[]) from public, anon, authenticated;

-- Every move. → { status?, right?, wrong?, lock_ms?, penalty_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_double(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  need int[] := array[0, 1, 2, 4, 8, 8, 48, 64];
  items jsonb := coalesce(r.extra -> 'items', '[]');
  hand text := arg ->> 'hand';
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  v_dark boolean := coalesce((r.extra ->> 'curtain')::boolean, false) and not coalesce((r.extra ->> 'light')::boolean, true);
  v_i int;
  v_n numeric;
  v_at jsonb;
  k int;
begin
  -- (a guess too soon after a wrong one; the curtain, the light, taking and using things, pushing and recording are never held up)
  if what in ('find', 'towel', 'match', 'shot', 'search', 'hide', 'accuse') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  -- (the step a move plays, ready: not done, and what it needs done)
  k := case what when 'find' then 0 when 'push' then 1 when 'towel' then 2 when 'take' then 3 when 'match' then 3 when 'shot' then 4
    when 'search' then 5 when 'record' then 6 when 'hide' then 6 when 'accuse' then 7 else null end;
  if k is not null and (d & (1 << k) <> 0 or d & need[k + 1] <> need[k + 1]) then return stage; end if;
  v_n := case when jsonb_typeof(arg -> 'i') = 'number' then (arg ->> 'i')::numeric else null end;
  if v_n is not null and v_n = trunc(v_n) and v_n between 0 and 20 then v_i := v_n::int; end if;
  case what
  when 'curtain' then
    return jsonb_build_object('extra', ex || jsonb_build_object('curtain', (arg -> 'on') is not distinct from 'true'::jsonb));
  when 'light' then
    return jsonb_build_object('extra', ex || jsonb_build_object('light', (arg -> 'on') is not distinct from 'true'::jsonb));
  when 'find' then -- the red dot in the dark
    if not v_dark or coalesce(arg ->> 'id', '') not in ('clock', 'plant', 'minibar') then return stage; end if;
    if arg ->> 'id' <> p ->> 'spot' then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 1, 'extra', ex || jsonb_build_object('items', public.escape_db_swap(items, '{}', array['recorder'])));
  when 'push' then -- one piece of furniture to one of its places
    if coalesce(arg ->> 'piece', '') not in ('chair', 'lamp', 'wardrobe') or jsonb_typeof(arg -> 'to') is distinct from 'number' then return stage; end if;
    v_n := (arg ->> 'to')::numeric;
    if v_n <> trunc(v_n) or v_n < 0 or v_n >= (case arg ->> 'piece' when 'wardrobe' then 3 else 4 end) then return stage; end if;
    v_at := '{"chair": 0, "lamp": 0, "wardrobe": 0}'::jsonb || coalesce(ex -> 'at', '{}') || jsonb_build_object(arg ->> 'piece', v_n::int);
    return jsonb_build_object('extra', ex || jsonb_build_object('at', v_at))
      || case when v_at = p -> 'was' then '{"right": true, "set_done": 2}'::jsonb else '{}'::jsonb end;
  when 'towel' then -- unfold one
    if v_i is null or v_i > 2 then return stage; end if;
    if v_i <> (p #>> '{ans,2}')::int then return wrong || '{"lock_ms": 8000}'; end if;
    return jsonb_build_object('right', true, 'set_done', 4, 'extra', ex || jsonb_build_object('items', public.escape_db_swap(items, '{}', array['card'])));
  when 'door' then -- the card in hand, on the reader
    if d & 4 = 0 or coalesce((ex ->> 'door')::boolean, false) or not (items ? 'card' and coalesce(hand, '') = 'card') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('door', true, 'items', public.escape_db_swap(items, array['card'], '{}')));
  when 'take' then -- the photo of my own room, off the board
    if not coalesce((ex ->> 'door')::boolean, false) or items ? 'photo' then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('items', public.escape_db_swap(items, '{}', array['photo'])));
  when 'match' then -- the photo in hand, standing at one of the places
    if not (items ? 'photo' and coalesce(hand, '') = 'photo') or v_i is null or v_i > 4 then return stage; end if;
    if v_i <> (p ->> 'view')::int then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 8, 'extra', ex || jsonb_build_object('items', public.escape_db_swap(items, array['photo'], array['memory'])));
  when 'load' then -- the memory into the recorder
    if not items ? 'memory' then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('mem', true, 'items', public.escape_db_swap(items, array['memory'], '{}')));
  when 'shot' then -- the two recordings, stopped at one moment (six acts of four seconds)
    if not coalesce((ex ->> 'mem')::boolean, false) or jsonb_typeof(arg -> 't') is distinct from 'number' then return stage; end if;
    v_n := (arg ->> 't')::numeric;
    if v_n < 0 or v_n >= 24 then return stage; end if;
    return case when floor(v_n / 4) = (p ->> 'slip')::int then '{"right": true, "set_done": 16}'::jsonb else wrong end;
  when 'search' then
    if not coalesce((ex ->> 'mem')::boolean, false) or v_i is null or v_i > 3 then return stage; end if;
    if v_i <> (p ->> 'hide')::int then return wrong || '{"lock_ms": 8000}'; end if;
    return jsonb_build_object('right', true, 'set_done', 32, 'extra', ex || jsonb_build_object('items', public.escape_db_swap(items, '{}', array['turtle'])));
  when 'record' then -- me, ten seconds, as I stood and walked: 30 to 40 [x, z]
    if jsonb_typeof(arg -> 'pts') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'pts') not between 30 and 40 then return stage; end if;
    if exists (select 1 from jsonb_array_elements(arg -> 'pts') q
      where case when jsonb_typeof(q) = 'array' and jsonb_array_length(q) = 2 and jsonb_typeof(q -> 0) = 'number' and jsonb_typeof(q -> 1) = 'number'
        then abs((q ->> 0)::numeric) >= 30 or abs((q ->> 1)::numeric) >= 30 else true end) then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('rec', arg -> 'pts'));
  when 'hide' then -- next door, holding my breath: the guard looks in
    if arg ->> 'room' is distinct from 'other' then return stage; end if;
    if jsonb_typeof(ex -> 'rec') is distinct from 'array' then return wrong || '{"seen": "nobody"}'; end if;
    -- (what he sees: a wedge from the door, SIGHT in the rules)
    if (select count(*) from jsonb_array_elements(ex -> 'rec') q where (q ->> 1)::numeric between -3.6 and 4 and abs((q ->> 0)::numeric + 2.5) <= 0.3 * (4 - (q ->> 1)::numeric))
      < jsonb_array_length(ex -> 'rec') * 0.8 then return wrong || '{"seen": "empty"}'; end if;
    return case when v_dark then '{"right": true, "set_done": 64}'::jsonb else wrong || '{"seen": "bright"}' end;
  when 'accuse' then
    if v_i is null or v_i > 7 then return stage; end if;
    return case when v_i = (p ->> 'thief')::int then '{"right": true, "open": true, "set_done": 128}'::jsonb else wrong || '{"penalty_ms": 120000}' end;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_double(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
