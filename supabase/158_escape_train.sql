-- Seoul Station's escape room (서울역 방탈출) 「00:17, 없는 막차」: its numbers
-- and its three functions for the frame of 120_escape_rooms.sql. The same
-- rules as src/core/escape-train-rules.js (the offline game and the tests'
-- copy): keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move that is not a number lock (locks 0, 1 and 5, the
--         terminal, the steel box and the film safe, are checked by the frame
--         against puz.ans)
-- 50 minutes, ten steps, ₩8,000; alone or as a team, no roles, nothing that
-- needs two people and nothing against a hidden clock.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'train';
-- Run once, after 132: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee)
  values ('train', 10, array[0, 1, 1, 6, 2, 2, 56, 56, 192, 256], array[0, 1, 5], 50, 50, 6, 8000)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- (a jsonb array in a random order)
create or replace function public.escape_tr_shuffle(a jsonb) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e;
$$;
revoke all on function public.escape_tr_shuffle(jsonb) from public, anon, authenticated;

-- (minutes after midnight, or before it when negative, as a station clock shows them)
create or replace function public.escape_tr_clock(m int) returns text
language sql immutable set search_path = public as $$
  select lpad((((m + 1440) % 1440) / 60)::text, 2, '0') || ':' || lpad((((m + 1440) % 1440) % 60)::text, 2, '0');
$$;
revoke all on function public.escape_tr_clock(int) from public, anon, authenticated;

create or replace function public.escape_make_train() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_lost text[] := array['key', 'scarf', 'recorder', 'umbrella', 'hat', 'glove'];
  -- four trains and, after the one that is not there (00:17), the maintenance car
  v_t int[] := array[-26 + floor(random() * 4)::int, -17 + floor(random() * 4)::int, -8 + floor(random() * 4)::int, 4 + floor(random() * 4)::int, 26 + floor(random() * 5)::int];
  v_fast int := 2 + floor(random() * 5)::int;
  v_sen int[];
  v_recs int[];
  ledger jsonb;
  sensor jsonb;
  v_dig int[];
  tags jsonb := '{}';
  v_four text[];
  v_struck int := 1 + floor(random() * 4)::int;
  slip jsonb := '[]';
  v_train text := '';
  tapes jsonb := public.escape_tr_shuffle('["red", "blue", "yellow", "green"]');
  v_steps text[];
  v_path int[] := array[12];
  v_line int := floor(random() * 3)::int;
  v_a int := 1 + floor(random() * 3)::int;
  v_more int := 1 + floor(random() * 2)::int;
  v_c int[];
  v_red int[] := '{}';
  v_blue int[] := '{}';
  v_both int[] := '{}';
  v_nums int[];
  v_code text;
  v_swap int;
  cars jsonb := public.escape_tr_shuffle('["guide", "medical", "power", "radio"]');
  v_nos int[];
  v_crew int[];
  v_left int;
  v_trainee int;
  v_cart int;
  log jsonb;
  inside jsonb;
  names jsonb;
  i int;
