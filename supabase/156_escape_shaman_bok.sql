-- 156: 「신당의 밤」 (shaman) board 복 is picture cards now, like the other three boards
-- (Yozi 2026-12-18): two of sixteen, a magpie on a branch shaped like 礻 + a man with a
-- full belly (畐 "full"). Only escape_act_shaman changes (124 and 133 hold the same).
--
-- Run it right after the PR's merge, while no game is on: the old screen sends the grid's
-- cells and the new one two cards, so screen and server must change together.
-- Supabase → SQL Editor → paste → Run. Safe to run again.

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

  if what = 'bok' then -- board 복: two picture cards, a magpie on a 礻-shaped branch + a man with a full belly (畐)
    if d & 512 <> 0 or d & need[10] <> need[10] or not coalesce((x ->> 'lit')::boolean, false)
       or coalesce((x -> 'used' ->> 'bok')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    if jsonb_typeof(arg -> 'cards') is distinct from 'array' or jsonb_array_length(arg -> 'cards') <> 2 then return jsonb_build_object('status', 'bad'); end if;
    v_now := (extract(epoch from now()) * 1000)::bigint;
    if v_now < coalesce((x ->> 'boardUntil')::bigint, 0) then
      return jsonb_build_object('status', 'wait', 'wait_ms', (x ->> 'boardUntil')::bigint - v_now);
    end if;
    select string_agg(c, ',' order by c collate "C") into v_cards from (select distinct c from jsonb_array_elements_text(arg -> 'cards') c) t;
    if v_cards = 'full,magpie' then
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
