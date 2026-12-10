-- 117: escape room, things from the bag are used (Yozi 2026-12-10).
-- The key no longer opens the workshop door by being found: the team walks to
-- the door and uses it (escape_use). The game is also told how many digits
-- each number lock takes, so the lock can show exactly that many places.
-- Run once, after 116: Supabase → SQL Editor → paste → Run. Safe to run again.
-- (Running 116 again puts the old escape_view back: run this file after it again.)

alter table public.escape_runs add column if not exists unlocked boolean not null default false;

-- Use something from the bag. → { status: 'ok', used } or signin, gone, bad,
-- stage (the key is not found yet).
create or replace function public.escape_use(p_run uuid, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
begin
  if p_item is distinct from 'key' then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.done & 4 = 0 then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  update public.escape_runs set unlocked = true where id = p_run;
  return jsonb_build_object('status', 'ok', 'used', true, 'done', r.done);
end $$;
revoke all on function public.escape_use(uuid, text) from public, anon;
grant execute on function public.escape_use(uuid, text) to authenticated;

-- A team as its member sees it: now with the door's lock and the locks' lengths.
create or replace function public.escape_view(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  s public.escape_settings;
  c public.escape_clears;
  v_in boolean;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  select * into s from public.escape_settings where id = 1;
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing';
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', r.n, 'done', r.done, 'unlocked', r.unlocked,
    'lens', case when v_in then (select jsonb_agg(case when k in (2, 7) then null else length(r.puz -> 'ans' ->> k) end order by k) from generate_series(0, 9) k) else null end, 'step', r.step, 'tries', r.tries,
    'hints', r.hints, 'hint_max', s.hints, 'hint_lv', to_jsonb(r.hint_lv),
    'ends_at', (extract(epoch from r.ends_at) * 1000)::bigint,
    'wait_ms', greatest(0, (extract(epoch from r.wait_until - now()) * 1000)::int),
    'levers', jsonb_build_array(
      r.lever_at[1] is not null and r.lever_at[1] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0),
      r.lever_at[2] is not null and r.lever_at[2] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0)),
    'clue', case when v_in then public.escape_clue(r, m.idx) else null end,
    -- (a puzzle's third hint is its answer)
    'reveal', case when v_in then (select coalesce(jsonb_object_agg(k::text, case when k = 7 then r.puz -> 'manual' else r.puz -> 'ans' -> k end), '{}'::jsonb)
                                   from generate_series(0, 9) k where r.hint_lv[k + 1] >= 3) else null end,
    'result', case when c.id is not null then jsonb_build_object('ms', c.ms, 'stars', c.stars, 'hints', c.hints, 'team', c.team, 'tries', r.tries,
      'first', not exists (select 1 from public.escape_clears o where o.user_id = uid and o.room = r.room and o.id < c.id)) else null end);
end $$;
revoke all on function public.escape_view(public.escape_runs, uuid) from public, anon, authenticated;
