-- How many may play one room together: escape_room_defs.max_team (null: four, as before).
-- 「범인은 나」 (double): two (Yozi 2027-01-01).
-- The same escape_join as 126, but for that one line.
-- Run once, after 270: Supabase → SQL Editor → paste → Run. Safe to run again.
-- To change it: update public.escape_room_defs set max_team = null where room = 'double';

alter table public.escape_room_defs add column if not exists max_team int;
update public.escape_room_defs set max_team = 2 where room = 'double';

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
  if (select count(*) from public.escape_members where run_id = p_run) >= coalesce((public.escape_def(r.room)).max_team, 4) then return jsonb_build_object('status', 'full'); end if;
  insert into public.escape_members (run_id, user_id) values (p_run, uid);
  return jsonb_build_object('status', 'ok', 'run', p_run);
end $$;

notify pgrst, 'reload schema';
