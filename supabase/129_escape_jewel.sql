-- Gangnam escape room no. 2 (강남 갤러리 2관 「서울의 달」): the server's half.
-- Run after 128_escape_here.sql. Safe to run again.
--
-- The same answers as src/core/escape-jewel-rules.js (makePuzzle, cluesFor,
-- check, act), made per team here so no browser knows them. A team room:
-- one tiger (inside) and one to three magpies (in the van), each shown only
-- their own half. escape_room_defs gets min_team, and escape_begin refuses a
-- team smaller than that (operators may go in alone, to test: alone a
-- player is both sides).
-- The room starts open to operators only (escape_room_defs.ops_only); to
-- open it to everyone: update escape_room_defs set ops_only = false where room = 'jewel';
--
-- Twelve puzzles (bit k of done; 11 = the tiger in the van, and hanging the scroll starts a five-minute alarm: see 135)
-- Eleven of them (bit k of done): 0 locker shapes (lock), 1 the corridor,
-- 2 the camera loop, 3 the lift, 4 the curator's door (lock), 5 the scale,
-- 6 the top beams, 7 the rope, 8 the glass, 9 the swap and the scroll,
-- 10 the shutter (lock).

alter table public.escape_room_defs add column if not exists min_team int not null default 1 check (min_team between 1 and 4);

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee, min_team)
  values ('jewel', 12, array[0, 1, 2, 2, 12, 16, 16, 96, 128, 256, 512, 1024], array[0, 4], 30, null, 5, 5000, 2)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee, min_team = excluded.min_team;

-- A team smaller than the room's min_team does not start (120's escape_begin, with that one check added).
create or replace function public.escape_begin(p_op uuid, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
  s public.escape_settings;
  v_poor text;
  pay record;
  d public.escape_room_defs;
  v_n int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  select * into r from public.escape_runs where id = p_run for update;
  if not found then return jsonb_build_object('status', 'gone'); end if;
  d := public.escape_def(r.room);
  if d.room is null then return jsonb_build_object('status', 'closed'); end if;
  if r.leader <> uid then return jsonb_build_object('status', 'leader'); end if;
  if r.status = 'playing' then -- (a retry)
    select * into pay from public.escape_pay(uid, p_op, r);
    return jsonb_build_object('status', 'ok', 'run', r.id, 'price', 0, 'coins', pay.coins, 'ver', pay.ver);
  end if;
  if r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if not public.escape_is_open(r.room) then return jsonb_build_object('status', 'closed'); end if;
  -- (129) a team room
  v_n := (select count(*) from public.escape_members where run_id = p_run);
  if v_n < coalesce(d.min_team, 1) and not public.am_operator() then return jsonb_build_object('status', 'team', 'min', d.min_team); end if;
  -- Everyone can pay, or nobody goes down.
  select coalesce(pn.name, '?') into v_poor from public.escape_members m
    left join public.wallets w on w.user_id = m.user_id left join public.player_names pn on pn.user_id = m.user_id
    where m.run_id = p_run and coalesce(w.coins, 0) < d.fee order by m.joined_at limit 1;
  if found then return jsonb_build_object('status', 'poor', 'who', v_poor); end if;
  select * into pay from public.escape_pay(uid, p_op, r);
  if pay.status is not null then return jsonb_build_object('status', pay.status); end if;
  update public.escape_members m set idx = o.i - 1, seen_at = now()
    from (select user_id, row_number() over (order by joined_at, user_id) i from public.escape_members where run_id = p_run) o
    where m.run_id = p_run and m.user_id = o.user_id;
  update public.escape_runs set status = 'playing', started_at = now(),
    ends_at = now() + make_interval(mins => case when v_n = 1 then coalesce(d.mins_solo, d.mins) else d.mins end),
    n = v_n, puz = public.escape_make_room(r.room), done = 0, step = 0, found = '{}', extra = '{}'::jsonb,
    hint_lv = array_fill(0::smallint, array[greatest(10, d.puzzles)])
    where id = p_run;
  return jsonb_build_object('status', 'ok', 'run', p_run, 'price', d.fee, 'coins', pay.coins, 'ver', pay.ver);
end $$;
revoke all on function public.escape_begin(uuid, uuid) from public, anon;
grant execute on function public.escape_begin(uuid, uuid) to authenticated;

-- `cnt` different whole numbers from lo..hi, in random order.
create or replace function public.escape_jw_pick(lo int, hi int, cnt int) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(v), '[]'::jsonb) from (select v from generate_series(lo, hi) v order by random() limit cnt) q;
$$;
revoke all on function public.escape_jw_pick(int, int, int) from public, anon, authenticated;

