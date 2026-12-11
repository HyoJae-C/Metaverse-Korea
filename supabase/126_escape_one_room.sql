-- 126: one game at a time, and each room sees only its own (Yozi 2026-12-11:
-- "I left Hongdae mid-game, went to the Seongsu room, and the clock was still
-- running and I was let in").
--   - escape_state(room) gave back my live game of ANY room, so another
--     room's desk showed (and played) it. Now only a game of that room.
--   - Making or joining a team in one room gives up my live game in any
--     other room (as escape_leave: I am out; the team plays on; the last one
--     out ends it). In the same room it is still 'busy'.
-- The game's own part of the fix: leaving the shop mid-game gives up.
-- Run once, after 120: Supabase → SQL Editor → paste → Run. Safe to run again.

create or replace function public.escape_drop_others(p_room text) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_id uuid;
begin
  for v_id in select x.id from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
              where x.status in ('lobby', 'playing') and x.room <> p_room loop
    perform public.escape_leave(v_id);
  end loop;
end $$;
revoke all on function public.escape_drop_others(text) from public, anon, authenticated;

create or replace function public.escape_state(p_room text, p_run uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.escape_settings;
  r public.escape_runs;
  d public.escape_room_defs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  d := public.escape_def(p_room);
  if p_run is not null then
    select x.* into r from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid where x.id = p_run and x.room = p_room;
  end if;
  if r.id is null then
    select x.* into r from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
      where x.status in ('lobby', 'playing') and x.room = p_room order by x.created_at desc limit 1;
  end if;
  if r.id is not null then
    update public.escape_members set seen_at = now() where run_id = r.id and user_id = uid;
  end if;
  return jsonb_build_object('status', 'ok',
    'open', public.escape_is_open(p_room),
    'op', public.am_operator(), 'fee', d.fee, 'mins', d.mins, 'mins_solo', d.mins_solo,
    'now', (extract(epoch from now()) * 1000)::bigint,
    'cleared', exists (select 1 from public.escape_clears c where c.user_id = uid and c.room = p_room),
    'best_ms', (select min(c.ms) from public.escape_clears c where c.user_id = uid and c.room = p_room),
    'lobbies', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'leader', coalesce(pn.name, '?'),
        'n', (select count(*) from public.escape_members m where m.run_id = x.id)) order by x.created_at), '[]'::jsonb)
      from public.escape_runs x left join public.player_names pn on pn.user_id = x.leader
      where x.room = p_room and x.status = 'lobby'),
    'run', case when r.id is not null then public.escape_view(r, uid) else null end);
end $$;
revoke all on function public.escape_state(text, uuid) from public, anon;
grant execute on function public.escape_state(text, uuid) to authenticated;

create or replace function public.escape_open(p_room text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_room is null or p_room !~ '^[a-z]{2,16}$' then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  if not public.escape_is_open(p_room) then return jsonb_build_object('status', 'closed'); end if;
  perform pg_advisory_xact_lock(hashtext('escape:' || uid::text));
  perform public.escape_drop_others(p_room);
  if exists (select 1 from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
             where x.status in ('lobby', 'playing')) then
    return jsonb_build_object('status', 'busy');
  end if;
  insert into public.escape_runs (room, leader) values (p_room, uid) returning id into v_id;
  insert into public.escape_members (run_id, user_id) values (v_id, uid);
  return jsonb_build_object('status', 'ok', 'run', v_id);
end $$;
revoke all on function public.escape_open(text) from public, anon;
grant execute on function public.escape_open(text) to authenticated;

create or replace function public.escape_join(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  perform pg_advisory_xact_lock(hashtext('escape:' || uid::text));
  select * into r from public.escape_runs where id = p_run for update;
  if not found or r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if not public.escape_is_open(r.room) then return jsonb_build_object('status', 'closed'); end if;
  perform public.escape_drop_others(r.room);
  if exists (select 1 from public.escape_members where run_id = p_run and user_id = uid) then
    return jsonb_build_object('status', 'ok', 'run', p_run);
  end if;
  if exists (select 1 from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
             where x.status in ('lobby', 'playing')) then
    return jsonb_build_object('status', 'busy');
  end if;
  if (select count(*) from public.escape_members where run_id = p_run) >= 4 then return jsonb_build_object('status', 'full'); end if;
  insert into public.escape_members (run_id, user_id) values (p_run, uid);
  return jsonb_build_object('status', 'ok', 'run', p_run);
end $$;
revoke all on function public.escape_join(uuid) from public, anon;
grant execute on function public.escape_join(uuid) to authenticated;

notify pgrst, 'reload schema';
