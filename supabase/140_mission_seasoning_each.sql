-- The day's mission seasoning, one at a time (Yozi 2026-12-15): 「오늘의 사람
-- 찾기」 gives 1 seasoning for each person you finish, up to
-- upgrade_config.mission_n (3) a day, in place of all 3 at once. So giving
-- up on one person still leaves the other two's. Only seasoning_claim's
-- 'mission' branch changes (069_reward_check_cook_together.sql). Safe to
-- run before or after the game's update: the old game claims once (1), the
-- new game on the old function gets 3 at the first person, as today.
create or replace function public.seasoning_claim(p_request_id uuid, p_kind text, p_dish text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.upgrade_config;
  v_n int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.upgrade_config where id = 1;
  insert into public.seasonings (user_id, n) values (uid, 0) on conflict (user_id) do nothing;
  perform 1 from public.seasonings where user_id = uid for update;
  select n into v_n from public.seasonings where user_id = uid;
  if exists (select 1 from public.seasoning_ledger where user_id = uid and op_id = p_request_id) then
    return jsonb_build_object('status', 'ok', 'granted', 0, 'n', v_n);
  end if;
  if p_kind = 'mission' then
    -- One for each of the day's people you finish, up to mission_n a day.
    if (select coalesce(sum(n), 0) from public.seasoning_ledger where user_id = uid and kind = 'mission' and at >= public.kst_day_start()) >= cfg.mission_n then
      return jsonb_build_object('status', 'ok', 'granted', 0, 'n', v_n);
    end if;
    v_n := public.seasoning_add(uid, p_request_id, 'mission', 1, 'mission');
    return jsonb_build_object('status', 'ok', 'granted', 1, 'n', v_n);
  elsif p_kind in ('daily', 'together') then
    if exists (select 1 from public.seasoning_ledger where user_id = uid and kind = p_kind and at >= public.kst_day_start()) then
      return jsonb_build_object('status', 'ok', 'granted', 0, 'n', v_n);
    end if;
    if p_kind = 'daily' then
      v_n := public.seasoning_add(uid, p_request_id, 'daily', cfg.daily_n, 'check-in');
      return jsonb_build_object('status', 'ok', 'granted', cfg.daily_n, 'n', v_n);
    end if;
    v_n := public.seasoning_add(uid, p_request_id, 'together', 1, 'cooking together');
    return jsonb_build_object('status', 'ok', 'granted', 1, 'n', v_n);
  elsif p_kind = 'class' and p_dish ~ '^[a-z]{2,24}$' then
    if exists (select 1 from public.seasoning_ledger where user_id = uid and kind = 'class' and note = p_dish and at >= public.kst_day_start()) then
      return jsonb_build_object('status', 'ok', 'granted', 0, 'n', v_n);
    end if;
    v_n := public.seasoning_add(uid, p_request_id, 'class', cfg.class_n, p_dish);
    return jsonb_build_object('status', 'ok', 'granted', cfg.class_n, 'n', v_n);
  end if;
  return jsonb_build_object('status', 'kind');
end $$;
revoke all on function public.seasoning_claim(uuid, text, text) from public, anon;
grant execute on function public.seasoning_claim(uuid, text, text) to authenticated;
