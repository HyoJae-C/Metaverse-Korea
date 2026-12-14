-- 130: the Hongdae room's last chord has no time limit (2026-12-12).
-- A player struck all four places in about 12 s and the 8 s window never let
-- the curtain up; Yozi: "no second limits". Now each of the four places
-- struck once after the score opens it, in any order, any time in the game,
-- alone or in a team (the team's two-in-1.5-s chord is gone too).
-- Run after 122 (and 132 if it is in). Safe to run again.
-- Matches act('chord') in src/core/escape-hongdae-rules.js (SOLO_CHORD_MS).

-- Every move but the two number locks (the same as act in escape-hongdae-rules.js).
create or replace function public.escape_act_hongdae(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := 1; -- (a team plays it as one player does; 132 also passes n = 1)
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
    -- Each place once, any order, no time limit (an hour is past any game).
    t := escape_together(x, 'chord', (arg ->> 'part')::int, 0, 1, 4, 0, 3600000);
    return jsonb_build_object('status', 'ok', 'extra', t -> 'extra', 'open', t -> 'open', 'set_done', case when (t ->> 'open')::boolean then 512 else 0 end);
  end if;
  return '{"status": "bad"}';
end $$;
revoke all on function public.escape_act_hongdae(public.escape_runs, int, text, jsonb) from public, anon, authenticated;
