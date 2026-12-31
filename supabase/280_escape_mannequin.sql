-- Dongdaemun's escape room (동대문 방탈출) 「눈 떼지 마」: its numbers and its
-- three functions for the frame of 120_escape_rooms.sql. The same rules as
-- src/core/escape-mannequin-rules.js (the offline game and the tests' copy):
-- keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what the team may see (everyone the same: 132)
--   act:  every move (this room has no number locks)
-- The mall is a picture of its own in the players' browsers, so where a
-- mannequin stands is worked out there; what a step was done with (colours,
-- box, clothes, joints, locker) is checked here, and their order.
-- 60 minutes, twelve steps, ₩8,000; alone or as a team, no roles.
-- Operators only until opened:
--   update public.escape_room_defs set ops_only = false where room = 'mannequin';
-- Run once, after 270: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, ops_only)
  values ('mannequin', 12, array[0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], array[]::int[], 60, 60, 6, 8000, true)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

create or replace function public.escape_make_mannequin() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  -- who looks where in the staff room: [the chain of five from the red scarf, the locker the last one looks at]
  chains jsonb := '[
    [[3, 6, 1, 0, 5, 2, 4], 3], [[3, 1, 4, 2, 5, 0, 6], 1], [[5, 0, 4, 2, 3, 1, 6], 5], [[4, 2, 0, 3, 5, 1, 6], 2], [[3, 2, 1, 0, 4, 6, 5], 4], [[4, 2, 1, 0, 3, 6, 5], 6],
    [[3, 5, 0, 4, 2, 1, 6], 2], [[4, 2, 0, 3, 6, 1, 5], 5], [[4, 2, 0, 3, 5, 1, 6], 3], [[2, 1, 0, 3, 6, 4, 5], 0], [[0, 3, 4, 2, 5, 1, 6], 0], [[5, 0, 4, 2, 6, 1, 3], 3],
    [[1, 0, 4, 2, 5, 3, 6], 0], [[1, 0, 4, 2, 5, 3, 6], 3], [[0, 4, 2, 6, 1, 3, 5], 6], [[1, 0, 4, 2, 6, 3, 5], 4], [[2, 3, 1, 0, 5, 6, 4], 2], [[0, 3, 6, 1, 4, 2, 5], 4],
    [[2, 3, 1, 0, 4, 6, 5], 6], [[1, 0, 4, 2, 5, 3, 6], 1], [[5, 0, 4, 2, 6, 1, 3], 2], [[2, 4, 1, 0, 3, 6, 5], 5], [[5, 0, 4, 2, 3, 1, 6], 6], [[0, 1, 4, 2, 6, 3, 5], 5]
  ]';
  v_sizes int[];
  v_order int[];
  v_box int := (array[1, 2, 3, 5, 6, 7, 9, 10, 11])[1 + floor(random() * 9)::int];
  v_who text[];
  v_depth text[];
  v_gap int := 1 + floor(random() * 3)::int;
  v_dir boolean[] := array[random() < 0.5, random() < 0.5, random() < 0.5];
  v_chain int := floor(random() * 24)::int;
  v_ghost int := floor(random() * 6)::int;
  v_joints int[];
  v_ans jsonb;