begin
  -- 0: the ledger (by the wall clock) and the sensor's strip (its clock fast by the same minutes on every line)
  v_sen := array[v_t[1], v_t[2], v_t[3], v_t[4], 17, v_t[5]];
  select array_agg(n order by o) into v_recs from (select n, random() o from generate_series(100, 999) n order by o limit 6) x;
  select jsonb_agg(jsonb_build_object('t', public.escape_tr_clock(v_t[k]), 'kind', case when k = 5 then 'works' else 'train' end) order by k) into ledger from generate_series(1, 5) k;
  select jsonb_agg(jsonb_build_object('t', public.escape_tr_clock(v_sen[k] + v_fast), 'rec', v_recs[k]::text) order by k) into sensor from generate_series(1, 6) k;
  -- 1: a tag on each thing; four on the slip, one line struck out
  select array_agg(n order by o) into v_dig from (select n, random() o from generate_series(1, 9) n) x;
  for i in 1..6 loop tags := tags || jsonb_build_object(v_lost[i], v_dig[i]); end loop;
  select array_agg(x order by o) into v_four from (select x, random() o from unnest(v_lost) x order by o limit 4) y;
  for i in 1..4 loop
    slip := slip || jsonb_build_array(jsonb_build_object('item', v_four[i], 'out', i = v_struck));
    if i <> v_struck then v_train := v_train || (tags ->> v_four[i]); end if;
  end loop;
  -- 3: from the bottom left lamp (12) to the top right (3): three to the east, three to the north
  select array_agg(x order by o) into v_steps from (select x, random() o from unnest(array['e', 'e', 'e', 'n', 'n', 'n']) x) y;
  for i in 1..6 loop v_path := v_path || (v_path[i] + case when v_steps[i] = 'e' then 1 else -4 end); end loop;
  -- 5: the films: in each row one place has both rings, one only red, one only blue
  for i in 0..2 loop
    select array_agg(c order by o) into v_c from (select c, random() o from generate_series(0, 2) c) y;
    v_both := v_both || (i * 3 + v_c[1]);
    v_red := v_red || (i * 3 + v_c[1]) || (i * 3 + v_c[2]);
    v_blue := v_blue || (i * 3 + v_c[1]) || (i * 3 + v_c[3]);
  end loop;
  select array_agg(n order by o) into v_nums from (select n, random() o from generate_series(1, 9) n) x;
  v_code := v_nums[v_both[1] + 1]::text || v_nums[v_both[2] + 1]::text || v_nums[v_both[3] + 1]::text;
  if v_code = v_train then -- (the approval number is not the train's)
    v_swap := v_nums[v_both[1] + 1]; v_nums[v_both[1] + 1] := v_nums[v_both[2] + 1]; v_nums[v_both[2] + 1] := v_swap;
    v_code := v_nums[v_both[1] + 1]::text || v_nums[v_both[2] + 1]::text || v_nums[v_both[3] + 1]::text;
  end if;
  -- 7: the crew, one who came out again, the trainee (not in the gate's log), and a cart
  select array_agg(n order by o) into v_nos from (select n, random() o from generate_series(10, 99) n order by o limit 7) x;
  v_crew := v_nos[1:2 + floor(random() * 3)::int];
  v_left := v_nos[5]; v_trainee := v_nos[6]; v_cart := v_nos[7];
  select jsonb_agg(e order by random()) into log from (
    select jsonb_build_object('kind', 'in', 'no', n) e from unnest(v_crew || v_left) n
    union all select jsonb_build_object('kind', 'cart', 'no', v_cart)) x;
  log := log || public.escape_tr_shuffle(jsonb_build_array(
    jsonb_build_object('kind', 'again', 'no', v_crew[1]), jsonb_build_object('kind', 'again', 'no', v_crew[2]), jsonb_build_object('kind', 'out', 'no', v_left)));
  select jsonb_agg(n order by n) into inside from unnest(v_crew || v_trainee) n;
  select jsonb_agg(n order by n) into names from unnest(v_crew || array[v_left, v_trainee, v_cart]) n;
  return jsonb_build_object(
    'ledger', ledger, 'sensor', sensor, 'tags', tags, 'slip', slip, 'tapes', tapes, 'path', to_jsonb(v_path), 'line', v_line,
    'power', jsonb_build_array(v_a, v_a * 2, v_a + v_more),
    'red', (select jsonb_agg(x order by x) from unnest(v_red) x), 'blue', (select jsonb_agg(x order by x) from unnest(v_blue) x), 'nums', to_jsonb(v_nums),
    'turns', jsonb_build_array(floor(random() * 4)::int, 1 + floor(random() * 3)::int), 'order', cars,
    'log', log, 'trainee', v_trainee, 'inside', inside, 'names', names, 'people', jsonb_array_length(inside),
    'ans', jsonb_build_array(v_recs[5]::text, v_train, null, null, null, v_code, null, null, null, null),
    'reveal', jsonb_build_array(null, null, tapes, to_jsonb(v_path), jsonb_build_array(v_a, v_a * 2, v_a + v_more), null, cars, inside,
      jsonb_build_object('line', v_line, 'no', v_code, 'car', cars -> 0),
      jsonb_build_object('train', v_train, 'people', jsonb_array_length(inside), 'purpose', 'rescue')));
end $$;
revoke all on function public.escape_make_train() from public, anon, authenticated;

create or replace function public.escape_clue_train(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  o jsonb;
begin
  o := jsonb_build_object('n', greatest(1, r.n), 'ledger', p -> 'ledger', 'sensor', p -> 'sensor');
  if d & 1 = 1 then
    o := o || jsonb_build_object('slip', p -> 'slip', 'tags', p -> 'tags',
      'tapes', (select jsonb_object_agg(c, (array['call', 'signal', 'platform', 'seal'])[n::int]) from jsonb_array_elements_text(p -> 'tapes') with ordinality t (c, n)));
  end if;
  if d & 2 = 2 then
    o := o || jsonb_build_object('train', p #> '{ans,1}', 'd1', coalesce((ex ->> 'd1')::boolean, false),
      'manual', jsonb_build_object('total', (p #>> '{power,0}')::int + (p #>> '{power,1}')::int + (p #>> '{power,2}')::int, 'more', (p #>> '{power,2}')::int - (p #>> '{power,0}')::int),
      'red', p -> 'red', 'blue', p -> 'blue', 'nums', p -> 'nums', 'turns', p -> 'turns');
  end if;
  -- (the drawing as it is seen: from the back of the sheet, left is right)
  if d & 4 = 4 then
    o := o || jsonb_build_object('drawing', (select jsonb_agg(((e #>> '{}')::int / 4) * 4 + 3 - ((e #>> '{}')::int % 4) order by n) from jsonb_array_elements(p -> 'path') with ordinality t (e, n)));
  end if;
  if d & 8 = 8 then o := o || jsonb_build_object('line', p -> 'line'); end if;
  if d & 32 = 32 then o := o || jsonb_build_object('code', p #> '{ans,5}', 'trainee', p -> 'trainee'); end if;
  if d & 56 = 56 then
    o := o || jsonb_build_object('d2', coalesce((ex ->> 'd2')::boolean, false), 'log', p -> 'log', 'names', p -> 'names',
      'cars', case when d & 64 = 64 then p -> 'order' else jsonb_build_object('first', p #> '{order,0}',
        'before', jsonb_build_array(p #> '{order,1}', p #> '{order,2}'), 'behind', jsonb_build_array(p #> '{order,3}', p #> '{order,2}')) end);
  end if;
  if d & 128 = 128 then o := o || jsonb_build_object('people', p -> 'people'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_train(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move that is not a lock. → { status?, right?, wrong?, lock_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_train(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  d1 boolean := coalesce((r.extra ->> 'd1')::boolean, false);
  d2 boolean := coalesce((r.extra ->> 'd2')::boolean, false);
  ok boolean;
begin
  -- (a guess too soon after a wrong one; using the key or the card is never held up)
  if what in ('tapes', 'tracks', 'power', 'cars', 'roster', 'dispatch', 'send') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  case what
  when 'tapes' then -- the four tapes, in the order things happened
    if d & 4 = 4 or d & 1 <> 1 or jsonb_typeof(arg -> 'order') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'order') <> 4 or not arg -> 'order' @> '["red", "blue", "yellow", "green"]'::jsonb then return stage; end if;
    return case when arg -> 'order' = p -> 'tapes' then '{"right": true, "set_done": 4}'::jsonb else wrong end;
  when 'door1' then -- the key, used on the signal room's door
    if d & 2 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"d1": true}');
  when 'tracks' then -- the relay board's lamps, from IN to OUT
    if d & 8 = 8 or d & 6 <> 6 or not d1 or jsonb_typeof(arg -> 'path') is distinct from 'array' then return stage; end if;
    return case when arg -> 'path' = p -> 'path' then '{"right": true, "set_done": 8}'::jsonb else wrong end;
  when 'power' then -- the three outputs
    if d & 16 = 16 or d & 2 <> 2 or not d1 or jsonb_typeof(arg -> 'v') is distinct from 'array' then return stage; end if;
    return case when arg -> 'v' = p -> 'power' then '{"right": true, "set_done": 16}'::jsonb else wrong end;
  when 'door2' then -- the card, held to the platform door's pad
    if d & 56 <> 56 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"d2": true}');
  when 'cars' then -- the four cars, from the front
    if d & 64 = 64 or d & 56 <> 56 or not d2 or jsonb_typeof(arg -> 'order') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'order') <> 4 or not arg -> 'order' @> '["guide", "medical", "power", "radio"]'::jsonb then return stage; end if;
    return case when arg -> 'order' = p -> 'order' then '{"right": true, "set_done": 64}'::jsonb else wrong end;
  when 'roster' then -- the name tags of those who are below, in any order
    if d & 128 = 128 or d & 56 <> 56 or not d2 or jsonb_typeof(arg -> 'in') is distinct from 'array' then return stage; end if;
    if jsonb_array_length(arg -> 'in') > 12 or exists (select 1 from jsonb_array_elements(arg -> 'in') e where jsonb_typeof(e) <> 'number') then return stage; end if;
    ok := coalesce((select jsonb_agg(e order by (e #>> '{}')::numeric) from jsonb_array_elements(arg -> 'in') e) = p -> 'inside', false);
    return case when ok then '{"right": true, "set_done": 128}'::jsonb else wrong end;
  when 'dispatch' then -- the open line, the approval number, the front car
    if d & 256 = 256 or d & 192 <> 192 then return stage; end if;
    ok := coalesce(arg ->> 'line' = p ->> 'line' and arg ->> 'no' = p #>> '{ans,5}' and arg ->> 'car' = p #>> '{order,0}', false);
    return case when ok then '{"right": true, "set_done": 256}'::jsonb else wrong end;
  when 'send' then -- the last broadcast: the train, how many, what for
    if d & 512 = 512 or d & 256 <> 256 then return stage; end if;
    ok := coalesce(arg ->> 'train' = p #>> '{ans,1}' and arg ->> 'people' = p ->> 'people' and arg ->> 'purpose' = 'rescue', false);
    return case when ok then '{"right": true, "open": true, "set_done": 512}'::jsonb else wrong end;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_train(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
