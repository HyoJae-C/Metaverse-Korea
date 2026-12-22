-- Gangnam escape room (강남 방탈출 「경매 전날 밤」): the server's half.
-- Run after 120_escape_rooms.sql. Safe to run again.
--
-- The same answers as src/core/escape-gangnam-rules.js (makePuzzle,
-- cluesFor, check, act), made per team here so no browser knows them.
-- The room starts open to operators only (escape_room_defs.ops_only); to
-- open it to everyone: update escape_room_defs set ops_only = false where room = 'gangnam';
--
-- Eleven puzzles (bit k of done): 0 desk lock, 1 vault dials (together),
-- 2 strips, 3 mirrors, 4 restoration lock, 5 paddle lock, 6 the real
-- painting (handles together, then a pick: a wrong one costs time),
-- 7 UV lamp, 8 lot cards, 9 safe lock, 10 crate onto the stage + gavel.

insert into public.escape_room_defs (room, puzzles, need, locks, mins, mins_solo, hints, fee)
  values ('gangnam', 11, array[0, 0, 1, 2, 1, 2, 28, 64, 32, 160, 832], array[0, 4, 5, 9], 30, 35, 5, 5000)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks,
    mins = excluded.mins, mins_solo = excluded.mins_solo, hints = excluded.hints, fee = excluded.fee;

-- An array in random order.
create or replace function public.escape_gn_shuffle(a jsonb) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e;
$$;
revoke all on function public.escape_gn_shuffle(jsonb) from public, anon, authenticated;

