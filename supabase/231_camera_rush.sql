-- Cameras: an operator's own roll is developed at once (Yozi 2026-12-24:
-- "운영자는 사진 바로 현상 버튼 있게 해줘"), for checking photos without the
-- day's wait. Run once in the Supabase dashboard: SQL Editor → New query →
-- paste → Run. Needs 005_operators.sql and 080_cameras.sql. Safe to run again.
--
-- camera_rush(roll) → 'ok', or 'signin', 'no' (not an operator), 'roll'
-- (not mine), 'none' (not handed in yet). Only the wait ends: the roll was
-- still bought, shot and paid for at the counter like anyone's, and it is
-- picked up with camera_pickup as usual. Who is an operator is the
-- operators table, which only the dashboard can change.
create or replace function public.camera_rush(p_roll uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  r public.camera_rolls;
begin
  if auth.uid() is null then return 'signin'; end if;
  if not exists (select 1 from public.operators o where o.user_id = auth.uid()) then return 'no'; end if;
  select * into r from public.camera_rolls where id = p_roll and user_id = auth.uid() for update;
  if not found then return 'roll'; end if;
  if r.dev_op is null then return 'none'; end if;
  if r.ready_at is null or r.ready_at > now() then
    update public.camera_rolls set ready_at = now() where id = r.id;
  end if;
  return 'ok';
end $$;
revoke all on function public.camera_rush(uuid) from public, anon;
grant execute on function public.camera_rush(uuid) to authenticated;