-- A team's answers (rules.makePuzzle).
create or replace function public.escape_make_jewel() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  -- the low beams the rope must pass (rules WINCH: every one has a way through)
  winch text[] := array['c11 c21 c31', 'c11 c21 c32', 'c11 c22 c31', 'c11 c22 c32', 'c11 c22 c33', 'c12 c21 c31', 'c12 c21 c32', 'c12 c22 c31', 'c12 c22 c32', 'c12 c22 c33', 'c12 c23 c32', 'c12 c23 c33', 'c13 c22 c31', 'c13 c22 c32', 'c13 c22 c33', 'c13 c23 c32', 'c13 c23 c33', 'r01 c01 c21', 'r02 c11 c23', 'r03 c22 r32', 'r01 c23 c41', 'c02 c13 c23', 'c01 c21 c32', 'c02 c22 c41', 'r13 r22 c23', 'r11 c23 r42', 'c13 r21 c21', 'c13 c21 r42', 'r21 c22 c31', 'r22 c22 c43', 'c21 r32 r42', 'c22 c33 r41'];
  book jsonb; roster jsonb; wires jsonb; mask jsonb; arrows jsonb; cells jsonb; cat jsonb; low jsonb; v_free jsonb; sw jsonb; beams jsonb; high jsonb; wave jsonb; marks jsonb; gcode jsonb;
  cam int := 1 + floor(random() * 4)::int;
  v_no int := 1 + floor(random() * 8)::int;
  code text; phone text := (201 + floor(random() * 298)::int)::text;
  mirror boolean := random() < 0.5;
  a0 text; a4 text; shut text;
begin
  select jsonb_agg(v order by random()) into book from unnest(array[0, 0, 1, 1, 2, 2, 3, 3]) v;
  roster := public.escape_jw_pick(0, 7, 4);
  wires := public.escape_jw_pick(0, 4, 3);
  select string_agg(floor(random() * 10)::int::text, '') into code from generate_series(1, 8);
  select jsonb_agg(v order by v::text::int) into mask from jsonb_array_elements(public.escape_jw_pick(0, 7, 2)) v;
  loop
    select jsonb_agg((array['u', 'r', 'd', 'l'])[1 + floor(random() * 4)::int]) into arrows from generate_series(1, 16);
    cells := public.escape_jw_pick(0, 15, 4);
    exit when (select count(distinct arrows ->> c::int) from jsonb_array_elements_text(cells) c) >= 2;
  end loop;
  cat := public.escape_jw_pick(11, 38, 8);
  select jsonb_agg(jsonb_build_object('line', case when mirror and left(s, 1) = 'c' then 'c' || (4 - substr(s, 2, 1)::int) else left(s, 2) end, 'h', substr(s, 3, 1)::int))
    into low from unnest(string_to_array(winch[1 + floor(random() * array_length(winch, 1))::int], ' ')) s;
  select jsonb_agg(jsonb_build_object('line', l, 'h', 4)) into v_free
    from (select l from unnest(array['r0', 'r1', 'r2', 'r3', 'r4', 'c0', 'c1', 'c2', 'c3', 'c4']) l
          where not exists (select 1 from jsonb_array_elements(low) b where b ->> 'line' = l) order by random() limit 3) q;
  sw := public.escape_jw_pick(0, 5, 6);
  select jsonb_agg(b || jsonb_build_object('sw', sw -> (k - 1)::int)) into beams
    from (select b, row_number() over (order by random()) k from jsonb_array_elements(low || v_free) b) q;
  select jsonb_agg((b ->> 'sw')::int order by (b ->> 'sw')::int) into high from jsonb_array_elements(beams) b where (b ->> 'h')::int = 4;
  select jsonb_agg(jsonb_build_array(1 + floor(random() * 5)::int, 1 + floor(random() * 5)::int)) into wave from generate_series(1, 8);
  -- (136) the shutter: four marks on its panel, and the magpies' table of mark → digit
  marks := public.escape_jw_pick(0, 7, 4);
  gcode := public.escape_jw_pick(0, 9, 8);
  select string_agg(gcode ->> g::int, '' order by k) into shut from jsonb_array_elements_text(marks) with ordinality q (g, k);
  select string_agg(book ->> g::int, '' order by k) into a0 from jsonb_array_elements_text(roster) with ordinality q (g, k);
  select string_agg(arrows ->> c::int, '' order by k) into a4 from jsonb_array_elements_text(cells) with ordinality q (c, k);
  return jsonb_build_object('book', book, 'roster', roster, 'wires', wires, 'cam', cam, 'code', code, 'mask', mask, 'arrows', arrows, 'cells', cells,
    'cat', cat, 'no', v_no, 'beams', beams, 'high', high, 'wave', wave, 'phone', phone, 'marks', marks, 'gcode', gcode, 'shut', shut,
    'ans', jsonb_build_array(a0, null, null, null, a4, null, null, null, null, null, null),
    'reveal', jsonb_build_array(a0, 'go', (select string_agg(v, ' ' order by k) from jsonb_array_elements_text(wires) with ordinality q (v, k)), 'lift', a4,
      cat ->> (v_no - 1), (select string_agg(v, ' ' order by k) from jsonb_array_elements_text(high) with ordinality q (v, k)), 'winch', 'calm', 'lure', shut));
