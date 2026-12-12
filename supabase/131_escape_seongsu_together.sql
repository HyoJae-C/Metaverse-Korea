-- 131: Seongsu 「Pop-up Eve」, a team plays it as one player does (Yozi 2026-12-12:
-- "remove what only I or only a friend can see; everyone sees it", "no
-- doing things together in Seongsu"):
--   * every member sees every clue (no dealing out; the three digits to all),
--   * the top boxes come down by the hand truck only (no lifting together),
--   * one lever lights the sign, the shutter button raises the shutter
--     (no standing on the footprints).
-- Needs 121. Replaces two functions only; open / ops_only stay as they are.
-- (121 holds the same functions, for a fresh install.)

create or replace function public.escape_clue_seongsu(r public.escape_runs, me int, away int[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  n int := greatest(1, r.n);
  d int := r.done;
  o jsonb;
begin
  o := jsonb_build_object('n', n, 'decoy', p -> 'decoy', 'tags', p -> 'tags',
    'shelf', p -> 'shelf');
  if d & 1 = 1 then
    o := o || jsonb_build_object('register', coalesce((ex ->> 'register')::boolean, false));
    if coalesce((ex ->> 'register')::boolean, false) then o := o || jsonb_build_object('receipt', p -> 'receipt'); end if;
  end if;
  -- The coins can be found from the start (Yozi 2026-12-11).
  o := o || jsonb_build_object(
    'found', (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(coalesce(ex -> 'found', '[]')) e where p -> 'coins' @> jsonb_build_array(e)),
    'looked', coalesce(ex -> 'found', '[]'));
  if d & 2 = 2 then
    o := o || jsonb_build_object('pack', p -> 'pack',
      'order', p -> 'packShapes');
  end if;
  -- Everyone in a team sees the same clues (Yozi 2026-12-12).
  if d & 4 = 4 then o := o || jsonb_build_object('red', p -> 'red'); end if;
  if d & 8 = 8 then o := o || jsonb_build_object('green', p -> 'green'); end if;
  if d & 16 = 16 then o := o || jsonb_build_object('blue', p -> 'blue'); end if;
  if d & 32 = 32 then
    o := o || jsonb_build_object('slip', p -> 'target', 'boxes', p -> 'boxes',
      'truck', coalesce((ex ->> 'truck')::boolean, false), 'lifted', coalesce(ex -> 'lifted', '[]'), 'tried', coalesce(ex -> 'tried', '[]'));
  end if;
  if d & 64 = 64 then
    o := o || jsonb_build_object('wiring', p -> 'plugs', 'wired', coalesce((ex ->> 'wired')::boolean, false), 'box', p -> 'box');
  end if;
  if d & 128 = 128 then o := o || jsonb_build_object('placed', coalesce((ex ->> 'placed')::boolean, false)); end if;
  return o;
end $$;
revoke all on function public.escape_clue_seongsu(public.escape_runs, int, int[]) from public, anon, authenticated;

-- Every move that is not a number lock. → { status?, right?, wrong?, lock_ms?, set_done?, extra?, ... }
create or replace function public.escape_act_seongsu(r public.escape_runs, me int, what text, arg jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p jsonb := r.puz;
  ex jsonb := coalesce(r.extra, '{}');
  n int := greatest(1, r.n);
  d int := r.done;
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  stage jsonb := '{"status": "stage"}';
  wrong jsonb := '{"wrong": true, "right": false, "lock_ms": 3000}';
  v_i int;
  v_side int;
  t jsonb;
  v_on int;
begin
  -- (a guess too soon after a wrong one)
  if what in ('shelf', 'pack', 'box', 'wire') and r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  case what
  when 'shelf' then
    if d & 1 = 1 then return stage; end if;
    return case when arg -> 'order' = p -> 'shelf' then '{"right": true, "set_done": 1}'::jsonb else wrong end;
  when 'register' then
    if d & 1 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"register": true}');
  when 'pack' then
    if d & 4 = 4 or d & 2 = 0 then return stage; end if;
    return case when arg -> 'shapes' = p -> 'packShapes' then '{"right": true, "set_done": 4}'::jsonb else wrong end;
  when 'photo' then
    if d & 8 = 8 or d & 2 = 0 then return stage; end if;
    return '{"right": true, "set_done": 8}';
  when 'find' then
    if jsonb_typeof(arg -> 'prop') is distinct from 'string'
       or not '["mannequin", "fitting1", "fitting2", "plant", "bags", "lockers", "aprons"]'::jsonb @> jsonb_build_array(arg -> 'prop') then return stage; end if;
    return jsonb_build_object(
      'extra', case when coalesce(ex -> 'found', '[]') @> jsonb_build_array(arg -> 'prop') then ex
                    else jsonb_set(ex, '{found}', coalesce(ex -> 'found', '[]') || jsonb_build_array(arg -> 'prop')) end,
      'got', p -> 'coins' @> jsonb_build_array(arg -> 'prop'),
      'again', coalesce(ex -> 'found', '[]') @> jsonb_build_array(arg -> 'prop'));
  when 'gacha' then
    if d & 16 = 16 or d & 2 = 0 then return stage; end if;
    if not coalesce(ex -> 'found', '[]') @> (p -> 'coins') then
      return jsonb_build_object('status', 'stage', 'coins',
        (select count(*) from jsonb_array_elements(coalesce(ex -> 'found', '[]')) e where p -> 'coins' @> jsonb_build_array(e)));
    end if;
    return '{"right": true, "set_done": 16}';
  when 'truck' then
    if d & 32 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"truck": true}');
  when 'lift' then
    v_i := (arg ->> 'i')::int; v_side := (arg ->> 'side')::int;
    -- No lifting together any more (Yozi 2026-12-12): the hand truck, for a team too.
    return stage;
  when 'box' then
    v_i := (arg ->> 'i')::int;
    if d & 64 = 64 or d & 32 = 0 or v_i is null or v_i not between 0 and 11 then return stage; end if;
    if v_i < 4 and not coalesce((ex ->> 'truck')::boolean, false) and not coalesce(ex -> 'lifted', '[]') @> to_jsonb(array[v_i]) then
      return '{"status": "stage", "heavy": true}';
    end if;
    if v_i = (p ->> 'box')::int then return '{"right": true, "set_done": 64}'; end if;
    return (wrong || '{"lock_ms": 5000}') || jsonb_build_object('extra', jsonb_set(ex, '{tried}',
      case when coalesce(ex -> 'tried', '[]') @> to_jsonb(array[v_i]) then ex -> 'tried' else coalesce(ex -> 'tried', '[]') || to_jsonb(v_i) end));
  when 'wire' then
    if d & 128 = 128 or d & 64 = 0 then return stage; end if;
    return case when arg -> 'plugs' = p -> 'plugs' then jsonb_build_object('right', true, 'extra', ex || '{"wired": true}') else wrong end;
  when 'lever' then
    v_i := (arg ->> 'i')::int;
    if d & 128 = 128 or d & 64 = 0 or not coalesce((ex ->> 'wired')::boolean, false) or v_i is null or v_i not in (0, 1) then return stage; end if;
    return '{"open": true, "set_done": 128}'; -- (one lever, for a team too)
  when 'place' then
    if d & 64 = 0 then return stage; end if;
    return jsonb_build_object('extra', ex || '{"placed": true}');
  when 'feet' then
    return stage; -- (no standing together any more: the button)
  when 'shutter' then
    if d & 256 = 256 or d & 128 = 0 or not coalesce((ex ->> 'placed')::boolean, false) then return stage; end if;
    return '{"open": true, "set_done": 256}';
  else
    return null;
  end case;
end $$;
revoke all on function public.escape_act_seongsu(public.escape_runs, int, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
