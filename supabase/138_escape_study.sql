-- The secret study (명동 방탈출) 「금비밀 박사의 비밀서재」: its numbers and its
-- three functions for the frame of 120_escape_rooms.sql. The same rules as
-- src/core/escape-study-rules.js (the offline game and the tests' copy): keep
-- the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move that is not the one lock (lock 8, the typewriter's four
--         picture keys, is checked by the frame against puz.ans)
-- Hard (fire 4), 50 minutes, fifteen steps, ₩8,000; alone or as a team, no
-- roles, nothing that needs two people and nothing against a hidden clock.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'study';
-- Run once, after 132: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee)
  values ('study', 15, array[0, 1, 2, 4, 2, 24, 32, 64, 136, 2, 64, 16, 15, 7680, 8448], array[8], 50, 50, 8, 8000)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- (a jsonb array in a random order)
create or replace function public.escape_sd_shuffle(a jsonb) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e;
$$;
revoke all on function public.escape_sd_shuffle(jsonb) from public, anon, authenticated;

-- (true when a is an array of exactly `len` whole numbers, each 0 .. top - 1)
create or replace function public.escape_sd_ints(a jsonb, len int, top int) returns boolean
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(a) is distinct from 'array' then false when jsonb_array_length(a) <> len then false
    else not exists (select 1 from jsonb_array_elements(a) e
      where case when jsonb_typeof(e) <> 'number' then true else (e #>> '{}')::numeric <> floor((e #>> '{}')::numeric) or (e #>> '{}')::numeric < 0 or (e #>> '{}')::numeric >= top end) end;
$$;
revoke all on function public.escape_sd_ints(jsonb, int, int) from public, anon, authenticated;

create or replace function public.escape_make_study() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_pins jsonb := '["red", "blue", "green", "yellow", "white", "black", "orange", "violet"]';
  v_alley jsonb := '["postbox", "awning", "bicycle", "window", "gate", "lantern"]';
  v_keys jsonb := '["moon", "sun", "star", "leaf", "wave", "key", "bird", "fish", "bell", "anchor", "heart", "cloud"]';
  v_crate text[] := array['tall', 'short', 'thick', 'thin', 'wide'];
  v_day jsonb := '["dawn", "noon", "dusk", "night"]';
  odd jsonb := jsonb_build_array(floor(random() * 4)::int, floor(random() * 6)::int);
  pins jsonb := public.escape_sd_shuffle(v_pins);
  pin jsonb := v_pins -> floor(random() * 8)::int;
  kept jsonb;
  cols jsonb := public.escape_sd_shuffle('["red", "blue", "green", "yellow", "orange", "violet"]') #- '{5}' #- '{4}' #- '{3}';
  v_hour int := 1 + floor(random() * 12)::int;
  keys jsonb := public.escape_sd_shuffle(v_keys) #- '{11}' #- '{10}' #- '{9}' #- '{8}' #- '{7}' #- '{6}' #- '{5}' #- '{4}';
  marks jsonb := public.escape_sd_shuffle('["tower", "bridge", "tree", "well", "gate", "rock"]');
  v_crease int := floor(random() * 5)::int;
  v_a int := floor(random() * 5)::int;
  v_b int := floor(random() * 4)::int;
  pages jsonb;
  shelves jsonb := (select jsonb_agg(floor(random() * 4)::int) from generate_series(1, 5));
  v_level int := 1 + floor(random() * 3)::int;
  v_spot int := floor(random() * 3)::int;
  v_mini int := floor(random() * 3)::int;
  v_book text := v_crate[1 + floor(random() * 5)::int];
  turns jsonb;
begin
  -- Three things of the alley keep a colour, in the alley's own order.
  select jsonb_agg(e order by o) into kept from (select e, o from jsonb_array_elements(v_alley) with ordinality t (e, o) order by random() limit 3) x;
  if v_b >= v_a then v_b := v_b + 1; end if;
  loop pages := public.escape_sd_shuffle(v_day); exit when pages <> v_day; end loop;
  loop turns := (select jsonb_agg(floor(random() * 4)::int) from generate_series(1, 3)); exit when turns <> '[0, 0, 0]'::jsonb; end loop;
  return jsonb_build_object(
    'odd', odd, 'pins', pins, 'pin', pin, 'kept', kept, 'cols', cols, 'hour', v_hour, 'keys', keys, 'marks', marks, 'crease', v_crease,
    'fold2', jsonb_build_array(least(v_a, v_b), greatest(v_a, v_b)), 'pages', pages, 'shelves', shelves, 'level', v_level, 'spot', v_spot,
    'mini', v_mini, 'crate', v_book, 'turns', turns,
    'ans', jsonb_build_array(null, null, null, null, null, null, null, null,
      (select string_agg(to_hex((select (o - 1)::int from jsonb_array_elements_text(v_keys) with ordinality a (x, o) where x = k)), '' order by n)
         from jsonb_array_elements_text(keys) with ordinality t (k, n)),
      null, null, null, null, null, null),
    'reveal', jsonb_build_array(odd, pin, cols, v_hour, v_crease, 'box', v_day, shelves, null,
      jsonb_build_array(v_level, v_spot), v_mini, jsonb_build_array(least(v_a, v_b), greatest(v_a, v_b)), v_book, 'turn', 'draw'));
end $$;
revoke all on function public.escape_make_study() from public, anon, authenticated;

create or replace function public.escape_clue_study(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  o jsonb;
  v_c int := (r.puz ->> 'crease')::int;
  v_a int := (r.puz #>> '{fold2,0}')::int;
  v_b int := (r.puz #>> '{fold2,1}')::int;
  flag boolean;
begin
  o := jsonb_build_object('n', greatest(1, r.n), 'odd', p -> 'odd', 'pins', p -> 'pins');
  if d & 1 = 1 then o := o || jsonb_build_object('pin', p -> 'pin', 'globe', coalesce((ex ->> 'globe')::int, 1)); end if;
  if d & 2 = 2 then
    o := o || jsonb_build_object(
      'unlocked', coalesce((ex ->> 'unlocked')::boolean, false),
      'kept', (select jsonb_agg(jsonb_build_object('thing', e, 'col', p -> 'cols' -> (n - 1)::int) order by n) from jsonb_array_elements(p -> 'kept') with ordinality t (e, n)),
      'marks', p -> 'marks', 'join', jsonb_build_array(p -> 'marks' -> v_c, p -> 'marks' -> (v_c + 1)), 'fold', coalesce((ex ->> 'fold')::int, -1),
      'door', p -> 'hour', 'stain', p -> 'level', 'cairn', p -> 'spot',
      'tank', coalesce((ex ->> 'tank')::int, 4), 'wreck', coalesce((ex ->> 'wreck')::int, ((p ->> 'spot')::int + 1) % 3));
  end if;
  if d & 4 = 4 then
    o := o || jsonb_build_object('clockKey', true, 'clock', coalesce((ex ->> 'clock')::int, (((p ->> 'hour')::int + 5) % 12) + 1), 'wound', coalesce((ex ->> 'wound')::boolean, false));
  end if;
  if d & 8 = 8 then o := o || jsonb_build_object('order', p -> 'keys'); end if;
  if d & 16 = 16 then
    o := o || jsonb_build_object('dug', coalesce((ex ->> 'dug')::boolean, false),
      'join2', jsonb_build_array(p -> 'marks' -> v_a, p -> 'marks' -> (v_a + 1), p -> 'marks' -> v_b, p -> 'marks' -> (v_b + 1)),
      'folds', coalesce(ex -> 'folds', '[]'), 'under', coalesce((ex ->> 'under')::boolean, false));
  end if;
  if d & 32 = 32 then o := o || jsonb_build_object('pages', coalesce(ex -> 'pages', p -> 'pages'), 'branch', coalesce((ex ->> 'branch')::boolean, false)); end if;
  if d & 64 = 64 then o := o || jsonb_build_object('window', p -> 'shelves', 'shelves', coalesce(ex -> 'shelves', '[0, 0, 0, 0, 0]'), 'worn', p -> 'mini'); end if;
  if d & 512 = 512 then o := o || '{"page1": true}'; end if;
  if d & 1024 = 1024 then o := o || jsonb_build_object('postKey', true, 'page2', coalesce((ex ->> 'page2')::boolean, false)); end if;
  if d & 2048 = 2048 then o := o || '{"page3": true}'; end if;
  -- The crate comes once the first four are done.
  if d & 15 = 15 then o := o || jsonb_build_object('gap', p -> 'crate'); end if;
  flag := d & 7680 = 7680;
  if flag then o := o || jsonb_build_object('turns', coalesce(ex -> 'turns', p -> 'turns')); end if;
  if d & 8192 = 8192 then o := o || '{"drawing": true}'; end if;
  return o;
end $$;
revoke all on function public.escape_clue_study(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move that is not the lock. → { status?, right?, wrong?, lock_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_study(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  unlocked boolean := coalesce((r.extra ->> 'unlocked')::boolean, false);
  wound boolean := coalesce((r.extra ->> 'wound')::boolean, false);
  guess boolean;
  v_i int;
  v_j int;
  f jsonb;
begin
  -- (a guess too soon after a wrong one; turning and setting are never held up)
  guess := what in ('pull', 'spines', 'mini', 'crate')
    or (what = 'globe' and coalesce((arg ->> 'press')::boolean, false))
    or (what in ('shelves', 'sheets') and coalesce((arg ->> 'set')::boolean, false))
    or (what = 'fold' and d & 16 = 0 and arg ->> 'i' is distinct from '-1')
    or (what = 'fold2' and case when jsonb_typeof(arg -> 'folds') = 'array' then jsonb_array_length(arg -> 'folds') = 2 else false end);
  if guess and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  case what
  when 'pull' then -- a spine of the bookcase
    if d & 1 = 1 or not public.escape_sd_ints(jsonb_build_array(arg -> 'row'), 1, 4) or not public.escape_sd_ints(jsonb_build_array(arg -> 'col'), 1, 6) then return stage; end if;
    return case when jsonb_build_array((arg ->> 'row')::int, (arg ->> 'col')::int) = p -> 'odd' then '{"right": true, "set_done": 1}'::jsonb else wrong end;
  when 'globe' then -- turned to a step; the pointer pressed
    if d & 2 = 2 or d & 1 = 0 or not public.escape_sd_ints(jsonb_build_array(arg -> 'at'), 1, 16) then return stage; end if;
    v_i := (arg ->> 'at')::int;
    ex := ex || jsonb_build_object('globe', v_i);
    if not coalesce((arg ->> 'press')::boolean, false) then return jsonb_build_object('extra', ex); end if;
    select (o - 1)::int * 2 into v_j from jsonb_array_elements(p -> 'pins') with ordinality t (e, o) where e = p -> 'pin';
    return case when v_i = v_j then jsonb_build_object('right', true, 'set_done', 2, 'extra', ex) else wrong || jsonb_build_object('extra', ex) end;
  when 'bookmark' then -- used on the reading stand
    if d & 2 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"unlocked": true}');
  when 'spines' then
    if d & 4 = 4 or d & 2 = 0 or not unlocked then return stage; end if;
    return case when arg -> 'order' = p -> 'cols' then '{"right": true, "set_done": 4}'::jsonb else wrong end;
  when 'wind' then -- the clock's key, used on the clock
    if d & 4 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"wound": true}');
  when 'clock' then -- its hands, set to an hour
    if d & 4 = 0 or not wound or not public.escape_sd_ints(jsonb_build_array(arg -> 'h'), 1, 13) or (arg ->> 'h')::int < 1 then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('clock', (arg ->> 'h')::int));
  when 'studio' then -- the album's photo studio: open at its hour
    if d & 8 = 8 or d & 4 = 0 or not wound then return stage; end if;
    return case when (ex ->> 'clock')::int is not distinct from (p ->> 'hour')::int then '{"right": true, "set_done": 8}'::jsonb else '{"status": "stage", "shut": true}'::jsonb end;
  when 'fold' then -- the atlas, on one crease (-1: unfolded)
    if d & 2 = 0 or not unlocked then return stage; end if;
    if arg ->> 'i' = '-1' then v_i := -1;
    elsif public.escape_sd_ints(jsonb_build_array(arg -> 'i'), 1, 5) then v_i := (arg ->> 'i')::int;
    else return stage; end if;
    ex := ex || jsonb_build_object('fold', v_i);
    if d & 16 = 16 or v_i = -1 then return jsonb_build_object('extra', ex); end if;
    return case when v_i = (p ->> 'crease')::int then jsonb_build_object('right', true, 'set_done', 16, 'extra', ex) else wrong || jsonb_build_object('extra', ex) end;
  when 'dig' then -- at the X
    if d & 16 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"dug": true}');
  when 'box' then -- the box, in the study, with the small key
    if d & 32 = 32 or d & 24 <> 24 or not coalesce((ex ->> 'dug')::boolean, false) then return stage; end if;
    return '{"right": true, "set_done": 32}';
  when 'pages' then -- the picture book's pages, put in an order
    if d & 32 = 0 or d & 64 = 64 or jsonb_typeof(arg -> 'order') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'order') <> 4 or not arg -> 'order' @> '["dawn", "noon", "dusk", "night"]'::jsonb or not '["dawn", "noon", "dusk", "night"]'::jsonb @> (arg -> 'order') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('pages', arg -> 'order'));
  when 'branch' then -- broken off in the dawn scene
    if d & 32 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"branch": true}');
  when 'bridge' then -- laid over the stream in the dusk scene
    if d & 64 = 64 or d & 32 = 0 or not coalesce((ex ->> 'branch')::boolean, false) then return stage; end if;
    return case when coalesce(ex -> 'pages', p -> 'pages') = '["dawn", "noon", "dusk", "night"]'::jsonb then '{"right": true, "set_done": 64}'::jsonb else '{"status": "stage", "order": true}'::jsonb end;
  when 'shelves' then
    if d & 128 = 128 or d & 64 = 0 or not public.escape_sd_ints(arg -> 'h', 5, 4) then return stage; end if;
    ex := ex || jsonb_build_object('shelves', arg -> 'h');
    if not coalesce((arg ->> 'set')::boolean, false) then return jsonb_build_object('extra', ex); end if;
    return case when arg -> 'h' = p -> 'shelves' then jsonb_build_object('right', true, 'set_done', 128, 'extra', ex) else wrong || jsonb_build_object('extra', ex) end;
  when 'tank' then -- the water's level and where the wreck lies
    if d & 2 = 0 or not unlocked or not public.escape_sd_ints(jsonb_build_array(arg -> 'level'), 1, 5) or not public.escape_sd_ints(jsonb_build_array(arg -> 'spot'), 1, 3) then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('tank', (arg ->> 'level')::int, 'wreck', (arg ->> 'spot')::int));
  when 'wreck' then -- into the wreck, in the sea book
    if d & 512 = 512 or d & 2 = 0 or not unlocked then return stage; end if;
    return case when (ex ->> 'tank')::int is not distinct from (p ->> 'level')::int and (ex ->> 'wreck')::int is not distinct from (p ->> 'spot')::int
      then '{"right": true, "set_done": 512}'::jsonb else '{"status": "stage", "sea": true}'::jsonb end;
  when 'mini' then
    if d & 1024 = 1024 or d & 64 = 0 or not public.escape_sd_ints(jsonb_build_array(arg -> 'i'), 1, 3) then return stage; end if;
    return case when (arg ->> 'i')::int = (p ->> 'mini')::int then '{"right": true, "set_done": 1024}'::jsonb else wrong end;
  when 'postbox' then -- the album's postbox, with its key
    if d & 1024 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"page2": true}');
  when 'fold2' then -- two creases, in either order ([]: unfolded)
    if d & 16 = 0 or d & 2048 = 2048 or jsonb_typeof(arg -> 'folds') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'folds') > 2 or not public.escape_sd_ints(arg -> 'folds', jsonb_array_length(arg -> 'folds'), 5) then return stage; end if;
    f := arg -> 'folds';
    if jsonb_array_length(f) < 2 or f -> 0 = f -> 1 then
      return jsonb_build_object('extra', ex || jsonb_build_object('folds', case when jsonb_array_length(f) = 0 then '[]'::jsonb else jsonb_build_array(f -> 0) end));
    end if;
    v_i := least((f ->> 0)::int, (f ->> 1)::int); v_j := greatest((f ->> 0)::int, (f ->> 1)::int);
    return case when jsonb_build_array(v_i, v_j) = p -> 'fold2' then jsonb_build_object('right', true, 'extra', ex || jsonb_build_object('folds', f, 'under', true))
      else wrong || jsonb_build_object('extra', ex || jsonb_build_object('folds', f)) end;
  when 'tunnel' then -- the end of the way under the map
    if d & 2048 = 2048 or d & 16 = 0 or not coalesce((ex ->> 'under')::boolean, false) then return stage; end if;
    return '{"right": true, "set_done": 2048}';
  when 'crate' then
    if d & 4096 = 4096 or d & 15 <> 15 or not '["tall", "short", "thick", "thin", "wide"]'::jsonb @> jsonb_build_array(arg -> 'book') or jsonb_typeof(arg -> 'book') is distinct from 'string' then return stage; end if;
    return case when arg ->> 'book' = p ->> 'crate' then '{"right": true, "set_done": 4096}'::jsonb else wrong end;
  when 'sheets' then -- the three pages on the light table, each turned 0..3 quarter turns
    if d & 8192 = 8192 or d & 7680 <> 7680 or not coalesce((ex ->> 'page2')::boolean, false) or not public.escape_sd_ints(arg -> 'turns', 3, 4) then return stage; end if;
    ex := ex || jsonb_build_object('turns', arg -> 'turns');
    if not coalesce((arg ->> 'set')::boolean, false) then return jsonb_build_object('extra', ex); end if;
    return case when arg -> 'turns' = '[0, 0, 0]'::jsonb then jsonb_build_object('right', true, 'set_done', 8192, 'extra', ex) else wrong || jsonb_build_object('extra', ex) end;
  when 'draw' then -- the drawing put into the manuscript
    if d & 16384 = 16384 or d & 8448 <> 8448 then return stage; end if;
    return '{"right": true, "open": true, "set_done": 16384}';
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_study(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
