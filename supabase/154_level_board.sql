-- The level ranking on the 🏆 weekly ranking board (Yozi 2026-12-18: "레벨도
-- 주간 랭킹에서 보여 주는 건 어때?"). Levels are not weekly, so this board
-- never resets and gives no weekly title: the ten highest levels (more XP
-- first within a level, then whoever got there first) and my own place.
-- Operators are left out, as on the other boards. Only levels and names leave
-- the server, never XP numbers. Needs 150_player_level.sql. Safe to run again.
--
--   level_board()  → { status, top: [{ name, lv }], me: { lv, rank } }

create or replace function public.level_board() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  mine record;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select t.xp, t.lv, t.updated_at into mine from public.xp_totals t where t.user_id = uid;
  return jsonb_build_object(
    'status', 'ok',
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'lv', x.lv) order by x.xp desc, x.updated_at asc)
      from (select n.name, t.lv, t.xp, t.updated_at from public.xp_totals t
        join public.player_names n using (user_id)
        where t.xp > 0 and not exists (select 1 from public.operators o where o.user_id = t.user_id)
        order by t.xp desc, t.updated_at asc limit 10) x), '[]'::jsonb),
    'me', case when mine.xp is null or mine.xp = 0 or exists (select 1 from public.operators o where o.user_id = uid)
      then jsonb_build_object('lv', coalesce(mine.lv, 1), 'rank', 0)
      else jsonb_build_object('lv', mine.lv, 'rank', 1 + (select count(*) from public.xp_totals t
        where (t.xp > mine.xp or (t.xp = mine.xp and t.updated_at < mine.updated_at))
          and not exists (select 1 from public.operators o where o.user_id = t.user_id))) end);
end $$;
revoke all on function public.level_board() from public, anon;
grant execute on function public.level_board() to authenticated;