begin
  select array_agg(x order by o) into v_sizes from (select x, random() o from generate_series(0, 3) x) y;
  select array_agg(array_position(v_sizes, n) - 1 order by n) into v_order from generate_series(0, 3) n;
  select array_agg(x order by o) into v_who from (select x, random() o from unnest(array['guard', 'porter', 'sew']) x) y;
  select array_agg(x order by o) into v_depth from (select x, random() o from unnest(array['guard', 'porter', 'sew']) x) y;
  if v_who[2] = v_depth[3] then v_who := array[v_who[2], v_who[1], v_who[3]]; end if; -- (the deepest is never in the middle)
  if v_dir[1] = v_dir[2] and v_dir[2] = v_dir[3] then v_dir[2] := not v_dir[2]; end if;
  select array_agg(case when v_dir[j] then v_gap else 4 - v_gap end order by j) into v_joints from generate_series(1, 3) j;
  v_ans := jsonb_build_array(to_jsonb(v_order), v_box, null, null, null, to_jsonb(v_who), null, to_jsonb(v_joints), chains -> v_chain -> 1, v_ghost, null, null);
  return jsonb_build_object(
    'sizes', to_jsonb(v_sizes), 'box', v_box, 'who', to_jsonb(v_who), 'depth', to_jsonb(v_depth), 'gap', v_gap, 'dir', to_jsonb(v_dir),
    'chain', v_chain, 'ghost', v_ghost, 'seed', 1 + floor(random() * 1000000)::int, 'ans', v_ans, 'reveal', v_ans);
end $$;
revoke all on function public.escape_make_mannequin() from public, anon, authenticated;

create or replace function public.escape_clue_mannequin(r public.escape_runs, me int, away int[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', greatest(1, r.n), 'sizes', r.puz -> 'sizes', 'box', r.puz -> 'box', 'who', r.puz -> 'who', 'depth', r.puz -> 'depth',
    'gap', r.puz -> 'gap', 'dir', r.puz -> 'dir', 'chain', r.puz -> 'chain', 'ghost', r.puz -> 'ghost', 'seed', r.puz -> 'seed',
    'got', coalesce(r.extra -> 'got', '[]'::jsonb));
$$;
revoke all on function public.escape_clue_mannequin(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move. Told twice (by two of a team, or after a lost answer), the second changes nothing.
create or replace function public.escape_act_mannequin(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  got jsonb := coalesce(r.extra -> 'got', '[]');
  d int := r.done;
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false}';
  k int;
  v_after text;
  v_right boolean := true;
begin
  -- what is done between two steps: the step it belongs to
  k := case what when 'torch' then 0 when 'fitted' then 2 when 'key' then 4 when 'card' then 5 when 'lamp' then 5 when 'fkey' then 8 when 'mkey' then 9 else null end;
  if k is not null then
    if got ? what or d & (1 << k) <> 0 then return '{}'; end if;
    if (k > 0 and d & (1 << (k - 1)) = 0) or (what = 'lamp' and not got ? 'card') then return stage; end if;
    if what = 'fkey' and (arg -> 'i') is distinct from (p #> '{ans,8}') then return wrong; end if;
    if what = 'mkey' and (arg -> 'i') is distinct from (p -> 'ghost') then return wrong; end if;
    return jsonb_build_object('extra', ex || jsonb_build_object('got', got || to_jsonb(what)));
  end if;
  k := case what when 'colours' then 0 when 'box' then 1 when 'through' then 2 when 'sewn' then 3 when 'store' then 4 when 'dress' then 5
    when 'posts' then 6 when 'window' then 7 when 'staff' then 8 when 'mirror' then 9 when 'child' then 10 when 'out' then 11 else null end;
  if k is null then return null; end if;
  if d & (1 << k) <> 0 then return '{}'; end if;
  v_after := case what when 'through' then 'fitted' when 'store' then 'key' when 'dress' then 'lamp' when 'staff' then 'fkey' when 'mirror' then 'mkey' else null end;
  if (k > 0 and d & (1 << (k - 1)) = 0) or (v_after is not null and not got ? v_after) then return stage; end if;
  v_right := case what
    when 'colours' then (arg -> 'order') is not distinct from (p #> '{ans,0}')
    when 'box' then (arg -> 'i') is not distinct from (p -> 'box')
    when 'dress' then (arg -> 'who') is not distinct from (p -> 'who')
    when 'window' then (arg -> 'joints') is not distinct from (p #> '{ans,7}')
    else true end;
  return case when v_right then jsonb_build_object('right', true, 'set_done', 1 << k) else wrong end;
end $$;
revoke all on function public.escape_act_mannequin(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