end $$;
revoke all on function public.escape_make_jewel() from public, anon, authenticated;

-- Which side member `me` is on (rules.roleOf): alone both, else the tiger, a magpie, or nobody yet.
create or replace function public.escape_jw_role(x jsonb, me int, n int, away int[]) returns text
language sql immutable as $$
  select case when n <= 1 then 'both' when (x ->> 'tiger')::int = me then 'tiger'
              when x ->> 'tiger' is null or (x ->> 'tiger')::int = any (away) then 'none' else 'magpie' end;
$$;
-- Does the scope cancel the sensor's wave now (rules.calmNow)? Is the guard away (rules.luredNow)?
create or replace function public.escape_jw_calm(p jsonb, x jsonb, n int, v_now bigint) returns boolean
language sql immutable as $$
  select n <= 1 or coalesce(x -> 'wave' = p -> 'wave' -> ((greatest(0, v_now - coalesce((x ->> 't7')::bigint, 0)) / 20000) % jsonb_array_length(p -> 'wave'))::int, false);
$$;
create or replace function public.escape_jw_lured(x jsonb, n int, v_now bigint) returns boolean
language sql immutable as $$
  select case when n <= 1 then (v_now / 10000) % 2 = 0 else coalesce((x ->> 'lure')::bigint, 0) > v_now end;
$$;
revoke all on function public.escape_jw_role(jsonb, int, int, int[]) from public, anon, authenticated;
revoke all on function public.escape_jw_calm(jsonb, jsonb, int, bigint) from public, anon, authenticated;
revoke all on function public.escape_jw_lured(jsonb, int, bigint) from public, anon, authenticated;

