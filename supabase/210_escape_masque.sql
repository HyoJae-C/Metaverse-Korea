-- Jamsil's escape room (잠실 방탈출) 「자정의 가면무도회」: its numbers and its
-- three functions for the frame of 120_escape_rooms.sql. The same rules as
-- src/core/escape-masque-rules.js (the offline game and the tests' copy):
-- keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see now (everyone the same: 132)
--   act:  every move (this room has no number locks)
-- 45 minutes, twelve steps, ₩8,000; alone or as a team, no roles, nothing that
-- needs two people and nothing timed in seconds.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'masque';
-- Run once, after 132: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, ops_only)
  values ('masque', 12, array[0, 1, 1, 6, 8, 16, 32, 1, 128, 425, 512, 1088], array[]::int[], 45, 45, 6, 8000, true)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- (a tile's neighbours on the 5 × 5 floor: cell = row * 5 + col)
create or replace function public.escape_mq_nbrs(c int) returns int[]
language sql immutable set search_path = public as $$
  select coalesce(array_agg(x), '{}') from unnest(array[
    case when c >= 5 then c - 5 end, case when c < 20 then c + 5 end,
    case when c % 5 > 0 then c - 1 end, case when c % 5 < 4 then c + 1 end]) x where x is not null;
$$;
revoke all on function public.escape_mq_nbrs(int) from public, anon, authenticated;

create or replace function public.escape_make_masque() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_seals text[] := array['rose', 'crown', 'swan', 'star', 'key', 'moon', 'harp', 'leaf', 'sun'];
  v_feathers text[] := array['red', 'blue', 'green', 'purple', 'white'];
  v_seal text := v_seals[1 + floor(random() * 9)::int];
  v_tags text[];
  v_waltz int[];
  v_partner int[] := '{}';
  v_next int[];
  v_served int := 1 + floor(random() * 4)::int;
  v_fans jsonb := jsonb_build_array(floor(random() * 3)::int, floor(random() * 6)::int);
  v_axles int[];
  v_wraps int := 2 + floor(random() * 4)::int;
  v_table int := floor(random() * 3)::int;
  v_guests jsonb := '[]';
  v_c int := floor(random() * 10)::int;
  v_fake text := (array['glass', 'glove', 'shoe', 'brooch'])[1 + floor(random() * 4)::int];
  v_real text[];
  v_twin int;
  v_a text;
  v_signs jsonb := '[]';
  v_swaps jsonb := '[]';
  v_coat int;
  v_cg jsonb;
  a int; b int; i int;
begin
  select array_agg(x order by random()) into v_tags from unnest(v_seals) x;
  -- the waltz: six tiles, each beside the last, none twice; from the south row, by the door
  loop
    v_waltz := array[20 + floor(random() * 5)::int];
    while array_length(v_waltz, 1) < 6 loop
      select array_agg(x) into v_next from unnest(public.escape_mq_nbrs(v_waltz[array_length(v_waltz, 1)])) x where not x = any(v_waltz);
      exit when v_next is null;
      v_waltz := v_waltz || v_next[1 + floor(random() * array_length(v_next, 1))::int];
    end loop;
    exit when array_length(v_waltz, 1) = 6;
  end loop;
  for i in 1..6 loop
    select array_agg(x) into v_next from unnest(public.escape_mq_nbrs(v_waltz[i])) x where not x = any(v_waltz);
    v_partner := v_partner || coalesce(v_next[1 + floor(random() * coalesce(array_length(v_next, 1), 1))::int], v_waltz[i]);
  end loop;
  select array_agg(x order by random()) into v_axles from generate_series(0, 2) x;
  -- the ten: each a mask and a plume of their own, and four more things
  select jsonb_agg(jsonb_build_object('mask', m, 'feather', f,
      'glass', (array['champagne', 'water'])[1 + floor(random() * 2)::int], 'glove', (array['white', 'black'])[1 + floor(random() * 2)::int],
      'shoe', (array['heel', 'flat'])[1 + floor(random() * 2)::int], 'brooch', (array['star', 'moon'])[1 + floor(random() * 2)::int]) order by random())
    into v_guests from unnest(array['silver', 'gold']) m, unnest(v_feathers) f;
  v_cg := v_guests -> v_c;
  -- (the one who shares the plume must differ in a true sign, or the true signs fit two)
  select array_agg(x) into v_real from unnest(array['glass', 'glove', 'shoe', 'brooch']) x where x <> v_fake;
  select (t.n - 1)::int into v_twin from jsonb_array_elements(v_guests) with ordinality t (g, n)
    where t.n - 1 <> v_c and t.g ->> 'feather' = v_cg ->> 'feather';
  if (select bool_and(v_guests -> v_twin ->> x = v_cg ->> x) from unnest(v_real) x) then
    v_a := v_real[1 + floor(random() * 3)::int];
    v_guests := jsonb_set(v_guests, array[v_twin::text, v_a], to_jsonb(case v_a
      when 'glass' then case when v_cg ->> v_a = 'champagne' then 'water' else 'champagne' end
      when 'glove' then case when v_cg ->> v_a = 'white' then 'black' else 'white' end
      when 'shoe' then case when v_cg ->> v_a = 'heel' then 'flat' else 'heel' end
      else case when v_cg ->> v_a = 'star' then 'moon' else 'star' end end));
  end if;
  foreach v_a in array array['feather', 'glass', 'glove', 'shoe', 'brooch'] loop
    v_signs := v_signs || jsonb_build_object('attr', v_a, 'wax', case when v_a = v_fake then 'black' else 'red' end,
      'val', case when v_a <> v_fake then v_cg ->> v_a
        when v_a = 'glass' then case when v_cg ->> v_a = 'champagne' then 'water' else 'champagne' end
        when v_a = 'glove' then case when v_cg ->> v_a = 'white' then 'black' else 'white' end
        when v_a = 'shoe' then case when v_cg ->> v_a = 'heel' then 'flat' else 'heel' end
        else case when v_cg ->> v_a = 'star' then 'moon' else 'star' end end);
  end loop;
  for i in 1..5 loop
    a := floor(random() * 10)::int; b := floor(random() * 9)::int;
    if b >= a then b := b + 1; end if;
    v_swaps := v_swaps || jsonb_build_array(jsonb_build_array(a, b));
  end loop;
  v_coat := array_position(v_tags, v_seal) - 1;
  return jsonb_build_object(
    'seal', v_seal, 'tags', to_jsonb(v_tags), 'waltz', to_jsonb(v_waltz), 'partner', to_jsonb(v_partner), 'served', v_served,
    'fans', v_fans, 'axles', to_jsonb(v_axles), 'wraps', v_wraps, 'table', v_table, 'guests', v_guests, 'c', v_c, 'fake', v_fake,
    'signs', v_signs, 'swaps', v_swaps,
    'ans', jsonb_build_array(v_coat, null, v_served, null, null, null, v_wraps, null, v_table, null, v_c, v_c),
    'reveal', jsonb_build_array(v_coat, to_jsonb(v_waltz), v_served, v_fans, true, to_jsonb(v_axles), v_wraps, true, v_table, v_fake, v_c, v_c));
end $$;
revoke all on function public.escape_make_masque() from public, anon, authenticated;

create or replace function public.escape_clue_masque(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  o jsonb;
begin
  o := jsonb_build_object('n', greatest(1, r.n), 'items', coalesce(ex -> 'items', '["invite"]'), 'mask', ex -> 'mask',
    'staff', coalesce((ex ->> 'staff')::boolean, false), 'st', coalesce((ex ->> 'st')::int, 0), 'placed', coalesce(ex -> 'placed', '[null, null, null]'),
    'seal', p -> 'seal', 'tags', p -> 'tags', 'waltz', p -> 'waltz', 'partner', p -> 'partner', 'served', p -> 'served',
    'looks', (select jsonb_agg(jsonb_build_object('mask', g ->> 'mask', 'feather', g ->> 'feather') order by n) from jsonb_array_elements(p -> 'guests') with ordinality t (g, n)),
    'swaps', p -> 'swaps',
    -- (the signs found: the plume, the glass, the glove, the shoe, the brooch, by the steps that find them)
    'found', coalesce((select jsonb_agg(s order by n) from jsonb_array_elements(p -> 'signs') with ordinality t (s, n)
      where d & (array[1, 8, 32, 128, 256])[n] <> 0), '[]'));
  if d & 1 = 1 then o := o || jsonb_build_object('guests', p -> 'guests'); end if;
  if d & 2 = 2 or ex ->> 'mask' = 'gold' then o := o || jsonb_build_object('fans', p -> 'fans'); end if;
  if d & 16 = 16 then o := o || jsonb_build_object('axles', p -> 'axles', 'wraps', p -> 'wraps'); end if;
  if d & 128 = 128 then o := o || jsonb_build_object('table', p -> 'table'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_masque(public.escape_runs, int, int[]) from public, anon, authenticated;

-- (the team's things with some gone and some come; each once)
create or replace function public.escape_mq_swap(items jsonb, gone text[], come text[]) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(x order by o), '[]'::jsonb) from (
    select x, o from jsonb_array_elements_text(items) with ordinality t (x, o) where not x = any(gone)
    union all
    select c, 100 + o from unnest(come) with ordinality u (c, o) where not items ? c) y;
$$;
revoke all on function public.escape_mq_swap(jsonb, text[], text[]) from public, anon, authenticated;

-- Every move. → { status?, right?, wrong?, lock_ms?, penalty_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_masque(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  d int := r.done;
  need int[] := array[0, 1, 1, 6, 8, 16, 32, 1, 128, 425, 512, 1088];
  items jsonb := coalesce(r.extra -> 'items', '["invite"]');
  hand text := coalesce(arg ->> 'hand', ''); -- (never null: a null would let a test of it pass)
  mask text := ex ->> 'mask';
  staff boolean := coalesce((ex ->> 'staff')::boolean, false);
  placed jsonb := coalesce(r.extra -> 'placed', '[null, null, null]');
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  v_i int;
  v_st int;
  v_back jsonb;
  v_can boolean;
  k int;
begin
  -- (a guess too soon after a wrong one; walking, taking, wearing and setting gears are never held up)
  if what in ('pocket', 'serve', 'cut', 'crank', 'wind', 'search', 'fake', 'name', 'accuse') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  -- (the step a move plays, ready: not done, and what it needs done)
  k := case what when 'pocket' then 0 when 'step' then 1 when 'serve' then 2 when 'cut' then 3 when 'unlock' then 4 when 'place' then 5
    when 'crank' then 5 when 'wind' then 6 when 'trace' then 7 when 'search' then 8 when 'fake' then 9 when 'name' then 10 when 'accuse' then 11 else null end;
  if k is not null and (d & (1 << k) <> 0 or d & need[k + 1] <> need[k + 1]) then return stage; end if;
  -- (a whole number, or null)
  v_i := case when jsonb_typeof(arg -> 'i') = 'number' and (arg ->> 'i')::numeric = floor((arg ->> 'i')::numeric) then (arg ->> 'i')::numeric::int else null end;
  case what
  when 'pocket' then -- a coat's pocket, turned out
    if v_i is null or v_i < 0 or v_i > 8 then return stage; end if;
    if v_i <> (p #>> '{ans,0}')::int then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 1, 'extra', ex || jsonb_build_object('items', public.escape_mq_swap(items, '{}', array['silver', 'card'])));
  when 'wear' then -- a mask from the bag, on the face (the other one off)
    if coalesce(arg ->> 'kind', '') not in ('silver', 'gold') or not items ? (arg ->> 'kind') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('mask', arg ->> 'kind'));
  when 'step' then -- a tile of the dance floor stepped on, in the silver mask
    v_i := case when jsonb_typeof(arg -> 'cell') = 'number' and (arg ->> 'cell')::numeric = floor((arg ->> 'cell')::numeric) then (arg ->> 'cell')::numeric::int else null end;
    if v_i is null or mask is distinct from 'silver' or not (p -> 'waltz') @> to_jsonb(v_i) then return stage; end if;
    v_st := coalesce((ex ->> 'st')::int, 0);
    if v_i = (p -> 'waltz' ->> v_st)::int then
      if v_st + 1 >= 6 then return jsonb_build_object('right', true, 'set_done', 2, 'extra', ex || jsonb_build_object('st', 6, 'items', public.escape_mq_swap(items, '{}', array['gold']))); end if;
      return jsonb_build_object('extra', ex || jsonb_build_object('st', v_st + 1));
    end if;
    if v_st > 0 and v_i = (p -> 'waltz' ->> (v_st - 1))::int then return stage; end if; -- (still on the last one)
    if v_st > 0 then return jsonb_build_object('extra', ex || '{"st": 0}', 'missed', true); end if;
    return stage;
  when 'take' then -- a thing picked up: the tray, the cake knife, a gear
    v_can := case arg ->> 'what' when 'tray' then mask is not null and not staff when 'knife' then staff when 'g0' then staff
      when 'g1' then mask = 'gold' when 'g2' then mask is not null else false end;
    if not coalesce(v_can, false) or items ? (arg ->> 'what') or placed @> to_jsonb(arg ->> 'what') then return stage; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('items', public.escape_mq_swap(items, '{}', array[arg ->> 'what'])));
  when 'serve' then -- the tray in hand, glasses on it from the tower
    v_i := case when jsonb_typeof(arg -> 'n') = 'number' and (arg ->> 'n')::numeric = floor((arg ->> 'n')::numeric) then (arg ->> 'n')::numeric::int else null end;
    if not (items ? 'tray' and hand = 'tray') or v_i is null or v_i < 0 or v_i > 6 then return stage; end if;
    if v_i <> (p ->> 'served')::int then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 4, 'extra', ex || jsonb_build_object('staff', true, 'items', public.escape_mq_swap(items, array['tray'], '{}')));
  when 'cut' then -- the knife in hand, at the cake
    if not (items ? 'knife' and hand = 'knife') or jsonb_typeof(arg -> 'tier') is distinct from 'number' or jsonb_typeof(arg -> 'slice') is distinct from 'number' then return stage; end if;
    if (arg ->> 'tier')::numeric not between 0 and 2 or (arg ->> 'slice')::numeric not between 0 and 7 then return stage; end if;
    if (arg ->> 'tier')::numeric <> (p #>> '{fans,0}')::numeric or (arg ->> 'slice')::numeric <> (p #>> '{fans,1}')::numeric then return wrong; end if;
    return jsonb_build_object('right', true, 'set_done', 8, 'extra', ex || jsonb_build_object('items', public.escape_mq_swap(items, array['knife'], array['key'])));
  when 'unlock' then -- the key in hand, on the machine room's door
    if not (items ? 'key' and hand = 'key') then return stage; end if;
    return jsonb_build_object('right', true, 'set_done', 16, 'extra', ex || jsonb_build_object('items', public.escape_mq_swap(items, array['key'], '{}')));
  when 'place' then -- a gear in hand, on an axle (one already there comes back to the bag)
    v_i := case when jsonb_typeof(arg -> 'at') = 'number' and (arg ->> 'at')::numeric = floor((arg ->> 'at')::numeric) then (arg ->> 'at')::numeric::int else null end;
    if v_i is null or v_i < 0 or v_i > 2 or hand not in ('g0', 'g1', 'g2') or not items ? hand then return stage; end if;
    v_back := placed -> v_i;
    return jsonb_build_object('extra', ex || jsonb_build_object('placed', jsonb_set(placed, array[v_i::text], to_jsonb(hand)),
      'items', public.escape_mq_swap(items, array[hand], case when jsonb_typeof(v_back) = 'string' then array[v_back #>> '{}'] else '{}' end)));
  when 'crank' then -- the crank turned: the gears must mesh
    if (select count(*) from jsonb_array_elements(placed) e where jsonb_typeof(e) = 'string') < 3 then return stage; end if;
    -- (wrong: they grind, and slip off their axles back into the bag)
    if exists (select 1 from generate_series(0, 2) a where placed ->> a <> 'g' || (p -> 'axles' ->> a)) then
      return wrong || jsonb_build_object('extra', ex || jsonb_build_object('placed', '[null, null, null]'::jsonb,
        'items', public.escape_mq_swap(items, '{}', array(select e from jsonb_array_elements_text(placed) with ordinality t (e, n) order by n))));
    end if;
    return '{"right": true, "set_done": 32}'::jsonb;
  when 'wind' then -- the rope round the cleat, so many times
    v_i := case when jsonb_typeof(arg -> 'n') = 'number' and (arg ->> 'n')::numeric = floor((arg ->> 'n')::numeric) then (arg ->> 'n')::numeric::int else null end;
    if v_i is null or v_i < 0 or v_i > 8 then return stage; end if;
    return case when v_i = (p ->> 'wraps')::int then '{"right": true, "set_done": 64}'::jsonb else wrong end;
  when 'trace' then -- the glitter on the balcony's floor
    if mask is distinct from 'gold' then return stage; end if;
    return '{"right": true, "set_done": 128}'::jsonb;
  when 'search' then -- under a round table
    if v_i is null or v_i < 0 or v_i > 2 then return stage; end if;
    return case when v_i = (p ->> 'table')::int then '{"right": true, "set_done": 256}'::jsonb else wrong end;
  when 'fake' then -- the sign that is a plant
    if arg ->> 'attr' is null or arg ->> 'attr' not in ('feather', 'glass', 'glove', 'shoe', 'brooch') then return stage; end if;
    return case when arg ->> 'attr' = p ->> 'fake' then '{"right": true, "set_done": 512}'::jsonb else wrong end;
  when 'name' then -- the guest on the dance card
    if v_i is null or v_i < 0 or v_i > 9 then return stage; end if;
    return case when v_i = (p ->> 'c')::int then '{"right": true, "set_done": 1024}'::jsonb else wrong end;
  when 'accuse' then -- the card in hand, to the guard: that dancer
    v_i := case when jsonb_typeof(arg -> 'd') = 'number' and (arg ->> 'd')::numeric = floor((arg ->> 'd')::numeric) then (arg ->> 'd')::numeric::int else null end;
    if not (items ? 'card' and hand = 'card') or v_i is null or v_i < 0 or v_i > 9 then return stage; end if;
    return case when v_i = (p ->> 'c')::int then '{"right": true, "open": true, "set_done": 2048}'::jsonb
      else '{"wrong": true, "right": false, "lock_ms": 3000, "penalty_ms": 180000}'::jsonb end;
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_masque(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
