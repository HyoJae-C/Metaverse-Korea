-- The Gangnam gallery escape room ("the night before the auction"): no
-- seconds to beat on the two dials, the rack's two handles and the crate
-- (Yozi 2026-12-12: "no time limits"). A pressed side stays pressed until
-- the other is pressed too. The same escape_act_gangnam as
-- 123_escape_gangnam.sql, with the three windows of 3 s / 15 s made a day.
-- Run after 132 (any order with 130, 131, 133). Safe to run again.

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
