-- 130: the Hongdae escape room plays the same for a team as for one player
-- (Yozi 2026-12-12, after playing Seongsu with a friend: "take out the
-- doing-together"). Everyone in the team sees and hears every clue; whoever
-- has the walkman or the in-ear on can still play the keys and the drums;
-- the last chord is the solo one (all four places within 8 s, by anyone).
-- Run after 122. Safe to run again. Runs already going keep their moves.
-- Matches src/core/escape-hongdae-rules.js (cluesFor and act with n = 1).

-- What member `me` sees (the same as cluesFor in escape-hongdae-rules.js).
create or replace function public.escape_clue_hongdae(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := 1; -- (a team plays it as one player does)
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  hold jsonb := coalesce(x -> 'hold', '{}'::jsonb);
  a jsonb;
  o jsonb;
  w int; e int;
begin
  me := 0; away := '{}'; -- (everyone is shown member 0's view of one player: all of it)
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
  n int := 1; -- (a team plays it as one player does)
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
