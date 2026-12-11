-- 122: the Hongdae escape room, "The Last Show" (홍대 방탈출 「마지막 공연」):
-- an underground live club, CLUB dB, on its closing night; ten puzzles in
-- 25 minutes, made of numbers, colours, sounds and pictures. A made-up club
-- and a made-up band. What the puzzles are: src/core/escape-hongdae-rules.js
-- (these functions make, deal and judge the same things).
-- Needs 120_escape_rooms.sql first. Run once: Supabase → SQL Editor → paste
-- → Run. Safe to run again. Operators only until it is opened
-- (update public.escape_room_defs set ops_only = false where room = 'hongdae').

insert into public.escape_room_defs (room, puzzles, need, locks, mins, hints, fee)
  values ('hongdae', 10, array[0, 1, 2, 2, 2, 28, 32, 32, 32, 448], array[0, 5], 25, 6, 5000)
  on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks, mins = excluded.mins, hints = excluded.hints, fee = excluded.fee;

-- A random whole number lo..hi; a jsonb array shuffled.
create or replace function public.escape_hd_int(lo int, hi int) returns int
language sql volatile as $$ select lo + floor(random() * (hi - lo + 1))::int $$;
create or replace function public.escape_hd_shuffle(a jsonb) returns jsonb
language sql volatile as $$ select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e $$;
revoke all on function public.escape_hd_int(int, int) from public, anon, authenticated;
revoke all on function public.escape_hd_shuffle(jsonb) from public, anon, authenticated;

-- The light that is right on each spot: the plot is drawn from the floor, the lights are named from the stage (mirrored).
create or replace function public.escape_hd_lights(plot jsonb, colors jsonb) returns jsonb
language sql immutable as $$
  select jsonb_agg(colors -> ((plot ->> (3 - j))::int) order by j) from generate_series(0, 3) j
$$;
revoke all on function public.escape_hd_lights(jsonb, jsonb) from public, anon, authenticated;

create or replace function public.escape_make_hongdae() returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  colors3 text[] := array['red', 'blue', 'yellow'];
  icons3 text[] := array['moon', 'bolt', 'raccoon'];
  borders text[] := array['stripes', 'dots', 'zigzag'];
  icons jsonb := '["moon", "bolt", "raccoon", "rain", "train", "fire", "wave", "star"]';
  list jsonb; a jsonb; q jsonb; keys text[]; k text; dates text[]; d text;
  posters jsonb; at_date text;
  melody jsonb; knobs jsonb; patch jsonb; want jsonb; songs jsonb; slow boolean; setlist jsonb;
  digits jsonb; pass jsonb; beat jsonb; back boolean; plot jsonb; mixes jsonb; plain jsonb; cols jsonb;
  howl int; score jsonb; encore jsonb; door text; v int; i int;