-- The mirrors: light from the west wall into row `lamp`, heading east.
-- '/' turns (dx,dy) into (-dy,-dx), '\' into (dy,dx). → {x, y, red, hit}
create or replace function public.escape_gn_trace(b jsonb, turns jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare
  x int := -1;
  y int := (b ->> 'lamp')::int;
  dx int := 1;
  dy int := 0;
  t int;
  red boolean := false;
  m text;
begin
  for step in 1..64 loop
    x := x + dx; y := y + dy;
    if x < 0 or y < 0 or x >= 5 or y >= 5 then
      return jsonb_build_object('x', x, 'y', y, 'red', red, 'hit', red and x = (b -> 'sensor' ->> 0)::int and y = (b -> 'sensor' ->> 1)::int);
    end if;
    if exists (select 1 from jsonb_array_elements(b -> 'blocks') e where (e ->> 0)::int = x and (e ->> 1)::int = y) then
      return jsonb_build_object('x', x, 'y', y, 'red', red, 'hit', false);
    end if;
    if x = (b -> 'filter' ->> 0)::int and y = (b -> 'filter' ->> 1)::int then red := true; end if;
    m := null;
    select case when coalesce((e ->> 'fixed')::boolean, false) then e ->> 'm' else coalesce(turns ->> (o - 1)::int, e ->> 'm') end into m
      from jsonb_array_elements(b -> 'mirrors') with ordinality q (e, o) where (e ->> 'x')::int = x and (e ->> 'y')::int = y;
    if m = '/' then t := dx; dx := -dy; dy := -t;
    elsif m = '\' then t := dx; dx := dy; dy := t; end if;
  end loop;
  return jsonb_build_object('x', x, 'y', y, 'red', red, 'hit', false);
end $$;
revoke all on function public.escape_gn_trace(jsonb, jsonb) from public, anon, authenticated;

-- A board: a random walk with 3-4 turns (the mirrors that matter), one
-- decoy mirror, one fixed mirror, three blocks, the red glass on the path;
-- a start that misses. Cells are coded y * 5 + x.
create or replace function public.escape_gn_board() returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  lamp int; x int; y int; dx int; dy int; t int; nx int; ny int;
  ok boolean; m text;
  path int[]; tc int[]; ts int[]; tm text[];
  straight int[]; free int[]; filt int; mirrors jsonb; b jsonb; sol jsonb; st jsonb; i int; k int;
begin
  for tries in 1..500 loop
    lamp := floor(random() * 5)::int; x := 0; y := lamp; dx := 1; dy := 0;
    path := array[y * 5 + x]; tc := '{}'; ts := '{}'; tm := '{}'; ok := false;
    for step in 0..29 loop
      if step > 0 and (cardinality(ts) = 0 or ts[cardinality(ts)] <> step - 1) and random() < 0.45 then
        m := case when random() < 0.5 then '/' else '\' end;
        if m = '/' then t := dx; dx := -dy; dy := -t; else t := dx; dx := dy; dy := t; end if;
        tc := tc || (y * 5 + x); ts := ts || step; tm := tm || m;
      end if;
      nx := x + dx; ny := y + dy;
      if nx < 0 or ny < 0 or nx >= 5 or ny >= 5 then ok := nx >= 0 or ny <> lamp; exit; end if;
      if (ny * 5 + nx) = any (path) then exit; end if;
      x := nx; y := ny; path := path || (y * 5 + x);
    end loop;
    continue when not ok or cardinality(tc) < 3 or cardinality(tc) > 4 or cardinality(path) < 7;
    select array_agg(c) into straight from unnest(path) c where not (c = any (tc));
    continue when straight is null;
    filt := straight[1 + floor(random() * cardinality(straight))::int];
    select array_agg(c order by random()) into free from generate_series(0, 24) c where not (c = any (path));
    continue when free is null or cardinality(free) < 5;
    select jsonb_agg(e order by random()) into mirrors from (
      select jsonb_build_object('x', tc[j] % 5, 'y', tc[j] / 5, 'm', tm[j]) e from generate_series(1, cardinality(tc)) j
      union all select jsonb_build_object('x', free[1] % 5, 'y', free[1] / 5, 'm', case when random() < 0.5 then '/' else '\' end)) q;
    mirrors := mirrors || jsonb_build_array(jsonb_build_object('x', free[2] % 5, 'y', free[2] / 5, 'm', case when random() < 0.5 then '/' else '\' end, 'fixed', true));
    b := jsonb_build_object('lamp', lamp, 'sensor', jsonb_build_array(x + dx, y + dy), 'filter', jsonb_build_array(filt % 5, filt / 5),
      'blocks', jsonb_build_array(jsonb_build_array(free[3] % 5, free[3] / 5), jsonb_build_array(free[4] % 5, free[4] / 5), jsonb_build_array(free[5] % 5, free[5] / 5)),
      'mirrors', mirrors);
    select jsonb_agg(e -> 'm' order by o) into sol from jsonb_array_elements(mirrors) with ordinality q (e, o);
    select jsonb_agg(case when coalesce((e ->> 'fixed')::boolean, false) then e -> 'm' else to_jsonb(case when random() < 0.5 then '/' else '\' end) end order by o)
      into st from jsonb_array_elements(mirrors) with ordinality q (e, o);
    continue when not (public.escape_gn_trace(b, sol) ->> 'hit')::boolean;
    if (public.escape_gn_trace(b, st) ->> 'hit')::boolean then
      k := 0; -- the first mirror that turns, turned the other way
      for i in 0..jsonb_array_length(mirrors) - 1 loop
        if not coalesce((mirrors -> i ->> 'fixed')::boolean, false) then k := i; exit; end if;
      end loop;
      st := jsonb_set(st, array[k::text], to_jsonb(case when st ->> k = '/' then '\' else '/' end));
    end if;
    continue when (public.escape_gn_trace(b, st) ->> 'hit')::boolean;
    return b || jsonb_build_object('start', st, 'solution', sol);
  end loop;
  raise exception 'no board';
end $$;
revoke all on function public.escape_gn_board() from public, anon, authenticated;

-- A team's answers (rules.makePuzzle).
create or replace function public.escape_make_gangnam() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  colors jsonb := '["red", "blue", "green", "yellow"]';
  lanyards text[] := array['red', 'blue', 'green', 'yellow', 'purple', 'white'];
  canvas jsonb := '[["72.7", "60.6"], ["65.1", "53.0"], ["60.6", "50.0"], ["53.0", "45.5"], ["80.3", "65.1"]]';
  details jsonb := '[["birds", 3, 4], ["moon", "full", "half"], ["windows", 2, 3], ["tree", "left", "right"]]';
  wons int[] := array[3, 5, 8, 12, 15, 23, 27, 31, 46, 52, 64, 75, 89, 105, 112, 130, 147, 160, 205, 230, 260, 310, 320, 410, 450, 505, 560, 620, 700, 810];
  frames jsonb; notes jsonb; sizes jsonb; lots int[]; temp int; hum int; temp2 int; crates jsonb;
  seams jsonb; ids jsonb; strips jsonb; board jsonb; squares int[]; blanks int[];
  cc text; cat float8; a float8; bb float8; col boolean; tim boolean; paddles int[]; badges jsonb := '[]';
  detail jsonb; patterns jsonb; shapes jsonb; paintings jsonb := '[]'; pat jsonb; hands int[]; picks int[]; cids jsonb; cards jsonb := '[]';
  w int; a0 text;
begin
  -- 0: four small paintings, counts 2-9; the sticky notes' colour order
  select jsonb_agg(jsonb_build_object('color', e, 'count', 2 + floor(random() * 8)::int) order by random()) into frames from jsonb_array_elements(colors) e;
  notes := public.escape_gn_shuffle(colors);
  select string_agg(f ->> 'count', '' order by o) into a0 from jsonb_array_elements(notes) with ordinality q (c, o), jsonb_array_elements(frames) f where f -> 'color' = c;
  -- 1: two crates; the ★ lot is the real one's
  sizes := public.escape_gn_shuffle(canvas);
  select array_agg(v) into lots from (select v from generate_series(1, 40) v order by random() limit 2) q;
  temp := 18 + floor(random() * 7)::int;
  hum := (array[40, 45, 50, 55, 60])[1 + floor(random() * 5)::int];
  select v into temp2 from generate_series(18, 24) v where v <> temp order by random() limit 1;
  crates := public.escape_gn_shuffle(jsonb_build_array(
    jsonb_build_object('lot', lots[1], 'temp', temp, 'size', sizes -> 0, 'real', true),
    jsonb_build_object('lot', lots[2], 'temp', temp2, 'size', sizes -> 1)));
  -- 2: six strips; each torn edge's ink goes on in the next; white margins at both ends
  select '["white"]'::jsonb || jsonb_agg(e) || '["white"]'::jsonb into seams
    from (select e from jsonb_array_elements('["red", "blue", "green", "yellow", "purple", "orange", "black"]'::jsonb) e order by random() limit 5) q;
  ids := public.escape_gn_shuffle('["A", "B", "C", "D", "E", "F"]');
  select jsonb_agg(jsonb_build_object('id', e, 'l', seams -> (o - 1)::int, 'r', seams -> o::int) order by random()) into strips
    from jsonb_array_elements(ids) with ordinality q (e, o);
  -- 3: the mirrors
  board := public.escape_gn_board();
  -- 4: 4x4 palette squares 1-9, four blank
  select array_agg(1 + floor(random() * 9)::int) into squares from generate_series(1, 16);
  select array_agg(v order by v) into blanks from (select v from generate_series(0, 15) v order by random() limit 4) q;
  -- 5: six badges; the CCTV's lanyard and time; one fits both
  cc := lanyards[1 + floor(random() * 6)::int];
  cat := (array[20, 20.5, 21, 21.5, 22])[1 + floor(random() * 5)::int];
  select array_agg(v) into paddles from (select v from generate_series(100, 999) v order by random() limit 6) q;
  for i in 0..5 loop
    col := i < 3; tim := i in (0, 3, 4);
    loop
      a := (36 + floor(random() * 11)) / 2.0; bb := a + (1 + floor(random() * 4)) / 2.0;
      exit when (a <= cat and cat <= bb) = tim;
    end loop;
    badges := badges || jsonb_build_array(jsonb_build_object('paddle', paddles[i + 1],
      'color', case when col then cc else (select c from unnest(lanyards) c where c <> cc order by random() limit 1) end,
      'in', a, 'out', bb, 'forger', i = 0));
  end loop;
  badges := public.escape_gn_shuffle(badges);
  -- 6: five paintings; the real one has all three tells, and every pair still leaves a copy
  detail := details -> floor(random() * 4)::int;
  patterns := public.escape_gn_shuffle('[[1, 1, 0], [1, 0, 1], [0, 1, 1]]'::jsonb
    || jsonb_build_array(('[[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]]'::jsonb) -> floor(random() * 4)::int));
  shapes := public.escape_gn_shuffle('["circle", "triangle", "square", "diamond", "star"]');
  pat := '[[1, 1, 1]]'::jsonb || patterns;
  for i in 0..4 loop
    paintings := paintings || jsonb_build_array(jsonb_build_object('shape', shapes -> i,
      'detail', case when (pat -> i ->> 0)::int = 1 then detail -> 1 else detail -> 2 end,
      'size', case when (pat -> i ->> 1)::int = 1 then sizes -> 0 else sizes -> 1 end,
      'sketch', (pat -> i ->> 2)::int = 1, 'real', i = 0));
  end loop;
  paintings := public.escape_gn_shuffle(paintings);
  -- 7, 9: four clock hands under UV
  select array_agg(1 + floor(random() * 9)::int) into hands from generate_series(1, 4);
  -- 8: five lot cards (coins 1M, notes 10M, gold bars 100M)
  select array_agg(v) into picks from (select v from generate_series(1, 30) v order by random() limit 5) q;
  cids := public.escape_gn_shuffle('["A", "B", "C", "D", "E"]');
  for i in 0..4 loop
    w := wons[picks[i + 1]];
    cards := cards || jsonb_build_array(jsonb_build_object('id', cids -> i, 'bars', w / 100, 'notes', (w % 100) / 10, 'coins', w % 10, 'won', w));
  end loop;
  return jsonb_build_object(
    'reveal', jsonb_build_array(null, temp || ' / ' || hum, (select string_agg(e, ' ' order by o) from jsonb_array_elements_text(ids) with ordinality q (e, o)),
      (select string_agg(e, ' ' order by o) from jsonb_array_elements_text(board -> 'solution') with ordinality q (e, o)), null, null, shapes -> 0, null, null, null, null),
    'frames', frames, 'notes', notes, 'crates', crates, 'star', lots[1], 'hum', hum, 'strips', strips, 'board', board,
    'squares', to_jsonb(squares), 'blanks', to_jsonb(blanks), 'cctv', jsonb_build_object('color', cc, 'at', cat), 'badges', badges,
    'detail', detail -> 0, 'paintings', paintings, 'hands', to_jsonb(hands), 'cards', cards,
    'ans', jsonb_build_array(
      a0,
      temp::text || hum::text,
      (select string_agg(e, '' order by o) from jsonb_array_elements_text(ids) with ordinality q (e, o)),
      (select string_agg(e, '' order by o) from jsonb_array_elements_text(board -> 'solution') with ordinality q (e, o)),
      (select string_agg(squares[v + 1]::text, '' order by v) from unnest(blanks) v),
      paddles[1]::text,
      shapes ->> 0,
      'uv',
      (select string_agg(e ->> 'id', '' order by (e ->> 'won')::int) from jsonb_array_elements(cards) e),
      array_to_string(hands, ''),
      'sold'));
end $$;
revoke all on function public.escape_make_gangnam() from public, anon, authenticated;

-- What member `me` sees (rules.cluesFor): piece i is member (i mod n)'s.
create or replace function public.escape_clue_gangnam(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := greatest(1, r.n);
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  m0 boolean := 0 % n = me or 0 % n = any (away);
  m1 boolean := 1 % n = me or 1 % n = any (away);
  m2 boolean := 2 % n = me or 2 % n = any (away);
  real jsonb;
  turns jsonb;
  o jsonb;
begin
  select e into real from jsonb_array_elements(p -> 'paintings') e where (e ->> 'real')::boolean;
  o := jsonb_build_object(
    'frames', p -> 'frames',
    'notes', public.escape_deal(p -> 'notes', n, me, away),
    'crates', case when m0 then (select jsonb_agg(e - 'real' order by k) from jsonb_array_elements(p -> 'crates') with ordinality q (e, k)) else 'null'::jsonb end,
    'star', case when m1 then p -> 'star' else 'null'::jsonb end,
    'hum', case when m2 then p -> 'hum' else 'null'::jsonb end,
    'strips', case when d & 4 <> 0 then 'null'::jsonb else p -> 'strips' end,
    'badges', public.escape_deal((select jsonb_agg(e - 'forger' order by k) from jsonb_array_elements(p -> 'badges') with ordinality q (e, k)), n, me, away),
    'restore', jsonb_build_object(
      'squares', (select jsonb_agg(case when (k - 1)::int in (select jsonb_array_elements_text(p -> 'blanks')::int) then 'null'::jsonb else e end order by k)
                  from jsonb_array_elements(p -> 'squares') with ordinality q (e, k)),
      'blanks', p -> 'blanks', 'photo', p -> 'squares'),
    'state', jsonb_build_object(
      'dials', coalesce(x -> 'dials', '{}'::jsonb), 'p1', coalesce(x -> 'p1', '{}'::jsonb), 'p6', coalesce(x -> 'p6', '{}'::jsonb), 'p10', coalesce(x -> 'p10', '{}'::jsonb),
      'rackOpen', coalesce((x ->> 'rackOpen')::boolean, false), 'tried', coalesce(x -> 'tried', '[]'::jsonb),
      'packed', coalesce((x ->> 'packed')::boolean, false), 'onStage', coalesce((x ->> 'onStage')::boolean, false), 'strikes', coalesce((x ->> 'strikes')::int, 0)));
  if d & 1 <> 0 then o := o || jsonb_build_object('loupe', true); end if;
  if d & 2 <> 0 then
    turns := coalesce(x -> 'turns', p -> 'board' -> 'start');
    o := o || jsonb_build_object(
      'board', jsonb_build_object('lamp', p -> 'board' -> 'lamp', 'sensor', p -> 'board' -> 'sensor', 'filter', p -> 'board' -> 'filter', 'blocks', p -> 'board' -> 'blocks',
        'mirrors', (select jsonb_agg(jsonb_build_object('x', e -> 'x', 'y', e -> 'y', 'fixed', coalesce((e ->> 'fixed')::boolean, false), 'm', turns -> (k - 1)::int) order by k)
                    from jsonb_array_elements(p -> 'board' -> 'mirrors') with ordinality q (e, k))),
      'cctv', jsonb_build_object('at', case when m0 then p -> 'cctv' -> 'at' else 'null'::jsonb end, 'color', case when m1 then p -> 'cctv' -> 'color' else 'null'::jsonb end));
  end if;
  if d & 4 <> 0 then
    o := o || jsonb_build_object('photo', jsonb_build_object('what', p -> 'detail',
      'value', case when m0 then real -> 'detail' else 'null'::jsonb end, 'size', case when m1 then real -> 'size' else 'null'::jsonb end));
  end if;
  if d & 8 <> 0 then
    o := o || jsonb_build_object('racks', (select jsonb_agg(jsonb_build_object('shape', e -> 'shape', 'detail', e -> 'detail', 'size', e -> 'size') order by k)
                                          from jsonb_array_elements(p -> 'paintings') with ordinality q (e, k)));
  end if;
  if d & 16 <> 0 then
    o := o || jsonb_build_object('films', (select jsonb_agg(jsonb_build_object('shape', e -> 'shape', 'sketch', e -> 'sketch') order by k)
                                          from jsonb_array_elements(p -> 'paintings') with ordinality q (e, k)), 'sketchNote', m2);
  end if;
  if d & 32 <> 0 then
    o := o || jsonb_build_object('cards', (select jsonb_agg(case when ((k - 1) % n)::int = me or ((k - 1) % n)::int = any (away) then e - 'won' else jsonb_build_object('id', e -> 'id') end order by k)
                                          from jsonb_array_elements(p -> 'cards') with ordinality q (e, k)));
  end if;
  if d & 128 <> 0 then o := o || jsonb_build_object('hands', p -> 'hands'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_gangnam(public.escape_runs, int, int[]) from public, anon, authenticated;

-- The number locks (0, 4, 5, 9), the answer as typed (spaces around it dropped).
create or replace function public.escape_check_gangnam(r public.escape_runs, k int, a text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('right', k in (0, 4, 5, 9) and btrim(a) = (r.puz -> 'ans' ->> k));
$$;
revoke all on function public.escape_check_gangnam(public.escape_runs, int, text) from public, anon, authenticated;

-- Every other move (rules.act). Writes nothing: escape_act keeps what this says.
create or replace function public.escape_act_gangnam(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  n int := greatest(1, r.n);
  need int[] := array[0, 0, 1, 2, 1, 2, 28, 64, 32, 160, 832];
  k int;
  spot int;
  t jsonb;
  s text;
  dials jsonb;
  turns jsonb;
  hit boolean;
  tried jsonb;
  strikes int;
begin
  k := case what when 'dial' then 1 when 'strips' then 2 when 'turn' then 3 when 'handle' then 6 when 'pick' then 6 when 'use' then 7
                 when 'cards' then 8 when 'pack' then 10 when 'lift' then 10 when 'strike' then 10 end;
  if k is null then return jsonb_build_object('status', 'bad'); end if;
  if (d >> k) & 1 = 1 or d & need[k + 1] <> need[k + 1] then return jsonb_build_object('status', 'stage'); end if;
  if what in ('dial', 'handle', 'lift') then
    if not coalesce(arg ->> 'spot', '') in ('0', '1') then return jsonb_build_object('status', 'bad'); end if;
    spot := (arg ->> 'spot')::int;
  end if;
  if what in ('strips', 'cards') then
    s := case when jsonb_typeof(arg -> 'order') = 'array' then (select string_agg(e, '' order by o) from jsonb_array_elements_text(arg -> 'order') with ordinality q (e, o))
              else coalesce(arg ->> 'order', '') end;
  end if;
  case what
  when 'dial' then
    if coalesce(arg ->> 'value', '') !~ '^-?[0-9]{1,3}$' then return jsonb_build_object('status', 'bad'); end if;
    dials := coalesce(x -> 'dials', '{}'::jsonb) || jsonb_build_object(spot::text, (arg ->> 'value')::int);
    t := public.escape_together(x, 'p1', spot, me, n, 2, 86400000, 86400000); -- (no seconds to beat: a pressed side stays pressed, Yozi 2026-12-12)
    if not (t ->> 'open')::boolean then return jsonb_build_object('extra', (t -> 'extra') || jsonb_build_object('dials', dials), 'open', false); end if;
    if (dials ->> '0') = substr(p -> 'ans' ->> 1, 1, 2) and (dials ->> '1') = substr(p -> 'ans' ->> 1, 3) then
      return jsonb_build_object('extra', (t -> 'extra') || jsonb_build_object('dials', dials), 'set_done', 2, 'open', true, 'right', true);
    end if;
    return jsonb_build_object('wrong', true, 'right', false, 'extra', (t -> 'extra') || jsonb_build_object('p1', '{}'::jsonb, 'dials', dials));
  when 'strips' then
    if s = p -> 'ans' ->> 2 then return jsonb_build_object('set_done', 4, 'right', true); end if;
    return jsonb_build_object('wrong', true, 'right', false);
  when 'turn' then
    if coalesce(arg ->> 'i', '') !~ '^[0-9]{1,2}$' then return jsonb_build_object('status', 'bad'); end if;
    k := (arg ->> 'i')::int;
    if k >= jsonb_array_length(p -> 'board' -> 'mirrors') or coalesce((p -> 'board' -> 'mirrors' -> k ->> 'fixed')::boolean, false) then
      return jsonb_build_object('status', 'bad');
    end if;
    turns := coalesce(x -> 'turns', p -> 'board' -> 'start');
    turns := jsonb_set(turns, array[k::text], to_jsonb(case when turns ->> k = '/' then '\' else '/' end));
    hit := (public.escape_gn_trace(p -> 'board', turns) ->> 'hit')::boolean;
    return jsonb_build_object('extra', x || jsonb_build_object('turns', turns), 'set_done', case when hit then 8 else 0 end, 'right', hit);
  when 'handle' then
    t := public.escape_together(x, 'p6', spot, me, n, 2, 86400000, 86400000); -- (no seconds to beat: a pressed side stays pressed, Yozi 2026-12-12)
    return jsonb_build_object('extra', (t -> 'extra') || jsonb_build_object('rackOpen', coalesce((x ->> 'rackOpen')::boolean, false) or (t ->> 'open')::boolean), 'open', t -> 'open');
  when 'pick' then
    if not coalesce((x ->> 'rackOpen')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    s := coalesce(arg ->> 'shape', '');
    if not s in ('circle', 'triangle', 'square', 'diamond', 'star') then return jsonb_build_object('status', 'bad'); end if;
    tried := coalesce(x -> 'tried', '[]'::jsonb);
    if tried ? s then return jsonb_build_object('status', 'bad'); end if;
    if s = p -> 'ans' ->> 6 then return jsonb_build_object('set_done', 64, 'right', true); end if;
    return jsonb_build_object('wrong', true, 'right', false, 'extra', x || jsonb_build_object('tried', tried || to_jsonb(s)),
      'penalty_ms', case when n <= 1 then 60000 else 120000 end, 'lock_ms', 10000);
  when 'use' then
    if arg ->> 'item' = 'painting' and arg ->> 'target' = 'uv' then return jsonb_build_object('set_done', 128, 'right', true); end if;
    return jsonb_build_object('wrong', true, 'right', false);
  when 'cards' then
    if s = p -> 'ans' ->> 8 then return jsonb_build_object('set_done', 256, 'right', true); end if;
    return jsonb_build_object('wrong', true, 'right', false);
  when 'pack' then
    return jsonb_build_object('extra', x || '{"packed": true}'::jsonb);
  when 'lift' then
    if not coalesce((x ->> 'packed')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    t := public.escape_together(x, 'p10', spot, me, n, 2, 86400000, 86400000); -- (no seconds to beat: a pressed side stays pressed, Yozi 2026-12-12)
    return jsonb_build_object('extra', (t -> 'extra') || jsonb_build_object('onStage', coalesce((x ->> 'onStage')::boolean, false) or (t ->> 'open')::boolean), 'open', t -> 'open');
  when 'strike' then
    if not coalesce((x ->> 'onStage')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    strikes := coalesce((x ->> 'strikes')::int, 0) + 1;
    return jsonb_build_object('extra', x || jsonb_build_object('strikes', strikes), 'strikes', strikes, 'set_done', case when strikes >= 3 then 1024 else 0 end);
  end case;
  return jsonb_build_object('status', 'bad');
end $$;
revoke all on function public.escape_act_gangnam(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
