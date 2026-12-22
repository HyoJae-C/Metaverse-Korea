-- 132: nothing in an escape room needs two people any more (Yozi 2026-12-12,
-- after playing Seongsu as two: "just take the do-it-together things out",
-- and yes to the same for Euljiro, Hongdae, Gangnam and the shrine). A team
-- now plays every room the way one player does:
--   - every member sees every piece of every clue (nothing is dealt out);
--   - what took two hands close together (levers, lifting, standing on the
--     circle, the chord) is done the room's way for one, by anyone.
-- Done in the frame, so no room's own SQL changes: the rooms' functions are
-- told the team is one (r.n = 1). A team room (escape_room_defs.min_team >= 2,
-- the jewel room of 129) is left as it was. Teams still share one game, one
-- clock, the bag and the record.
-- Run once, after 129 (and 128): Supabase → SQL Editor → paste → Run. Safe to
-- run again.

alter table public.escape_room_defs add column if not exists min_team int not null default 1 check (min_team between 1 and 4);

-- The rooms of 120.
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
  -- (128) a team room counts those still here, not those who started;
  -- (132) any other room is played the way one plays it alone
  if coalesce(d.min_team, 1) >= 2 then
    v_here := public.escape_here(r, auth.uid());
    r.n := greatest(1, cardinality(v_here));
  else
    v_here := array[v_me];
    r.n := 1;
  end if;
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
  r.n := case when coalesce(d.min_team, 1) >= 2 then greatest(1, cardinality(public.escape_here(r, auth.uid()))) else 1 end; -- (128, 132)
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
  rr public.escape_runs := r;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  d := public.escape_def(r.room);
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing' and d.room is not null;
  if v_in then
    if coalesce(d.min_team, 1) >= 2 then
      execute format('select public.%I($1, $2, $3)', 'escape_clue_' || r.room) into v_clue using r, m.idx::int, public.escape_away(r);
      -- (128) how many are still here: what the room's screens go by
      v_n := greatest(1, cardinality(public.escape_here(r, uid)));
    else
      -- (132) the way for one: the room is told the team is one, and that member 0 is away, which
      -- shows every piece of every clue to whoever asks (escape_deal, and the rooms' own rules of the same shape)
      rr.n := 1;
      execute format('select public.%I($1, $2, $3)', 'escape_clue_' || r.room) into v_clue using rr, m.idx::int, array[0];
      v_n := 1;
    end if;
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

-- The first room (116).
create or replace function public.escape_clue(r public.escape_runs, p_me int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  away int[];
  v_ms int;
  n int := 1; -- (132) every member sees every piece
  p jsonb := r.puz;
  d int := r.done;
  st jsonb := '{}'::jsonb;
  o jsonb;
begin
  if r.status <> 'playing' or p is null then return null; end if;
  away := array[0];
  o := jsonb_build_object('plate', public.escape_deal(p -> 'plate', n, p_me, away));
  if d & 1 > 0 then
    o := o || jsonb_build_object('pages', jsonb_build_object('n', p -> 'pagesN', 'rows', public.escape_deal(p -> 'rows', n, p_me, away)));
    st := st || jsonb_build_object('in', p -> 'stamps' -> 0);
  end if;
  if d & 2 > 0 then
    o := o || jsonb_build_object('memo', p -> 'memo');
    st := st || jsonb_build_object('set', p -> 'stamps' -> 1);
  end if;
  if d & 4 > 0 then
    o := o || jsonb_build_object(
      'order', case when p_me = 0 or 0 = any (away) then p -> 'order' end,
      'proof', case when p_me = 1 % n or (1 % n) = any (away) then p -> 'proof' end,
      'tins', public.escape_deal(p -> 'tins', n, p_me, away),
      'seq', case when p_me = n - 1 or (n - 1) = any (away) then p -> 'seq' end,
      'word', case when p_me = 0 or 0 = any (away) then p -> 'word' end,
      'tiles', p -> 'tiles',
      'found', to_jsonb(r.found),
      'slip', jsonb_build_object(
        'no', (select jsonb_agg(case when (p -> 'hide' ->> i) = any (r.found) then to_jsonb(substr(p -> 'ans' ->> 6, i + 1, 1)) else 'null'::jsonb end order by i) from generate_series(0, 2) i),
        'qty', case when (p -> 'hide' ->> 3) = any (r.found) then p -> 'order' -> 0 end,
        'size', case when (p -> 'hide' ->> 4) = any (r.found) then p -> 'order' -> 1 end));
  end if;
  if d & 8 > 0 then
    o := o || jsonb_build_object('manual', p -> 'manual');
    st := st || jsonb_build_object('proof', p -> 'stamps' -> 2);
  end if;
  if d & 64 > 0 then
    o := o || jsonb_build_object('ledger', public.escape_deal(p -> 'ledger', n, p_me, away));
  end if;
  if d & 128 > 0 then st := st || jsonb_build_object('print', p -> 'stamps' -> 3); end if;
  return o || jsonb_build_object('stamps', st);
end $$;
revoke all on function public.escape_clue(public.escape_runs, int) from public, anon, authenticated;

create or replace function public.escape_lever(p_run uuid, p_i int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g record;
  r public.escape_runs;
  s public.escape_settings;
  v_here int;
  v_ms int;
  v_open boolean;
begin
  if p_i is null or p_i not in (0, 1) then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.step < 3 or r.done & 128 > 0 then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  select * into s from public.escape_settings where id = 1;
  r.lever_at[p_i + 1] := now();
  r.lever_by[p_i + 1] := uid;
  v_here := 1; -- (132) the way for one: anyone pulls both, inside solo_lever_ms
  v_ms := case when v_here >= 2 then s.lever_ms else s.solo_lever_ms end;
  v_open := r.lever_at[1] is not null and r.lever_at[2] is not null
    and abs(extract(epoch from r.lever_at[1] - r.lever_at[2])) * 1000 <= v_ms
    and (v_here < 2 or r.lever_by[1] <> r.lever_by[2]);
  if v_open then r.done := r.done | 128; end if;
  update public.escape_runs set lever_at = r.lever_at, lever_by = r.lever_by, done = r.done where id = p_run;
  return jsonb_build_object('status', 'ok', 'open', v_open, 'done', r.done, 'ms', v_ms, 'two', v_here >= 2);
end $$;
revoke all on function public.escape_lever(uuid, int) from public, anon;
grant execute on function public.escape_lever(uuid, int) to authenticated;

notify pgrst, 'reload schema';
