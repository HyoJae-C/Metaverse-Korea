-- 128: a team that lost a member can still finish (found 2026-12-12 by the
-- check before opening the four new rooms). The rooms of 120 counted the
-- team as it started (escape_runs.n): when one of two gave up or dropped
-- out, every "do it together" puzzle still waited for two people, and the
-- one left could not finish. Now the rooms count those still here: not
-- given up, and heard from within away_ms (the same rule the first room's
-- levers always used). Alone, a room gives its way for one.
--   - escape_act, escape_try_room: the room's function gets n = those here.
--   - escape_view_room: 'n' (and a clue's own 'n') is those here while
--     playing, so the screens change with it. Clues are dealt as before
--     (by the team as it started; an absent member's are shown to all).
--   - escape_together: a spot per member ("everyone stands on the circle")
--     asks only those here.
-- The first room (press) is not changed. No room's own file is changed.
-- Run once, after 127 (or 126): Supabase → SQL Editor → paste → Run. Safe to
-- run again.

-- The numbers (idx) of the members still here; `uid` (who is asking) always counts.
create or replace function public.escape_here(r public.escape_runs, uid uuid) returns int[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(m.idx::int order by m.idx), '{}') from public.escape_members m, public.escape_settings s
    where s.id = 1 and m.run_id = r.id and m.idx is not null and m.paid_op is not null and not m.quit
      and (m.user_id = uid or m.seen_at >= now() - make_interval(secs => s.away_ms / 1000.0));
$$;
revoke all on function public.escape_here(public.escape_runs, uuid) from public, anon, authenticated;

create or replace function public.escape_act(p_run uuid, p_what text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  j jsonb;
  v_me int;
  v_set int;
  v_pen int;
  v_lock int;
  v_here int[];
begin
  if p_what is null or length(p_what) > 32 or pg_column_size(coalesce(p_arg, '{}'::jsonb)) > 2000 then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  d := public.escape_def(r.room);
  if d.room is null or r.room = 'press'
     or to_regprocedure('public.escape_act_' || r.room || '(public.escape_runs,integer,text,jsonb)') is null then
    return jsonb_build_object('status', 'bad');
  end if;
  select idx into v_me from public.escape_members where run_id = p_run and user_id = auth.uid();
  -- (128) the room counts those still here, not those who started
  v_here := public.escape_here(r, auth.uid());
  r.n := greatest(1, cardinality(v_here));
  perform set_config('escape.here', array_to_string(v_here, ','), true);
  execute format('select public.%I($1, $2, $3, $4)', 'escape_act_' || r.room) into j using r, v_me, p_what, coalesce(p_arg, '{}'::jsonb);
  if j is null then return jsonb_build_object('status', 'bad'); end if;
  if coalesce(j ->> 'status', 'ok') <> 'ok' then return (j - 'extra' - 'set_done') || jsonb_build_object('done', r.done); end if;
  v_set := coalesce((j ->> 'set_done')::int, 0) & ((1 << d.puzzles) - 1);
  v_pen := greatest(0, least(coalesce((j ->> 'penalty_ms')::int, 0), 600000));
  v_lock := greatest(0, least(coalesce((j ->> 'lock_ms')::int, 0), 600000));
  update public.escape_runs set done = done | v_set, extra = coalesce(j -> 'extra', extra),
    tries = tries + case when coalesce((j ->> 'wrong')::boolean, false) then 1 else 0 end,
    ends_at = ends_at - make_interval(secs => v_pen / 1000.0),
    wait_until = case when v_lock > 0 then now() + make_interval(secs => v_lock / 1000.0) else wait_until end
    where id = p_run returning done into r.done;
  if r.done = (1 << d.puzzles) - 1 then perform public.escape_finish(p_run); end if;
  return (j - 'extra' - 'set_done') || jsonb_build_object('status', 'ok', 'done', r.done);
end $$;
revoke all on function public.escape_act(uuid, text, jsonb) from public, anon;
grant execute on function public.escape_act(uuid, text, jsonb) to authenticated;

create or replace function public.escape_try_room(p_run uuid, p_k int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  j jsonb;
  v_right boolean;
  v_wait int;
  v_pen int := 0;
  v_need int;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  d := public.escape_def(r.room);
  r.n := greatest(1, cardinality(public.escape_here(r, auth.uid()))); -- (128)
  if d.room is null or p_k is null or not (p_k = any (d.locks)) or p_answer is null or length(p_answer) > 64 then return jsonb_build_object('status', 'bad'); end if;
  v_need := d.need[p_k + 1];
  if (r.done >> p_k) & 1 = 1 or r.done & v_need <> v_need then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  if r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  if to_regprocedure('public.escape_check_' || r.room || '(public.escape_runs,integer,text)') is not null then
    execute format('select public.%I($1, $2, $3)', 'escape_check_' || r.room) into j using r, p_k, p_answer;
    v_right := coalesce((j ->> 'right')::boolean, false);
  else
    v_right := p_answer = (r.puz -> 'ans' ->> p_k);
  end if;
  if v_right then
    update public.escape_runs set done = done | (1 << p_k), wait_until = null, extra = coalesce(j -> 'extra', extra) where id = p_run returning done into r.done;
    if r.done = (1 << d.puzzles) - 1 then perform public.escape_finish(p_run); end if;
    return jsonb_build_object('status', 'ok', 'right', true, 'done', r.done);
  end if;
  select case when (r.tries + 1) % 5 = 0 then greatest(wait_ms, 10000) else wait_ms end into v_wait from public.escape_settings where id = 1;
  v_wait := greatest(v_wait, least(coalesce((j ->> 'lock_ms')::int, 0), 600000));
  v_pen := greatest(0, least(coalesce((j ->> 'penalty_ms')::int, 0), 600000));
  update public.escape_runs set tries = tries + 1, wait_until = now() + make_interval(secs => v_wait / 1000.0),
    ends_at = ends_at - make_interval(secs => v_pen / 1000.0), extra = coalesce(j -> 'extra', extra) where id = p_run;
  return jsonb_build_object('status', 'ok', 'right', false, 'done', r.done, 'wait_ms', v_wait, 'penalty_ms', v_pen);
end $$;
revoke all on function public.escape_try_room(uuid, int, text) from public, anon, authenticated;

create or replace function public.escape_view_room(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  d public.escape_room_defs;
  c public.escape_clears;
  v_in boolean;
  v_clue jsonb;
  v_n int := r.n;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  d := public.escape_def(r.room);
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing' and d.room is not null;
  if v_in then
    execute format('select public.%I($1, $2, $3)', 'escape_clue_' || r.room) into v_clue using r, m.idx::int, public.escape_away(r);
    -- (128) how many are still here: what the room's screens go by (alone → the room's way for one)
    v_n := greatest(1, cardinality(public.escape_here(r, uid)));
    if v_clue ? 'n' then v_clue := v_clue || jsonb_build_object('n', v_n); end if;
  end if;
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', v_n, 'done', r.done, 'tries', r.tries,
    'lens', case when v_in then (select jsonb_agg(case when k = any (d.locks) and jsonb_typeof(r.puz -> 'ans' -> k) = 'string' then length(r.puz -> 'ans' ->> k) else null end order by k)
                                 from generate_series(0, d.puzzles - 1) k) else null end,
    'hints', r.hints, 'hint_max', d.hints, 'hint_lv', to_jsonb(r.hint_lv),
    'ends_at', (extract(epoch from r.ends_at) * 1000)::bigint,
    'wait_ms', greatest(0, (extract(epoch from r.wait_until - now()) * 1000)::int),
    'clue', v_clue,
    -- (a puzzle's third hint is its answer: puz.reveal[k] if the room wrote one, else puz.ans[k])
    'reveal', case when v_in then (select coalesce(jsonb_object_agg(k::text, coalesce(nullif(r.puz -> 'reveal' -> k, 'null'::jsonb), r.puz -> 'ans' -> k)), '{}'::jsonb)
                                   from generate_series(0, d.puzzles - 1) k where coalesce(r.hint_lv[k + 1], 0) >= 3) else null end,
    'result', case when c.id is not null then jsonb_build_object('ms', c.ms, 'stars', c.stars, 'hints', c.hints, 'team', c.team, 'tries', r.tries,
      'first', not exists (select 1 from public.escape_clears o where o.user_id = uid and o.room = r.room and o.id < c.id)) else null end);
end $$;
revoke all on function public.escape_view_room(public.escape_runs, uuid) from public, anon, authenticated;

-- Presses that must come close together (120). New: when every member has a
-- spot of their own (p_spot = p_me, p_spots = p_n), it also opens once each
-- member still here (escape_act tells who: escape.here) pressed their own.
create or replace function public.escape_together(p_extra jsonb, p_key text, p_spot int, p_me int, p_n int, p_spots int, p_team_ms int, p_solo_ms int) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  a jsonb := coalesce(p_extra -> p_key, '{}'::jsonb) || jsonb_build_object(p_spot::text, jsonb_build_object('at', v_now, 'by', p_me));
  v_ms int := case when p_n <= 1 then p_solo_ms else p_team_ms end;
  v_open boolean;
  v_here int[] := string_to_array(nullif(current_setting('escape.here', true), ''), ',')::int[];
begin
  select count(*) = p_spots and (p_n <= 1 or count(distinct e.value ->> 'by') = least(p_spots, p_n)) into v_open
    from jsonb_each(a) e where (e.value ->> 'at')::bigint >= v_now - v_ms and e.key::int between 0 and p_spots - 1;
  if not v_open and p_spot = p_me and p_spots = p_n and v_here is not null and p_me = any (v_here) then
    select count(*) = cardinality(v_here) into v_open
      from jsonb_each(a) e where (e.value ->> 'at')::bigint >= v_now - v_ms and e.key::int = any (v_here) and e.value ->> 'by' = e.key;
  end if;
  return jsonb_build_object('extra', jsonb_set(coalesce(p_extra, '{}'::jsonb), array[p_key], a), 'open', v_open, 'ms', v_ms);
end $$;
revoke all on function public.escape_together(jsonb, text, int, int, int, int, int, int) from public, anon, authenticated;

notify pgrst, 'reload schema';