begin
  -- Six posters; the answer (the first made) is the only one with all three corners, and no two corners are enough.
  loop
    list := '[]'; keys := '{}';
    while jsonb_array_length(list) < 6 loop
      q := jsonb_build_object('color', colors3[escape_hd_int(1, 3)], 'icon', icons3[escape_hd_int(1, 3)], 'border', borders[escape_hd_int(1, 3)]);
      k := (q ->> 'color') || (q ->> 'icon') || (q ->> 'border');
      if not k = any (keys) then keys := keys || k; list := list || jsonb_build_array(q); end if;
    end loop;
    a := list -> 0;
    exit when (select count(*) from jsonb_array_elements(list) e where e ->> 'color' = a ->> 'color' and e ->> 'icon' = a ->> 'icon') >= 2
      and (select count(*) from jsonb_array_elements(list) e where e ->> 'color' = a ->> 'color' and e ->> 'border' = a ->> 'border') >= 2
      and (select count(*) from jsonb_array_elements(list) e where e ->> 'icon' = a ->> 'icon' and e ->> 'border' = a ->> 'border') >= 2;
  end loop;
  dates := '{}';
  while coalesce(array_length(dates, 1), 0) < 6 loop
    d := lpad(escape_hd_int(1, 12)::text, 2, '0') || lpad(escape_hd_int(1, 28)::text, 2, '0');
    if not d = any (dates) then dates := dates || d; end if;
  end loop;
  at_date := dates[1];
  select jsonb_agg(e || jsonb_build_object('date', dates[o]) order by random()) into posters from jsonb_array_elements(list) with ordinality t (e, o);

  melody := jsonb_build_array(escape_hd_int(1, 8));
  while jsonb_array_length(melody) < 5 loop
    v := escape_hd_int(1, 8);
    if v <> (melody ->> (jsonb_array_length(melody) - 1))::int or random() < 0.25 then melody := melody || to_jsonb(v); end if;
  end loop;
  select jsonb_agg(escape_hd_int(1, 10)) into knobs from generate_series(1, 4);
  patch := escape_hd_shuffle('[0, 1, 2, 3, 4, 5]');
  select jsonb_agg(e order by e::int) into want from (select e from jsonb_array_elements(escape_hd_shuffle('[0, 1, 2, 3, 4, 5]')) e limit 3) s;
  select jsonb_agg(jsonb_build_object('icon', x.icon, 'bpm', y.bpm) order by x.o) into songs
    from (select e #>> '{}' icon, row_number() over () o from jsonb_array_elements(escape_hd_shuffle(icons)) e limit 6) x
    join (select 70 + 5 * g bpm, row_number() over (order by random()) o from generate_series(0, 22) g) y on x.o = y.o;
  slow := random() < 0.5;
  select jsonb_agg(e -> 'icon' order by case when slow then (e ->> 'bpm')::int else -(e ->> 'bpm')::int end) into setlist from jsonb_array_elements(songs) e;
  select jsonb_agg(escape_hd_int(0, 9)) into digits from generate_series(1, 4);
  pass := escape_hd_shuffle('[0, 1, 2, 3]');
  select jsonb_agg(escape_hd_int(0, 4)) into beat from generate_series(1, 6);
  back := random() < 0.5;
  plot := escape_hd_shuffle('[0, 1, 2, 3]');
  mixes := escape_hd_shuffle('[5, 6, 3, 7]'); plain := escape_hd_shuffle('[4, 2, 1]');
  cols := escape_hd_shuffle(jsonb_build_array(mixes -> 0, mixes -> 1, plain -> 0, case when random() < 0.5 then mixes -> 2 else plain -> 1 end));
  howl := escape_hd_int(0, 5);
  score := '[0, 1, 2, 3]';
  for i in 1..3 loop score := score || to_jsonb(escape_hd_int(0, 3)); end loop;
  encore := escape_hd_shuffle(score);
  select string_agg(digits ->> (e::int), '' order by o) into door from jsonb_array_elements_text(pass) with ordinality t (e, o);
  return jsonb_build_object(
    'posters', posters, 'melody', melody, 'knobs', knobs, 'patch', patch, 'want', want, 'songs', songs, 'slowFirst', slow,
    'digits', digits, 'pass', pass, 'beat', beat, 'back', back, 'plot', plot, 'colors', cols, 'howl', howl, 'encore', encore,
    'ans', jsonb_build_array(at_date, melody, knobs,
      (select jsonb_agg(patch -> (w::int) order by (patch ->> (w::int))::int) from jsonb_array_elements_text(want) w),
      setlist, door,
      case when back then (select jsonb_agg(e order by o desc) from jsonb_array_elements(beat) with ordinality t (e, o)) else beat end,
      escape_hd_lights(plot, cols), howl, encore),
    'reveal', jsonb_build_array(null,
      (select string_agg(e, ' ' order by o) from jsonb_array_elements_text(melody) with ordinality t (e, o)),
      (select string_agg(e, ' ' order by o) from jsonb_array_elements_text(knobs) with ordinality t (e, o)),
      (select string_agg(((patch ->> (w::int))::int + 1)::text, ' ' order by (patch ->> (w::int))::int) from jsonb_array_elements_text(want) w),
      null, null, null, null, null, null));
end $$;
revoke all on function public.escape_make_hongdae() from public, anon, authenticated;

-- What member `me` sees (the same as cluesFor in escape-hongdae-rules.js).
create or replace function public.escape_clue_hongdae(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := greatest(1, r.n);
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  hold jsonb := coalesce(x -> 'hold', '{}'::jsonb);
  a jsonb;
  o jsonb;
  w int; e int;
begin
  select q into a from jsonb_array_elements(p -> 'posters') q where q ->> 'date' = p -> 'ans' ->> 0;
  w := (hold ->> 'walkman')::int; e := (hold ->> 'iem')::int;
  o := jsonb_build_object('n', n, 'hold', hold, 'posters', p -> 'posters',
    'corners', escape_deal(jsonb_build_array(a -> 'color', a -> 'icon', a -> 'border'), n, me, away),
    'enc', coalesce((x ->> 'enc')::int, 0),
    'chord', (select count(*) from jsonb_object_keys(coalesce(x -> 'chord', '{}'::jsonb))));
  if r.done & 1 = 1 then
    o := o || jsonb_build_object('first', p -> 'melody' -> 0,
      'melody', case when n <= 1 or w = me or w = any (away) then p -> 'melody' else null end);
  end if;
  if r.done & 2 = 2 then
    o := o || jsonb_build_object(
      'tapes', escape_deal(p -> 'knobs', n, me, away),
      'patch', case when 0 % n = me or 0 % n = any (away) then p -> 'patch' else null end,
      'want', case when 1 % n = me or 1 % n = any (away) then p -> 'want' else null end,
      'songs', escape_deal(p -> 'songs', n, me, away),
      'icons', (select jsonb_agg(s.v -> 'icon' order by s.i) from jsonb_array_elements(p -> 'songs') with ordinality s (v, i)),
      'slowFirst', case when (n - 1) % n = me or (n - 1) % n = any (away) then p -> 'slowFirst' else null end,
      'pass', p -> 'pass',
      'digits', jsonb_build_array(
        case when r.done & 4 = 4 then p -> 'digits' -> 0 else null end,
        case when r.done & 8 = 8 then p -> 'digits' -> 1 else null end,
        case when r.done & 16 = 16 then p -> 'digits' -> 2 else null end,
        p -> 'digits' -> 3));
  end if;
  if r.done & 32 = 32 then
    o := o || jsonb_build_object(
      'beat', case when n <= 1 or e = me or e = any (away) then p -> 'beat' else null end,
      'back', case when n <= 1 or e is null or e <> me then p -> 'back' else null end,
      'plot', case when 0 % n = me or 0 % n = any (away) then p -> 'plot' else null end,
      'colors', case when 1 % n = me or 1 % n = any (away) then p -> 'colors' else null end,
      'howl', p -> 'howl');
  end if;
  if r.done & 256 = 256 then o := o || jsonb_build_object('encore', p -> 'encore'); end if;
  return o;
end $$;
revoke all on function public.escape_clue_hongdae(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move but the two number locks (the same as act in escape-hongdae-rules.js).
create or replace function public.escape_act_hongdae(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := greatest(1, r.n);
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  need int[] := array[0, 1, 2, 2, 2, 28, 32, 32, 32, 448];
  wrong jsonb := '{"status": "ok", "wrong": true, "right": false, "lock_ms": 2000}';
  k int; at int; up jsonb; t jsonb; c jsonb; live int; v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  ready boolean;
begin
  k := case what when 'keys' then 1 when 'amp' then 2 when 'faders' then 3 when 'cues' then 4 when 'drums' then 6
                 when 'lights' then 7 when 'mute' then 8 when 'hit' then 9 when 'chord' then 9 else null end;
  ready := k is not null and r.done & (1 << k) = 0 and r.done & need[k + 1] = need[k + 1];
  if what = 'take' then
    if not ((arg ->> 'item' = 'walkman' and r.done & 1 = 1) or (arg ->> 'item' = 'iem' and r.done & 32 = 32)) then return '{"status": "stage"}'; end if;
    return jsonb_build_object('status', 'ok', 'extra', jsonb_set(x, array['hold'], coalesce(x -> 'hold', '{}'::jsonb) || jsonb_build_object(arg ->> 'item', me)), 'took', arg ->> 'item');
  end if;
  if k is null then return '{"status": "bad"}'; end if;
  if not ready then return '{"status": "stage"}'; end if;
  if what = 'keys' then
    if n > 1 and (x #>> '{hold,walkman}')::int = me then return '{"status": "stage", "why": "held"}'; end if;
    return case when arg -> 'notes' = p -> 'ans' -> 1 then '{"status": "ok", "right": true, "set_done": 2}'::jsonb else wrong end;
  elsif what = 'amp' then
    return case when arg -> 'v' = p -> 'ans' -> 2 then '{"status": "ok", "right": true, "set_done": 4}'::jsonb else wrong end;
  elsif what = 'faders' then
    if jsonb_typeof(arg -> 'up') <> 'array' then return wrong; end if;
    select coalesce(jsonb_agg(e order by e), '[]'::jsonb) into up from (select distinct e::int e from jsonb_array_elements_text(arg -> 'up') e where e ~ '^\d$') s;
    return case when up = p -> 'ans' -> 3 then '{"status": "ok", "right": true, "set_done": 8}'::jsonb else wrong end;
  elsif what = 'cues' then
    return case when arg -> 'order' = p -> 'ans' -> 4 then '{"status": "ok", "right": true, "set_done": 16}'::jsonb else wrong end;
  elsif what = 'drums' then
    if n > 1 and (x #>> '{hold,iem}')::int = me then return '{"status": "stage", "why": "held"}'; end if;
    return case when arg -> 'hits' = p -> 'ans' -> 6 then '{"status": "ok", "right": true, "set_done": 64}'::jsonb else wrong end;
  elsif what = 'lights' then
    return case when arg -> 'rgb' = p -> 'ans' -> 7 then '{"status": "ok", "right": true, "set_done": 128}'::jsonb else wrong end;
  elsif what = 'mute' then
    return case when arg -> 'i' = p -> 'ans' -> 8 then '{"status": "ok", "right": true, "set_done": 256}'::jsonb else wrong || '{"lock_ms": 1000}' end;
  elsif what = 'hit' then
    at := coalesce((x ->> 'enc')::int, 0);
    if at >= jsonb_array_length(p -> 'encore') then return jsonb_build_object('status', 'ok', 'enc', at); end if;
    if arg -> 'part' <> p -> 'encore' -> at then return jsonb_build_object('status', 'ok', 'extra', x || '{"enc": 0}', 'enc', 0, 'miss', true); end if;
    return jsonb_build_object('status', 'ok', 'extra', x || jsonb_build_object('enc', at + 1), 'enc', at + 1);
  elsif what = 'chord' then
    if coalesce((x ->> 'enc')::int, 0) < jsonb_array_length(p -> 'encore') then return '{"status": "stage"}'; end if;
    if not coalesce((arg ->> 'part') ~ '^[0-3]$', false) then return '{"status": "bad"}'; end if;
    if n > 1 then
      -- Two different members within 1.5 s.
      c := coalesce(x -> 'chord', '{}'::jsonb) || jsonb_build_object(me::text, v_now);
      select count(*) into live from jsonb_each_text(c) e where e.value::bigint >= v_now - 1500;
      return jsonb_build_object('status', 'ok', 'extra', jsonb_set(x, '{chord}', c), 'open', live >= 2, 'set_done', case when live >= 2 then 512 else 0 end);
    end if;
    t := escape_together(x, 'chord', (arg ->> 'part')::int, 0, 1, 4, 0, 8000);
    return jsonb_build_object('status', 'ok', 'extra', t -> 'extra', 'open', t -> 'open', 'set_done', case when (t ->> 'open')::boolean then 512 else 0 end);
  end if;
  return '{"status": "bad"}';
end $$;
revoke all on function public.escape_act_hongdae(public.escape_runs, int, text, jsonb) from public, anon, authenticated;
