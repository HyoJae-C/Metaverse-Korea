-- 124: escape room "Night at the Shrine" (신당의 밤), the fortune-teller's
-- house in a Bukchon hanok. 🔥5, 35 minutes, ten puzzles, 1–4 players.
-- The same rules as src/core/escape-shaman-rules.js (tests play that file;
-- this one is what the game asks): the answers are made here for each team,
-- every try and move is judged here, and nothing of the answers leaves the
-- server except what a member may see now (escape_clue_shaman).
-- Operators only at first (ops_only); to open it to everyone later:
--   update public.escape_room_defs set ops_only = false where room = 'shaman';
-- Run once, after 120: Supabase → SQL Editor → paste → Run. Safe to run again.

insert into public.escape_room_defs (room, puzzles, need, locks, mins, hints, fee)
values ('shaman', 10, array[0, 1, 2, 4, 8, 16, 8, 64, 160, 256], array[0, 2, 5], 35, 6, 5000)
on conflict (room) do update set puzzles = excluded.puzzles, need = excluded.need, locks = excluded.locks, mins = excluded.mins;

-- A shuffled copy of a list.
create or replace function public.escape_shaman_shuffle(a jsonb) returns jsonb
language sql volatile set search_path = public as $$
  select coalesce(jsonb_agg(e order by random()), '[]'::jsonb) from jsonb_array_elements(a) e;
$$;
revoke all on function public.escape_shaman_shuffle(jsonb) from public, anon, authenticated;

-- Jamo blocks [[ㅁ,ㅕ,ㅇ],[ㅇ,ㅝ,ㄹ]] → the syllables (명월); a block that is not one → '?'.
create or replace function public.escape_shaman_name(b jsonb) returns text
language plpgsql immutable set search_path = public as $$
declare
  cho text := 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  jung text := 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  jong text := 'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  out text := '';
  x jsonb;
  c1 text; c2 text; c3 text;
  a int; m int; z int;
