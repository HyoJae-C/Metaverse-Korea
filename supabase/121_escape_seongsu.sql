-- The Seongsu escape room (성수 방탈출) 「팝업 오픈 전야」: its numbers and
-- its three functions for the frame of 120_escape_rooms.sql. The same rules
-- as src/core/escape-seongsu-rules.js (the offline game and the tests' copy):
-- keep the two alike.
--   make: a team's answers, made when the team begins
--   clue: what member `me` may see now
--   act:  every move that is not a number lock (locks 1 and 5 are checked
--         by the frame against puz.ans)
-- Easy (fire 2), 20 minutes, made to be finished alone; a few things are
-- done together when there are two or more. Operators only until opened.
-- Run once, after 120: Supabase → SQL Editor → paste → Run. Safe to run again
-- (it keeps open/ops_only as they are).

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee)
  values ('seongsu', 9, array[0, 1, 2, 2, 2, 28, 32, 64, 128], array[1, 5], 20, 20, 6, 5000)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- (a jsonb array in a random order)
create or replace function public.escape_ss_shuffle(a jsonb) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e;
$$;
revoke all on function public.escape_ss_shuffle(jsonb) from public, anon, authenticated;

create or replace function public.escape_make_seongsu() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_products jsonb := '["cap", "bear", "mug", "tote", "keyring", "socks", "case", "note"]';
  v_tapes text[] := array['red', 'blue', 'green'];
  v_marks text[] := array['heart', 'bone', 'paw'];
  v_letters text[] := array['B', 'O', 'R', 'I'];
  cols jsonb := public.escape_ss_shuffle('["pink", "mint", "yellow", "sky", "violet"]');
  tags jsonb := '{}';
  p text;
  v_price int;
  v_lead text;
  v_at int;
  receipt jsonb := public.escape_ss_shuffle(v_products) #- '{7}' #- '{6}' #- '{5}' #- '{4}' #- '{3}';
  pack jsonb := public.escape_ss_shuffle(v_products) #- '{7}' #- '{6}' #- '{5}' #- '{4}';
  shapes jsonb := public.escape_ss_shuffle('["circle", "triangle", "square", "star"]');
  v_red int := floor(random() * 10);
  v_green int := floor(random() * 10);
  v_blue int := floor(random() * 10);
  coins jsonb := (select jsonb_agg(e) from (select e from jsonb_array_elements('["mannequin", "fitting1", "fitting2", "plant", "bags", "lockers", "aprons"]'::jsonb) e order by random() limit 3) x);
  target jsonb := jsonb_build_array(v_tapes[1 + floor(random() * 3)::int], v_marks[1 + floor(random() * 3)::int], 1 + floor(random() * 3)::int);
  near jsonb := '[]';
  far jsonb;
  boxes jsonb;
  v_box int;
  plugs jsonb := public.escape_ss_shuffle('["red", "yellow", "blue", "white"]');
begin
  for p in select jsonb_array_elements_text(v_products) loop
    v_price := (5 + floor(random() * 45)::int) * 1000;
    v_lead := (v_price / 1000)::text;
    v_at := floor(random() * length(v_lead))::int;
    tags := tags || jsonb_build_object(p, jsonb_build_object('price', v_price, 'at', v_at, 'd', substr(v_lead, v_at + 1, 1)::int));
  end loop;
  -- The stock room's twelve boxes: the one, six that miss one sticker, five others.
  select jsonb_agg(b) into near from (
    select jsonb_build_array(t, target -> 1, target -> 2) b from unnest(v_tapes) t where t <> target ->> 0
    union all select jsonb_build_array(target -> 0, m, target -> 2) from unnest(v_marks) m where m <> target ->> 1
    union all select jsonb_build_array(target -> 0, target -> 1, d) from generate_series(1, 3) d where d <> (target ->> 2)::int) x;
  select jsonb_agg(b) into far from (
    select jsonb_build_array(t, m, d) b from unnest(v_tapes) t, unnest(v_marks) m, generate_series(1, 3) d
      where (t = target ->> 0)::int + (m = target ->> 1)::int + (d = (target ->> 2)::int)::int <= 1
      order by random() limit 5) x;
  boxes := public.escape_ss_shuffle(jsonb_build_array(target) || near || far);
  select (o - 1)::int into v_box from jsonb_array_elements(boxes) with ordinality t (e, o) where e = target;
  return jsonb_build_object(
    'shelf', cols #- '{4}', 'decoy', cols -> 4, 'tags', tags, 'receipt', receipt, 'pack', pack, 'packShapes', shapes,
    'red', v_red, 'green', v_green, 'blue', v_blue, 'coins', coins, 'target', target, 'boxes', boxes, 'box', v_box, 'plugs', plugs,
    'ans', jsonb_build_array(null, (select string_agg((tags -> x ->> 'd'), '' order by o) from jsonb_array_elements_text(receipt) with ordinality t (x, o)),
                             null, null, null, format('%s%s%s', v_red, v_green, v_blue), null, null, null),
    'reveal', jsonb_build_array(cols #- '{4}', null,
                                (select jsonb_agg(x || ':' || (shapes ->> (o - 1)::int) order by o) from jsonb_array_elements_text(pack) with ordinality t (x, o)),
                                'flash', coins, null, v_box,
                                (select jsonb_agg(v_letters[o] || ':' || x order by o) from jsonb_array_elements_text(plugs) with ordinality t (x, o)), null));
