-- The Gangnam gallery escape room ("the night before the auction"): a team
-- now plays exactly as one player alone does (Yozi 2026-12-12). No clue is
-- dealt out between members and no move needs a second person: the two
-- dials, the two rack handles and the crate take either hand within 15 s.
-- The same two functions as 123_escape_gangnam.sql, with n fixed at 1.
-- Run after 129 (any order with 130-133). Safe to run again.

create or replace function public.escape_clue_gangnam(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  n int := 1; -- (Yozi 2026-12-12: a team plays as one alone does: nothing dealt out, no move for two)
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  m0 boolean := 0 % n = 0 or 0 % n = any (away);
  m1 boolean := 1 % n = 0 or 1 % n = any (away);
  m2 boolean := 2 % n = 0 or 2 % n = any (away);
  real jsonb;
  turns jsonb;
  o jsonb;
begin
  select e into real from jsonb_array_elements(p -> 'paintings') e where (e ->> 'real')::boolean;
  o := jsonb_build_object(
    'frames', p -> 'frames',
    'notes', public.escape_deal(p -> 'notes', n, 0, away),
    'crates', case when m0 then (select jsonb_agg(e - 'real' order by k) from jsonb_array_elements(p -> 'crates') with ordinality q (e, k)) else 'null'::jsonb end,
    'star', case when m1 then p -> 'star' else 'null'::jsonb end,
    'hum', case when m2 then p -> 'hum' else 'null'::jsonb end,
    'strips', case when d & 4 <> 0 then 'null'::jsonb else p -> 'strips' end,
    'badges', public.escape_deal((select jsonb_agg(e - 'forger' order by k) from jsonb_array_elements(p -> 'badges') with ordinality q (e, k)), n, 0, away),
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
    o := o || jsonb_build_object('cards', (select jsonb_agg(case when ((k - 1) % n)::int = 0 or ((k - 1) % n)::int = any (away) then e - 'won' else jsonb_build_object('id', e -> 'id') end order by k)
                                          from jsonb_array_elements(p -> 'cards') with ordinality q (e, k)));
  end if;
  if d & 128 <> 0 then o := o || jsonb_build_object('hands', p -> 'hands'); end if;
  return o;
end $$;

create or replace function public.escape_act_gangnam(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  x jsonb := coalesce(r.extra, '{}'::jsonb);
  d int := r.done;
  n int := 1; -- (Yozi 2026-12-12: a team plays as one alone does: nothing dealt out, no move for two)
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
    t := public.escape_together(x, 'p1', spot, me, n, 2, 3000, 15000);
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
    t := public.escape_together(x, 'p6', spot, me, n, 2, 3000, 15000);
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
    t := public.escape_together(x, 'p10', spot, me, n, 2, 3000, 15000);
    return jsonb_build_object('extra', (t -> 'extra') || jsonb_build_object('onStage', coalesce((x ->> 'onStage')::boolean, false) or (t ->> 'open')::boolean), 'open', t -> 'open');
  when 'strike' then
    if not coalesce((x ->> 'onStage')::boolean, false) then return jsonb_build_object('status', 'stage'); end if;
    strikes := coalesce((x ->> 'strikes')::int, 0) + 1;
    return jsonb_build_object('extra', x || jsonb_build_object('strikes', strikes), 'strikes', strikes, 'set_done', case when strikes >= 3 then 1024 else 0 end);
  end case;
  return jsonb_build_object('status', 'bad');
end $$;
