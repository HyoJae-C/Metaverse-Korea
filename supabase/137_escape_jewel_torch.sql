-- 137: 「서울의 달」 (the jewel room, 129): the hanging tiger's torch
-- (Yozi 2026-12-13: "easier, but a fun thing to do together").
--   - A new move 'shine' (the tiger, on the rope): the beams through the
--     tiger's cell and the four next to it are marked as found (extra.lit).
--   - The magpies' plan gives a found beam its height.
-- Changes only two functions of the jewel room (the same text as in 129 now).
-- Run once, after 136. Safe before or after the game's update: an old screen
-- never sends 'shine', and a new screen on the old server only lacks the
-- torch. Supabase → SQL Editor → paste → Run. Safe to run again.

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