end $$;
revoke all on function public.escape_make_seongsu() from public, anon, authenticated;

create or replace function public.escape_clue_seongsu(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  n int := greatest(1, r.n);
  d int := r.done;
  o jsonb;
begin
  o := jsonb_build_object('n', n, 'decoy', p -> 'decoy', 'tags', p -> 'tags',
    'shelf', case when d & 1 = 1 then p -> 'shelf' else public.escape_deal(p -> 'shelf', n, me, away) end);
  if d & 1 = 1 then
    o := o || jsonb_build_object('register', coalesce((ex ->> 'register')::boolean, false));
    if coalesce((ex ->> 'register')::boolean, false) then o := o || jsonb_build_object('receipt', public.escape_deal(p -> 'receipt', n, me, away)); end if;
  end if;
  -- The coins can be found from the start (Yozi 2026-12-11).
  o := o || jsonb_build_object(
    'found', (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(coalesce(ex -> 'found', '[]')) e where p -> 'coins' @> jsonb_build_array(e)),
    'looked', coalesce(ex -> 'found', '[]'));
  if d & 2 = 2 then
    o := o || jsonb_build_object('pack', p -> 'pack',
      'order', case when d & 4 = 4 then p -> 'packShapes' else public.escape_deal(p -> 'packShapes', n, me, away) end);
  end if;
  -- The three digits: each shown to one member, so a team has to say them out loud.
  if d & 4 = 4 then o := o || jsonb_build_object('red', case when 0 % n = me or 0 % n = any (away) then p -> 'red' else 'null'::jsonb end); end if;
  if d & 8 = 8 then o := o || jsonb_build_object('green', case when 1 % n = me or 1 % n = any (away) then p -> 'green' else 'null'::jsonb end); end if;
  if d & 16 = 16 then o := o || jsonb_build_object('blue', case when 2 % n = me or 2 % n = any (away) then p -> 'blue' else 'null'::jsonb end); end if;
  if d & 32 = 32 then
    o := o || jsonb_build_object('slip', public.escape_deal(p -> 'target', n, me, away), 'boxes', p -> 'boxes',
      'truck', coalesce((ex ->> 'truck')::boolean, false), 'lifted', coalesce(ex -> 'lifted', '[]'), 'tried', coalesce(ex -> 'tried', '[]'));
  end if;
  if d & 64 = 64 then
    o := o || jsonb_build_object('wiring', public.escape_deal(p -> 'plugs', n, me, away), 'wired', coalesce((ex ->> 'wired')::boolean, false), 'box', p -> 'box');
  end if;
  if d & 128 = 128 then o := o || jsonb_build_object('placed', coalesce((ex ->> 'placed')::boolean, false)); end if;
  return o;
end $$;
revoke all on function public.escape_clue_seongsu(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move that is not a number lock. → { status?, right?, wrong?, lock_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_seongsu(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  n int := greatest(1, r.n);
  d int := r.done;
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  v_i int;
  v_side int;
  t jsonb;
  v_on int;
begin
  -- (a guess too soon after a wrong one)
  if what in ('shelf', 'pack', 'box', 'wire') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  case what
  when 'shelf' then
    if d & 1 = 1 then return stage; end if;
    return case when arg -> 'order' = p -> 'shelf' then '{"right": true, "set_done": 1}'::jsonb else wrong end;
  when 'register' then
    if d & 1 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"register": true}');
  when 'pack' then
    if d & 4 = 4 or d & 2 = 0 then return stage; end if;
    return case when arg -> 'shapes' = p -> 'packShapes' then '{"right": true, "set_done": 4}'::jsonb else wrong end;
  when 'photo' then
    if d & 8 = 8 or d & 2 = 0 then return stage; end if;
    return '{"right": true, "set_done": 8}';
  when 'find' then
    if jsonb_typeof(arg -> 'prop') is distinct from 'string'
       or not '["mannequin", "fitting1", "fitting2", "plant", "bags", "lockers", "aprons"]'::jsonb @> jsonb_build_array(arg -> 'prop') then return stage; end if;
    return jsonb_build_object(
      'extra', case when coalesce(ex -> 'found', '[]') @> jsonb_build_array(arg -> 'prop') then ex
                    else jsonb_set(ex, '{found}', coalesce(ex -> 'found', '[]') || jsonb_build_array(arg -> 'prop')) end,
      'got', p -> 'coins' @> jsonb_build_array(arg -> 'prop'),
      'again', coalesce(ex -> 'found', '[]') @> jsonb_build_array(arg -> 'prop'));
  when 'gacha' then
    if d & 16 = 16 or d & 2 = 0 then return stage; end if;
    if not coalesce(ex -> 'found', '[]') @> (p -> 'coins') then
      return jsonb_build_object('status', 'stage', 'coins',
        (select count(*) from jsonb_array_elements(coalesce(ex -> 'found', '[]')) e where p -> 'coins' @> jsonb_build_array(e)));
    end if;
    return '{"right": true, "set_done": 16}';
  when 'truck' then
    if d & 32 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"truck": true}');
  when 'lift' then
    v_i := (arg ->> 'i')::int; v_side := (arg ->> 'side')::int;
    if d & 32 = 0 or v_i is null or v_i not between 0 and 3 or v_side is null or v_side not in (0, 1) or n <= 1 then return stage; end if;
    t := public.escape_together(ex, 'lift' || v_i, v_side, me, n, 2, 3000, 3000);
    return jsonb_build_object('open', t -> 'open', 'extra', jsonb_set(t -> 'extra', '{lifted}',
      case when (t ->> 'open')::boolean and not coalesce(ex -> 'lifted', '[]') @> to_jsonb(array[v_i])
           then coalesce(ex -> 'lifted', '[]') || to_jsonb(v_i) else coalesce(ex -> 'lifted', '[]') end));
  when 'box' then
    v_i := (arg ->> 'i')::int;
    if d & 64 = 64 or d & 32 = 0 or v_i is null or v_i not between 0 and 11 then return stage; end if;
    if v_i < 4 and not coalesce((ex ->> 'truck')::boolean, false) and not coalesce(ex -> 'lifted', '[]') @> to_jsonb(array[v_i]) then
      return '{"status": "stage", "heavy": true}';
    end if;
    if v_i = (p ->> 'box')::int then return '{"right": true, "set_done": 64}'; end if;
    return (wrong || '{"lock_ms": 5000}') || jsonb_build_object('extra', jsonb_set(ex, '{tried}',
      case when coalesce(ex -> 'tried', '[]') @> to_jsonb(array[v_i]) then ex -> 'tried' else coalesce(ex -> 'tried', '[]') || to_jsonb(v_i) end));
  when 'wire' then
    if d & 128 = 128 or d & 64 = 0 then return stage; end if;
    return case when arg -> 'plugs' = p -> 'plugs' then jsonb_build_object('right', true, 'extra', ex || '{"wired": true}') else wrong end;
  when 'lever' then
    v_i := (arg ->> 'i')::int;
    if d & 128 = 128 or d & 64 = 0 or not coalesce((ex ->> 'wired')::boolean, false) or v_i is null or v_i not in (0, 1) then return stage; end if;
    if n <= 1 then return '{"open": true, "set_done": 128}'; end if;
    t := public.escape_together(ex, 'lever', v_i, me, n, 2, 3000, 15000);
    return jsonb_build_object('extra', t -> 'extra', 'open', t -> 'open', 'set_done', case when (t ->> 'open')::boolean then 128 else 0 end);
  when 'place' then
    if d & 64 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"placed": true}');
  when 'feet' then
    if d & 256 = 256 or d & 128 = 0 or not coalesce((ex ->> 'placed')::boolean, false) or n <= 1 then return stage; end if;
    t := public.escape_together(ex, 'feet', me, me, n, n, 5000, 5000);
    select count(*) into v_on from jsonb_each(t #> '{extra,feet}') e where (e.value ->> 'at')::bigint >= v_now - 5000;
    return jsonb_build_object('extra', jsonb_set(t -> 'extra', '{feetFirst}', coalesce(ex -> 'feetFirst', to_jsonb(v_now))),
      'open', t -> 'open', 'on', v_on, 'set_done', case when (t ->> 'open')::boolean then 256 else 0 end);
  when 'shutter' then
    if d & 256 = 256 or d & 128 = 0 or not coalesce((ex ->> 'placed')::boolean, false) then return stage; end if;
    -- A team stands on the footprints; the button alone works for them only after a minute of trying (someone's away).
    if n > 1 and not (ex ? 'feetFirst' and v_now - (ex ->> 'feetFirst')::bigint >= 60000) then return '{"status": "stage", "feet": true}'; end if;
    return '{"open": true, "set_done": 256}';
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_seongsu(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