-- What member `me` sees (rules.cluesFor): each side its own half.
create or replace function public.escape_clue_jewel(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  need int[] := array[0, 1, 2, 2, 12, 16, 16, 96, 128, 256, 512, 1024];
  n int := greatest(1, cardinality(public.escape_here(r, auth.uid()))); -- (those still here: one left alone plays both sides)
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_role text;
  t boolean; m boolean;
  smoke boolean := coalesce((x ->> 'smoke')::boolean, false);
  beams jsonb;
  o jsonb;
begin
  v_role := public.escape_jw_role(x, me, n, away);
  t := v_role in ('tiger', 'both'); m := v_role in ('magpie', 'both');
  select jsonb_agg(b order by k) into beams from jsonb_array_elements(p -> 'beams') with ordinality q (b, k) where d & 64 = 0 or (b ->> 'h')::int <> 4;
  o := jsonb_build_object('n', n, 'role', v_role, 'tiger', x -> 'tiger', 'gone', n > 1 and x ->> 'tiger' is not null and (x ->> 'tiger')::int = any (away),
    'sig', x -> 'sig', 'items', coalesce(x -> 'items', '[]'::jsonb), 'wired', coalesce((x ->> 'wired')::boolean, false),
    'lift', coalesce((x ->> 'lift')::int, 0), 'board', coalesce((x ->> 'board')::boolean, false), 'smoke', smoke,
    'w', case when jsonb_typeof(x -> 'w') = 'object' then x -> 'w' else null end,
    'dark', coalesce((x ->> 'dark')::bigint, 0), 'darks', 3 - coalesce((x ->> 'darks')::int, 0),
    'swapped', coalesce((x ->> 'swapped')::boolean, false), 'grab', coalesce((x ->> 'grab')::bigint, 0), 'alarm', coalesce((x ->> 'alarm')::bigint, 0), 'unlocked', coalesce((x ->> 'unlocked')::boolean, false),
    'calm', case when d & 128 <> 0 and d & 256 = 0 then public.escape_jw_calm(p, x, n, v_now) else null end,
    'lured', case when d & 256 <> 0 and d & 512 = 0 then public.escape_jw_lured(x, n, v_now) else null end);
  if t then
    if d & 1 = 0 then o := o || jsonb_build_object('roster', p -> 'roster'); end if;
    if d & 4 = 0 and d & 2 <> 0 then o := o || jsonb_build_object('sticker', (select jsonb_agg(substr(p ->> 'code', i::int + 1, 1) order by k) from jsonb_array_elements_text(p -> 'mask') with ordinality q (i, k))); end if;
    if d & 16 = 0 and d & 12 = 12 then o := o || jsonb_build_object('cells', p -> 'cells'); end if;
    if d & 32 = 0 and d & 16 <> 0 then o := o || jsonb_build_object('no', p -> 'no'); end if;
    if smoke and d & 128 = 0 then o := o || jsonb_build_object('beams', (select coalesce(jsonb_agg(b || jsonb_build_object('on', true)), '[]'::jsonb) from jsonb_array_elements(beams) b)); end if;
    if d & 1024 = 0 and d & 512 <> 0 and not coalesce((x ->> 'unlocked')::boolean, false) then o := o || jsonb_build_object('marks', p -> 'marks'); end if;
  end if;
  if m then
    if d & 1 = 0 then o := o || jsonb_build_object('book', p -> 'book'); end if;
    if d & 4 = 0 and d & 2 <> 0 then
      o := o || jsonb_build_object('wires', p -> 'wires', 'cam', p -> 'cam',
        'masked', (select string_agg(case when exists (select 1 from jsonb_array_elements_text(p -> 'mask') e where e::int = i - 1) then 'X' else substr(p ->> 'code', i, 1) end, '' order by i) from generate_series(1, 8) i));
    end if;
    if d & 16 = 0 and d & 12 = 12 then o := o || jsonb_build_object('arrows', p -> 'arrows'); end if;
    if d & 32 = 0 and d & 16 <> 0 then o := o || jsonb_build_object('cat', p -> 'cat'); end if;
    if smoke and d & 128 = 0 then o := o || jsonb_build_object('map', (select coalesce(jsonb_agg(jsonb_build_object('line', b -> 'line', 'sw', b -> 'sw') || case when coalesce(x -> 'lit', '[]'::jsonb) ? (b ->> 'line') then jsonb_build_object('h', b -> 'h') else '{}'::jsonb end), '[]'::jsonb) from jsonb_array_elements(beams) b)); end if;
    if d & 128 <> 0 and d & 256 = 0 then o := o || jsonb_build_object('wave', jsonb_build_object('list', p -> 'wave', 't7', coalesce((x ->> 't7')::bigint, 0), 'set', coalesce(x -> 'wave', '[0, 0]'::jsonb))); end if;
    if d & 512 = 0 and d & 256 <> 0 then o := o || jsonb_build_object('phone', p -> 'phone', 'lure', coalesce((x ->> 'lure')::bigint, 0), 'lureAt', coalesce((x ->> 'lureAt')::bigint, 0)); end if;
    if d & 1024 = 0 and d & 512 <> 0 then o := o || jsonb_build_object('gcode', p -> 'gcode'); end if;
  end if;
  return o;
end $$;
revoke all on function public.escape_clue_jewel(public.escape_runs, int, int[]) from public, anon, authenticated;

-- The two locks (0 shapes, 4 arrows; the shutter, 10, is a terminal line and a crank since 136). The locker gives the staff card.
create or replace function public.escape_check_jewel(r public.escape_runs, k int, a text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when k in (0, 4) and btrim(a) = (r.puz -> 'ans' ->> k)
    then case when k = 0 then jsonb_build_object('right', true, 'extra', coalesce(r.extra, '{}'::jsonb) || jsonb_build_object('items', coalesce(r.extra -> 'items', '[]'::jsonb) || '["card"]'::jsonb))
              else jsonb_build_object('right', true) end
    else jsonb_build_object('right', false) end;
$$;
revoke all on function public.escape_check_jewel(public.escape_runs, int, text) from public, anon, authenticated;

-- A line typed at the magpies' terminal (rules terminal()).
create or replace function public.escape_jw_term(p jsonb, x jsonb, d int, n int, v_now bigint, cmd text) returns jsonb
language plpgsql immutable set search_path = public as $$
declare
  w text[] := regexp_split_to_array(lower(btrim(coalesce(cmd, ''))), '\s+');
  bad int := coalesce((x ->> 'bad')::int, 0) + 1;
  denied jsonb;
  good jsonb := x || jsonb_build_object('bad', 0);
begin
  denied := jsonb_build_object('extra', x || jsonb_build_object('bad', bad, 'lockT', v_now + 10000), 'wrong', true,
    'penalty_ms', case when bad % 3 = 0 then 30000 else 0 end, 'out', case when bad % 3 = 0 then 'trace' else 'denied' end);
  if coalesce((x ->> 'lockT')::bigint, 0) > v_now then return jsonb_build_object('out', 'locked'); end if;
  if w[1] = 'hack' and coalesce(w[2], '') ~ '^cam[1-4]$' then
    if not (d & 4 = 0 and d & 2 <> 0) then return jsonb_build_object('out', case when d & 4 <> 0 then 'done' else 'offline' end); end if;
    if not coalesce((x ->> 'wired')::boolean, false) and n > 1 then return jsonb_build_object('out', 'link'); end if;
    if substr(w[2], 4, 1)::int = (p ->> 'cam')::int and w[3] = p ->> 'code' then return jsonb_build_object('extra', good, 'set_done', 4, 'out', 'granted'); end if;
    return denied;
  end if;
  if w[1] = 'lift' and w[2] in ('call', 'go') then
    if not (d & 8 = 0 and d & 2 <> 0) then return jsonb_build_object('out', case when d & 8 <> 0 then 'done' else 'offline' end); end if;
    if w[2] = 'call' then
      if w[3] = '1' then return jsonb_build_object('extra', good || jsonb_build_object('lift', 1), 'out', 'lift1'); end if;
      return denied;
    end if;
    if w[3] is distinct from '2' then return denied; end if;
    if coalesce((x ->> 'board')::boolean, false) then return jsonb_build_object('extra', good, 'set_done', 8, 'out', 'lift2'); end if;
    return jsonb_build_object('out', 'empty');
  end if;
  if w[1] = 'light' and w[2] = 'off' then
    if not (d & 2 = 0 and d & 1 <> 0) then return jsonb_build_object('out', 'offline'); end if;
    if coalesce((x ->> 'darks')::int, 0) >= 3 then return jsonb_build_object('out', 'none'); end if;
    return jsonb_build_object('extra', good || jsonb_build_object('dark', v_now + 8000, 'darks', coalesce((x ->> 'darks')::int, 0) + 1), 'out', 'dark');
  end if;
  if w[1] = 'call' then
    if not (d & 512 = 0 and d & 256 <> 0) then return jsonb_build_object('out', 'offline'); end if;
    if w[2] is distinct from p ->> 'phone' then return denied; end if;
    if coalesce((x ->> 'lureAt')::bigint, 0) + 35000 > v_now then return jsonb_build_object('out', 'busy'); end if;
    return jsonb_build_object('extra', good || jsonb_build_object('lure', v_now + 20000, 'lureAt', v_now), 'out', 'ring');
  end if;
  if w[1] = 'shutter' and w[2] = 'open' then -- (136)
    if not (d & 1024 = 0 and d & 512 <> 0) then return jsonb_build_object('out', case when d & 1024 <> 0 then 'done' else 'offline' end); end if;
    if coalesce((x ->> 'unlocked')::boolean, false) then return jsonb_build_object('out', 'done'); end if;
    if w[3] is distinct from p ->> 'shut' then return denied; end if;
    return jsonb_build_object('extra', good || jsonb_build_object('unlocked', true), 'out', 'shutter');
  end if;
  return jsonb_build_object('out', 'unknown');
end $$;
revoke all on function public.escape_jw_term(jsonb, jsonb, int, int, bigint, text) from public, anon, authenticated;

-- Every other move (rules.act). Writes nothing: escape_act keeps what this
-- says. r.n is those still here (128).
create or replace function public.escape_act_jewel(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  n int := greatest(1, r.n);
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  away int[] := public.escape_away(r);
  v_role text;
  t boolean; m boolean;
  items jsonb := coalesce(x -> 'items', '[]'::jsonb);
  stage constant jsonb := jsonb_build_object('status', 'stage');
  alarm constant jsonb := jsonb_build_object('wrong', true, 'penalty_ms', 30000, 'right', false);
  wrong constant jsonb := jsonb_build_object('wrong', true, 'lock_ms', 3000, 'right', false);
  v_start constant jsonb := jsonb_build_object('x', 2, 'z', 4, 'h', 4);
  hasw boolean;
  v text; it text; s int; ok boolean;
  wx int; wz int; wh int; goal boolean;
  a int; b int;
begin
  v_role := public.escape_jw_role(x, me, n, away);
  t := v_role in ('tiger', 'both'); m := v_role in ('magpie', 'both');
  hasw := coalesce(jsonb_typeof(x -> 'w') = 'object', false);
  case what
  when 'role' then
    if n <= 1 or (x ->> 'tiger' is not null and not ((x ->> 'tiger')::int = any (away))) then return stage; end if;
    return jsonb_build_object('extra', x || jsonb_build_object('tiger', me), 'right', true);
  when 'sig' then
    v := left(coalesce(arg ->> 'v', ''), 12);
    if v !~ '^[A-Za-z0-9_.:-]{1,12}$' then return jsonb_build_object('status', 'bad'); end if;
    return jsonb_build_object('extra', x || jsonb_build_object('sig', jsonb_build_object('v', v, 'by', me, 'at', v_now, 'n', coalesce((x -> 'sig' ->> 'n')::int, 0) + 1)));
  when 'term' then
    if not m then return jsonb_build_object('status', 'role'); end if;
    return public.escape_jw_term(p, x, d, n, v_now, left(arg ->> 'cmd', 60));
  when 'caught' then
    if not t or not (d & 2 = 0 and d & 1 <> 0) then return stage; end if;
    if coalesce((x ->> 'dark')::bigint, 0) > v_now then return jsonb_build_object('right', true); end if;
    return alarm;
  when 'sneak' then
    if t and d & 2 = 0 and d & 1 <> 0 then return jsonb_build_object('set_done', 2, 'right', true); end if;
    return stage;
  when 'wire' then
    if not t or not (d & 4 = 0 and d & 2 <> 0) or coalesce((x ->> 'wired')::boolean, false) then return stage; end if;
    if jsonb_typeof(arg -> 'order') = 'array' and arg -> 'order' = p -> 'wires' then
      return jsonb_build_object('extra', x || jsonb_build_object('wired', true), 'set_done', case when n <= 1 then 4 else 0 end, 'right', true);
    end if;
    return wrong;
  when 'find' then
    it := arg ->> 'what';
    if not t or it is null or it not in ('spray', 'rope') or d & (case it when 'spray' then 1 else 8 end) = 0 or items ? it then return stage; end if;
    return jsonb_build_object('extra', x || jsonb_build_object('items', items || to_jsonb(it)), 'right', true, 'found', it);
  when 'card' then
    if not t or not (d & 8 = 0 and d & 2 <> 0) or not items ? 'card' then return stage; end if;
    if n <= 1 then return jsonb_build_object('set_done', 8, 'right', true); end if;
    if coalesce((x ->> 'lift')::int, 0) <> 1 then return jsonb_build_object('right', false, 'why', 'red'); end if;
    return jsonb_build_object('extra', x || jsonb_build_object('board', true), 'right', true);
  when 'weigh' then
    if not t or not (d & 32 = 0 and d & 16 <> 0) then return stage; end if;
    if jsonb_typeof(arg -> 'set') <> 'array' or jsonb_array_length(arg -> 'set') > 12 then return jsonb_build_object('status', 'bad'); end if;
    select coalesce(sum(q.e), 0) into s from (select distinct e::int e from jsonb_array_elements_text(arg -> 'set') e where e ~ '^\d{1,2}$') q where q.e in (1, 2, 3, 5, 10, 20);
    if s = (p -> 'cat' ->> ((p ->> 'no')::int - 1))::int then
      return jsonb_build_object('extra', x || jsonb_build_object('items', items || '["pouch"]'::jsonb), 'set_done', 32, 'right', true);
    end if;
    return wrong || jsonb_build_object('sum', s);
  when 'smoke' then
    if not t or d & 16 = 0 or d & 128 <> 0 or not items ? 'spray' then return stage; end if;
    return jsonb_build_object('extra', x || jsonb_build_object('smoke', true), 'right', true);
  when 'laser' then
    if not t or not (d & 64 = 0 and d & 16 <> 0) or not coalesce((x ->> 'smoke')::boolean, false) then return stage; end if;
    if jsonb_typeof(arg -> 'set') <> 'array' or jsonb_array_length(arg -> 'set') > 12 then return jsonb_build_object('status', 'bad'); end if;
    select coalesce(jsonb_agg(q.e order by q.e), '[]'::jsonb) = p -> 'high' into ok from (select distinct e::int e from jsonb_array_elements_text(arg -> 'set') e where e ~ '^\d$') q;
    if ok then return jsonb_build_object('set_done', 64, 'right', true); end if;
    return alarm;
  when 'hook' then
    if not t or not (d & 128 = 0 and d & 96 = 96) or not items ? 'rope' or hasw then return stage; end if;
    return jsonb_build_object('extra', x || jsonb_build_object('w', v_start), 'right', true);
  when 'shine' then -- (the hanging tiger's torch: the beams through this cell and the four next to it show on the magpies' plan)
    if not t or not (d & 128 = 0 and d & 96 = 96) or not hasw then return stage; end if;
    wx := (x -> 'w' ->> 'x')::int; wz := (x -> 'w' ->> 'z')::int;
    x := x || jsonb_build_object('lit', (select coalesce(jsonb_agg(q.ln order by q.ln), '[]'::jsonb) from (
      select jsonb_array_elements_text(coalesce(x -> 'lit', '[]'::jsonb)) as ln
      union
      select e ->> 'line' from jsonb_array_elements(p -> 'beams') e where (e ->> 'h')::int <> 4
        and abs(substr(e ->> 'line', 2, 1)::int - case when left(e ->> 'line', 1) = 'r' then wz else wx end) <= 1) q));
    return jsonb_build_object('extra', x, 'right', true, 'lit', jsonb_array_length(x -> 'lit'));
  when 'winch' then
    if not m or not (d & 128 = 0 and d & 96 = 96) or not hasw then return stage; end if;
    wx := (x -> 'w' ->> 'x')::int; wz := (x -> 'w' ->> 'z')::int; wh := (x -> 'w' ->> 'h')::int;
    case arg ->> 'd' when 'l' then wx := wx - 1; when 'r' then wx := wx + 1; when 'u' then wz := wz - 1; when 'd' then wz := wz + 1;
      when 'down' then wh := wh - 1; when 'up' then wh := wh + 1; else return jsonb_build_object('status', 'bad'); end case;
    if wx < 0 or wx > 4 or wz < 0 or wz > 4 or wh < 0 or wh > 4 then return jsonb_build_object('right', false, 'why', 'edge', 'w', x -> 'w'); end if;
    if exists (select 1 from jsonb_array_elements(p -> 'beams') e where (e ->> 'h')::int <> 4 and (e ->> 'h')::int = wh
               and substr(e ->> 'line', 2, 1)::int = case when left(e ->> 'line', 1) = 'r' then wz else wx end) then
      return alarm || jsonb_build_object('extra', x || jsonb_build_object('w', v_start), 'why', 'beam', 'w', v_start);
    end if;
    goal := wx = 2 and wz = 2 and wh = 0;
    return jsonb_build_object('extra', x || jsonb_build_object('w', jsonb_build_object('x', wx, 'z', wz, 'h', wh)) || case when goal then jsonb_build_object('t7', v_now) else '{}'::jsonb end,
      'set_done', case when goal then 128 else 0 end, 'right', true, 'w', jsonb_build_object('x', wx, 'z', wz, 'h', wh));
  when 'wave' then
    if not m or d & 128 = 0 or d & 256 <> 0 then return stage; end if;
    if coalesce(arg ->> 'a', '') !~ '^[1-5]$' or coalesce(arg ->> 'b', '') !~ '^[1-5]$' then return jsonb_build_object('status', 'bad'); end if;
    a := (arg ->> 'a')::int; b := (arg ->> 'b')::int;
    x := x || jsonb_build_object('wave', jsonb_build_array(a, b));
    return jsonb_build_object('extra', x, 'calm', public.escape_jw_calm(p, x, n, v_now));
  when 'cut' then
    if not t or not (d & 256 = 0 and d & 128 <> 0) then return stage; end if;
    if not public.escape_jw_calm(p, x, n, v_now) then return alarm || jsonb_build_object('why', 'shake'); end if;
    if coalesce(arg ->> 'score', '') ~ '^\d{1,3}$' and (arg ->> 'score')::int >= 70 then return jsonb_build_object('set_done', 256, 'right', true); end if;
    return jsonb_build_object('right', false, 'why', 'rough');
  when 'grab' then
    if not t or not (d & 512 = 0 and d & 256 <> 0) or coalesce((x ->> 'swapped')::boolean, false) or not items ? 'pouch' then return stage; end if;
    return jsonb_build_object('extra', x || jsonb_build_object('grab', v_now), 'right', true);
  when 'pouch' then
    if not t or not (d & 512 = 0 and d & 256 <> 0) or coalesce((x ->> 'swapped')::boolean, false) or coalesce((x ->> 'grab')::bigint, 0) = 0 then return stage; end if;
    if v_now - (x ->> 'grab')::bigint > 3500 then return alarm || jsonb_build_object('extra', x || jsonb_build_object('grab', 0), 'why', 'late'); end if;
    if not public.escape_jw_lured(x, n, v_now) then return alarm || jsonb_build_object('extra', x || jsonb_build_object('grab', 0), 'why', 'seen'); end if;
    return jsonb_build_object('extra', x || jsonb_build_object('grab', 0, 'swapped', true, 'items', (items - 'pouch') || '["gem"]'::jsonb), 'right', true);
  when 'scroll' then
    if not t or not (d & 512 = 0 and d & 256 <> 0) or not coalesce((x ->> 'swapped')::boolean, false) then return stage; end if;
    -- (135) the alarm: from now the clock reads five minutes, whatever was left
    update public.escape_runs set ends_at = now() + interval '5 minutes' where id = r.id and status = 'playing';
    return jsonb_build_object('extra', x || jsonb_build_object('w', null, 'alarm', v_now), 'set_done', 512, 'right', true, 'ends_ms', 300000);
  when 'crank' then -- (136) the shutter, wound up by hand once its lock is released
    if not t or not (d & 1024 = 0 and d & 512 <> 0) or not coalesce((x ->> 'unlocked')::boolean, false) then return stage; end if;
    return jsonb_build_object('set_done', 1024, 'right', true);
  when 'board' then -- (135) the tiger, into the van in the back lane: out
    if not t or not (d & 2048 = 0 and d & 1024 <> 0) then return stage; end if;
    return jsonb_build_object('set_done', 2048, 'right', true);
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_jewel(public.escape_runs, int, text, jsonb) from public, anon, authenticated;