begin
  if jsonb_typeof(b) is distinct from 'array' then return coalesce(b #>> '{}', ''); end if;
  for x in select e from jsonb_array_elements(b) e loop
    a := 0; m := 0; z := -1;
    if jsonb_typeof(x) = 'array' and jsonb_array_length(x) between 2 and 3 then
      c1 := x ->> 0; c2 := x ->> 1; c3 := coalesce(x ->> 2, '');
      if char_length(c1) = 1 and char_length(c2) = 1 and char_length(c3) <= 1 then
        a := strpos(cho, c1); m := strpos(jung, c2); z := case when c3 = '' then 0 else strpos(jong, c3) end;
      end if;
    end if;
    if a > 0 and m > 0 and z >= 0 and not (z = 0 and c3 <> '') then
      out := out || chr(44032 + (a - 1) * 588 + (m - 1) * 28 + z);
    else
      out := out || '?';
    end if;
  end loop;
  return out;
end $$;
revoke all on function public.escape_shaman_name(jsonb) from public, anon, authenticated;

-- A list's items joined as text (so 3 and "3" are the same answer).
create or replace function public.escape_shaman_list(a jsonb) returns text
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(a) = 'array' then coalesce((select string_agg(e, ',' order by o) from jsonb_array_elements_text(a) with ordinality t (e, o)), '') else null end;
$$;
revoke all on function public.escape_shaman_list(jsonb) from public, anon, authenticated;

-- A team's answers.
create or replace function public.escape_make_shaman() returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  v_start int := floor(random() * 7)::int;
  v_notes jsonb;
  v_a0 text;
  v_clients jsonb;
  v_charm jsonb;
  v_hide jsonb;
  v_turn jsonb;
  v_north int := floor(random() * 4)::int;
  v_moved jsonb;
  v_month int := 1 + floor(random() * 12)::int;
  v_day int := 1 + floor(random() * 28)::int;
  v_si int := floor(random() * 12)::int;
  v_stem int := floor(random() * 10)::int;
  v_branch int;
  v_fan jsonb;
  v_shoe text;
  v_named jsonb;
  v_tiles jsonb;
  v_born int := 2 + floor(random() * 5)::int;
  v_from int;
  v_colors text[] := array['blue', 'red', 'yellow', 'white', 'black'];
begin
  v_branch := (v_stem % 2) + 2 * floor(random() * 6)::int;   -- (a real pair of the sixty)
  -- 0: four notes "the nth weekday"; the four dates one after another (4 to 8 digits).
  select jsonb_agg(jsonb_build_object('nth', 1 + floor(random() * 4)::int, 'wd', floor(random() * 7)::int)) into v_notes from generate_series(1, 4);
  select string_agg((1 + ((((e ->> 'wd')::int - v_start + 7) % 7)) + 7 * ((e ->> 'nth')::int - 1))::text, '' order by o)
    into v_a0 from jsonb_array_elements(v_notes) with ordinality t (e, o);
  -- 1: three clients, three different animals.
  select jsonb_agg(jsonb_build_object('name', n.e #>> '{}', 'animal', (a.e #>> '{}')::int) order by n.o)
    into v_clients
    from jsonb_array_elements(public.escape_shaman_shuffle('["김순자","이영철","박말순","최동수","정옥희","강만복","윤복례","한철호"]')) with ordinality n (e, o)
    join jsonb_array_elements(public.escape_shaman_shuffle(to_jsonb(array[0,1,2,3,4,5,6,7,8,9,10,11]))) with ordinality a (e, o) on a.o = n.o
    where n.o <= 3;
  -- 2: the charm.
  select jsonb_agg(1 + floor(random() * 9)::int) into v_charm from generate_series(1, 3);
  select jsonb_agg(e order by o) into v_hide
    from jsonb_array_elements(public.escape_shaman_shuffle('["cushions","riceTray","coins","tv","phone","lamp","shoeShelf","kettle"]')) with ordinality t (e, o) where o <= 5;
  select jsonb_agg(floor(random() * 4)::int) into v_turn from generate_series(1, 6);
  -- 4: four things move in the dark.
  select jsonb_agg(e order by o) into v_moved
    from jsonb_array_elements(public.escape_shaman_shuffle('["incense","fruit","riceCakes","gong","knives","drum","janggu","hanji","radio","candleBox","bowl","mat"]')) with ordinality t (e, o) where o <= 4;
  -- 6: the fan.
  select jsonb_agg(1 + floor(random() * 5)::int) into v_fan from generate_series(1, 4);
  -- 7: the shoes.
  v_shoe := 'step' || floor(random() * 6)::int;
  -- 8: the name and its jamo, with three decoys.
  v_named := (array[
    '{"name": "명월", "hanja": ["明", "月"], "jamo": ["ㅁ","ㅕ","ㅇ","ㅇ","ㅝ","ㄹ"]}'::jsonb,
    '{"name": "금옥", "hanja": ["金", "玉"], "jamo": ["ㄱ","ㅡ","ㅁ","ㅇ","ㅗ","ㄱ"]}'::jsonb,
    '{"name": "옥수", "hanja": ["玉", "水"], "jamo": ["ㅇ","ㅗ","ㄱ","ㅅ","ㅜ"]}'::jsonb,
    '{"name": "수월", "hanja": ["水", "月"], "jamo": ["ㅅ","ㅜ","ㅇ","ㅝ","ㄹ"]}'::jsonb])[1 + floor(random() * 4)::int];
  select public.escape_shaman_shuffle((v_named -> 'jamo') || coalesce(jsonb_agg(e), '[]'::jsonb)) into v_tiles
    from (select e from jsonb_array_elements('["ㄴ","ㅏ","ㄱ","ㅎ","ㅣ","ㅂ"]'::jsonb) e order by random() limit 3) d;
  -- 9: born on 火水木金土 (2–6); light from that element on (木火土金水).
  v_from := (array[1, 4, 0, 3, 2])[v_born - 1];
  return jsonb_build_object(
    'monthStart', v_start, 'notes', v_notes, 'clients', v_clients, 'charm', v_charm, 'charmHide', v_hide, 'charmTurn', v_turn,
    'north', v_north, 'moved', v_moved,
    'slip', jsonb_build_object('stem', v_stem, 'branch', v_branch, 'month', v_month, 'day', v_day, 'si', v_si),
    'fan', v_fan, 'shoe', v_shoe, 'name', v_named ->> 'name', 'nameHanja', v_named -> 'hanja', 'tiles', v_tiles, 'born', v_born,
    'ans', jsonb_build_array(
      v_a0,
      (select jsonb_agg((c ->> 'animal')::int + 1 order by o) from jsonb_array_elements(v_clients) with ordinality t (c, o)),
      (select string_agg(e, '' order by o) from jsonb_array_elements_text(v_charm) with ordinality t (e, o)),
      -- the slot of each colour (blue east, red south, yellow centre, white west, black north); wall w faces ['N','E','S','W'][(w - north) mod 4]
      jsonb_build_array((1 + v_north) % 4, (2 + v_north) % 4, 4, (3 + v_north) % 4, v_north),
      v_moved,
      lpad(v_month::text, 2, '0') || lpad(v_day::text, 2, '0') || lpad(((23 + 2 * v_si) % 24)::text, 2, '0'),
      v_fan,
      v_shoe,
      v_named ->> 'name',
      (select jsonb_agg(v_colors[1 + (v_from + i) % 5] order by i) from generate_series(0, 4) i)));
end $$;
revoke all on function public.escape_make_shaman() from public, anon, authenticated;

-- What the team may see now (every member sees the same: no clue is dealt out, Yozi 2026-12-12).
create or replace function public.escape_clue_shaman(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  f jsonb := coalesce(r.extra -> 'found', '[]'::jsonb);
  o jsonb;
  v_got int;
  s jsonb := r.puz -> 'slip';
begin
  o := jsonb_build_object('calendar', jsonb_build_object('start', p -> 'monthStart'), 'notes', p -> 'notes', 'found', f);
  if d & 1 <> 0 then o := o || jsonb_build_object('clients', p -> 'clients'); end if;
  -- What is open (the stick pot's key → the wardrobe, board 길 → the altar drawer, board 흉 → the
  -- inner house); five charm pieces lie about from the start, the sixth is in the wardrobe.
  o := o || jsonb_build_object('used', jsonb_build_object(
    'wardrobe', coalesce((x -> 'used' ->> 'wardrobe')::boolean, false),
    'altar', coalesce((x -> 'used' ->> 'altar')::boolean, false),
    'inner', coalesce((x -> 'used' ->> 'inner')::boolean, false),
    'hwa', coalesce((x -> 'used' ->> 'hwa')::boolean, false),
    'bok', coalesce((x -> 'used' ->> 'bok')::boolean, false)));
  select count(*) + case when coalesce((x -> 'used' ->> 'wardrobe')::boolean, false) then 1 else 0 end into v_got
    from jsonb_array_elements(p -> 'charmHide') e where f @> jsonb_build_array(e);
  o := o || jsonb_build_object('charm', jsonb_build_object('pieces', v_got, 'turn', p -> 'charmTurn',
    'digits', case when v_got = 6 or d & 4 <> 0 then p -> 'charm' else null end));
  if d & 4 <> 0 then
    o := o || jsonb_build_object('shrine', jsonb_build_object(
      'generals', '{"E": "東方靑帝", "S": "南方赤帝", "C": "中央黃帝", "W": "西方白帝", "N": "北方黑帝"}'::jsonb,
      'north', p -> 'north',
      'flags', coalesce(x -> 'flags', '{}'::jsonb)));
  end if;
  if d & 8 <> 0 then
    o := o || jsonb_build_object(
      'photo', '[0, 1, 2]'::jsonb,
      'movedIds', p -> 'moved',
      'slip', jsonb_build_object(
        'year', case when d & 16 <> 0 or f @> jsonb_build_array(p -> 'moved' -> 0) then jsonb_build_array(s -> 'stem', s -> 'branch') else null end,
        'month', case when d & 16 <> 0 or f @> jsonb_build_array(p -> 'moved' -> 1) then s -> 'month' else null end,
        'day', case when d & 16 <> 0 or f @> jsonb_build_array(p -> 'moved' -> 2) then s -> 'day' else null end,
        'si', case when d & 16 <> 0 or f @> jsonb_build_array(p -> 'moved' -> 3) then s -> 'si' else null end),
      'fan', case when coalesce((x -> 'used' ->> 'altar')::boolean, false) then p -> 'fan' else null end);
  end if;
  if d & 64 <> 0 then o := o || jsonb_build_object('shoes', jsonb_build_object('step', coalesce((x ->> 'shoeStep')::int, 0), 'spot', p -> 'shoe')); end if;
  if d & 32 <> 0 and d & 128 <> 0 then
    o := o || jsonb_build_object('diary', jsonb_build_object(
      'pages', jsonb_build_array(p -> 'nameHanja' -> 0, p -> 'nameHanja' -> 1, 'story'), 'tiles', p -> 'tiles'));
  end if;
  if d & 256 <> 0 then
    o := o || jsonb_build_object('born', jsonb_build_object('day', p -> 'born', 'lines', '[0, 1, 2, 3, 4]'::jsonb,
      'lit', coalesce((x ->> 'lit')::boolean, false)));
  end if;
  return o;
end $$;
revoke all on function public.escape_clue_shaman(public.escape_runs, int, int[]) from public, anon, authenticated;

-- A move that is not a number lock. Writes nothing: escape_act keeps what it answers.
create or replace function public.escape_act_shaman(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  need int[] := array[0, 1, 2, 4, 8, 16, 8, 64, 160, 256];
  f jsonb := coalesce(r.extra -> 'found', '[]'::jsonb);
  v_prop text;
  v_all boolean;
  v_i int;
  v_slot text;
  v_flags jsonb;
  v_board jsonb;
  v_cards text;
  v_side1 int[];
  v_side5 int[];
  v_now bigint;
  v_step int := least(6, coalesce((r.extra ->> 'shoeStep')::int, 0) + 1);
begin
  if what = 'search' then
    v_prop := coalesce(arg ->> 'prop', '');
    if not f @> jsonb_build_array(v_prop) then f := f || jsonb_build_array(v_prop); end if;
    if p -> 'charmHide' @> jsonb_build_array(v_prop) then
      return jsonb_build_object('extra', jsonb_set(x, '{found}', f), 'got', true, 'piece', 'charm');
    end if;
    if d & 8 <> 0 and p -> 'moved' @> jsonb_build_array(v_prop) then
      v_all := f @> (p -> 'moved');
      return jsonb_build_object('extra', jsonb_set(x, '{found}', f), 'got', true, 'piece', 'slip',
        'set_done', case when v_all and d & 16 = 0 and d & need[5] = need[5] then 16 else 0 end);
    end if;
    if v_prop = p ->> 'shoe' and d & 128 = 0 and d & need[8] = need[8] then
      return jsonb_build_object('extra', jsonb_set(x, '{found}', f), 'got', true, 'key', 'diary', 'set_done', 128);
    end if;
    return jsonb_build_object('got', false);
  end if;

  if what = 'use' then -- the stick pot's key at the wardrobe
    if arg ->> 'what' = 'wardrobe' and d & 2 <> 0 then
      return jsonb_build_object('extra', jsonb_set(x, array['used'], coalesce(x -> 'used', '{}'::jsonb) || '{"wardrobe": true}'::jsonb), 'got', true);
    end if;
    return jsonb_build_object('status', 'stage');
  end if;

  if what = 'board' then -- two picture cards on a fortune board: 길 after the flags (the altar drawer), 흉 after the bell (the inner house)
    v_board := case arg ->> 'board'
      when 'gil' then '{"after": 8, "opens": "altar", "ans": "mouth,scholar", "cards": ["king","swordsman","scholar","farmer","musician","baby","ear","eye","mouth","nose","mountain","river","moon","star","sun","fire"]}'::jsonb
      when 'hwa' then '{"after": 128, "opens": "hwa", "ans": "jesa,pout", "cards": ["pout","smile","cry","yawn","surprise","blank","jesa","candle","incense","wineCup","slow","pit","larva","stare","hill","mud"]}'::jsonb
      when 'hyung' then '{"after": 64, "opens": "inner", "ans": "cross,cup", "cards": ["cup","bowlDown","boxSide","jar","kettle","spoon","cross","signpost","triangle","circle","peak","wave","bolt","drops","tree","cloud"]}'::jsonb
      else null end;
    if v_board is null or d & (v_board ->> 'after')::int = 0 or coalesce((x -> 'used' ->> (v_board ->> 'opens'))::boolean, false) then
      return jsonb_build_object('status', 'stage');
    end if;
    if jsonb_typeof(arg -> 'cards') is distinct from 'array' or jsonb_array_length(arg -> 'cards') <> 2
       or exists (select 1 from jsonb_array_elements_text(arg -> 'cards') c where not (v_board -> 'cards') ? c) then
      return jsonb_build_object('status', 'bad');
    end if;
    v_now := (extract(epoch from now()) * 1000)::bigint;
    if v_now < coalesce((x ->> 'boardUntil')::bigint, 0) then   -- (the cards are still scattered)
      return jsonb_build_object('status', 'wait', 'wait_ms', (x ->> 'boardUntil')::bigint - v_now);
    end if;
    select string_agg(c, ',' order by c) into v_cards from jsonb_array_elements_text(arg -> 'cards') c;
    if v_cards = v_board ->> 'ans' then
      return jsonb_build_object('extra', jsonb_set(x, array['used'], coalesce(x -> 'used', '{}'::jsonb) || jsonb_build_object(v_board ->> 'opens', true)), 'got', true);
    end if;
    return jsonb_build_object('right', false, 'wrong', true, 'wait_ms', 20000, 'extra', x || jsonb_build_object('boardUntil', v_now + 20000));
  end if;

  if what = 'sticks' then
    if d & 2 <> 0 or d & need[2] <> need[2] then return jsonb_build_object('status', 'stage'); end if;
    if public.escape_shaman_list(arg -> 'pull') = public.escape_shaman_list(p -> 'ans' -> 1) then return jsonb_build_object('right', true, 'set_done', 2); end if;
    return jsonb_build_object('right', false, 'wrong', true);
  end if;

  if what = 'flag' then
    if d & 8 <> 0 or d & need[4] <> need[4] then return jsonb_build_object('status', 'stage'); end if;
    if coalesce(arg ->> 'i', '') !~ '^[0-4]$' then return jsonb_build_object('status', 'bad'); end if;
    v_i := (arg ->> 'i')::int; v_slot := coalesce(arg ->> 'slot', '');
    if v_slot is distinct from p -> 'ans' -> 3 ->> v_i then
      return jsonb_build_object('right', false, 'wrong', true, 'fell', true, 'extra', x || '{"flags": {}}'::jsonb);
    end if;
    v_flags := coalesce(x -> 'flags', '{}'::jsonb) || jsonb_build_object(v_i::text, v_slot::int);
    v_all := (select count(*) from jsonb_object_keys(v_flags)) = 5;
    return jsonb_build_object('extra', x || jsonb_build_object('flags', v_flags), 'open', v_all, 'set_done', case when v_all then 8 else 0 end);
  end if;

  if what = 'bell' then
    if d & 64 <> 0 or d & need[7] <> need[7] then return jsonb_build_object('status', 'stage'); end if;
    if public.escape_shaman_list(arg -> 'counts') = public.escape_shaman_list(p -> 'ans' -> 6) then return jsonb_build_object('right', true, 'set_done', 64); end if;
    return jsonb_build_object('right', false, 'wrong', true);
  end if;

  if what = 'shoe' then   -- the shoes came one step closer (nobody was looking)
    if d & 64 = 0 or d & 128 <> 0 then return jsonb_build_object('status', 'stage'); end if;
    return jsonb_build_object('extra', x || jsonb_build_object('shoeStep', v_step));
  end if;

  if what = 'bok' then -- board 복: the inked cells ("x,y") on the 15 × 11 grid must be 福
    if d & 512 <> 0 or d & need[10] <> need[10] or not coalesce((x ->> 'lit')::boolean, false)
       or coalesce((x -> 'used' ->> 'bok')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    if jsonb_typeof(arg -> 'cells') is distinct from 'array' or jsonb_array_length(arg -> 'cells') > 165 then return jsonb_build_object('status', 'bad'); end if;
    v_now := (extract(epoch from now()) * 1000)::bigint;
    if v_now < coalesce((x ->> 'boardUntil')::bigint, 0) then
      return jsonb_build_object('status', 'wait', 'wait_ms', (x ->> 'boardUntil')::bigint - v_now);
    end if;
    -- 福 in its real proportions; the two side strokes (columns 1 and 5) may sit anywhere in rows 4…8:
    -- two cells, one above the other (Yozi 2026-12-18). Everything else must match exactly.
    select string_agg(c, ';' order by c collate "C") filter (where c !~ '^(1|5),[4-8]$'),
           array_agg(right(c, 1)::int order by c) filter (where c ~ '^1,[4-8]$'),
           array_agg(right(c, 1)::int order by c) filter (where c ~ '^5,[4-8]$')
      into v_cards, v_side1, v_side5
      from (select distinct c from jsonb_array_elements_text(arg -> 'cells') c) t;
    if v_cards = '0,2;1,2;10,0;10,10;10,2;10,4;10,6;10,8;11,0;11,10;11,2;11,4;11,6;11,7;11,8;11,9;12,0;12,10;12,2;12,4;12,6;12,8;13,0;13,10;13,2;13,3;13,4;13,6;13,8;14,0;14,10;14,6;14,7;14,8;14,9;2,0;2,2;3,0;3,10;3,2;3,3;3,4;3,5;3,6;3,7;3,8;3,9;4,0;4,2;5,2;6,2;8,0;8,10;8,6;8,7;8,8;8,9;9,0;9,10;9,2;9,3;9,4;9,6;9,8'
       and coalesce(array_length(v_side1, 1), 0) = 2 and v_side1[2] = v_side1[1] + 1
       and coalesce(array_length(v_side5, 1), 0) = 2 and v_side5[2] = v_side5[1] + 1 then
      return jsonb_build_object('extra', jsonb_set(x, array['used'], coalesce(x -> 'used', '{}'::jsonb) || '{"bok": true}'::jsonb), 'got', true);
    end if;
    return jsonb_build_object('right', false, 'wrong', true, 'wait_ms', 20000, 'extra', x || jsonb_build_object('boardUntil', v_now + 20000));
  end if;

  if what = 'name' then
    if d & 256 <> 0 or d & need[9] <> need[9] or not coalesce((x -> 'used' ->> 'hwa')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    if public.escape_shaman_name(arg -> 'blocks') = p -> 'ans' ->> 8 then return jsonb_build_object('right', true, 'set_done', 256); end if;
    return jsonb_build_object('right', false, 'wrong', true);
  end if;

  if what = 'candles' then
    if d & 512 <> 0 or d & need[10] <> need[10] then return jsonb_build_object('status', 'stage'); end if;
    if public.escape_shaman_list(arg -> 'order') = public.escape_shaman_list(p -> 'ans' -> 9) then
      return jsonb_build_object('right', true, 'extra', x || '{"lit": true}'::jsonb);
    end if;
    return jsonb_build_object('right', false, 'wrong', true, 'extra', x || jsonb_build_object('lit', false, 'shoeStep', v_step));
  end if;

  if what = 'stand' then   -- on the circle in the yard: the paper burns, the gate opens
    if d & 512 <> 0 or d & need[10] <> need[10] or not coalesce((x ->> 'lit')::boolean, false)
       or not coalesce((x -> 'used' ->> 'bok')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    return jsonb_build_object('open', true, 'set_done', 512);
  end if;

  return jsonb_build_object('status', 'bad');
end $$;
revoke all on function public.escape_act_shaman(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
