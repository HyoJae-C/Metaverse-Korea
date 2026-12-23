-- 212: the North Pole elves' gift wrapping (엘프의 선물 포장, Yozi 2026-12-23),
-- a part-time shift at the North Pole special (src/game/arctic.js), until 31
-- December. Paid like every other shift (job_finish: the time worked and how
-- well it went, the day's first shifts at first_pay) and then 1.25 times
-- (Yozi: "북극은 조금 번거롭게 가니까 알바비 1.25배"). It is no one's job
-- (never picked at an Information Center), so it goes by the skill of your best
-- job: a Lv 5 worker makes 1.25 times what they make at that job in Seoul, not less.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 065_jobs.sql.
-- job_finish below is 065's (the live one was checked identical on
-- 2026-12-23) with two changes: the pay times job_kinds.pay_mult, and a side
-- shift (pay_mult not 1) takes your best other job's skill bonus and gives no skill points.
-- After the special: update public.job_kinds set pay_mult = 1 where id = 'wrap';
--   (or leave it: the game stops offering the shift after 31 December).

alter table public.job_kinds add column if not exists pay_mult numeric not null default 1 check (pay_mult between 0 and 5);
insert into public.job_kinds (id, std_sec, min_sec, r, pay_mult) values ('wrap', 75, 20, 'job', 1.25)
  on conflict (id) do update set std_sec = excluded.std_sec, min_sec = excluded.min_sec, r = excluded.r, pay_mult = excluded.pay_mult;

create or replace function public.job_finish(p_run uuid, p_score numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.job_settings;
  k public.job_kinds;
  run public.job_runs;
  w public.wallets;
  s public.wallet_settings;
  v_sec numeric;
  v_score numeric := greatest(0, least(coalesce(p_score, 0), 1));
  v_today_n int;
  v_today bigint;
  v_xp0 int;
  v_lv0 int;
  v_lv int;
  v_mult numeric := 1;
  v_pay bigint;
  v_xp int := 0;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.job_settings where id = 1;
  select * into s from public.wallet_settings where id = 1;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;
  select * into run from public.job_runs where id = p_run and user_id = uid for update;
  if not found then return jsonb_build_object('status', 'run'); end if;
  select coalesce(xp, 0) into v_xp0 from public.job_skill where user_id = uid and job = run.job;
  v_xp0 := coalesce(v_xp0, 0);
  if run.ended_at is not null then
    v_lv := public.job_lv(v_xp0);
    return jsonb_build_object('status', case when coalesce(run.paid, 0) > 0 then 'ok' else 'fast' end,
      'paid', coalesce(run.paid, 0), 'xp', coalesce(run.xp, 0), 'lv', v_lv, 'up', false, 'coins', w.coins, 'ver', w.ver);
  end if;
  select * into k from public.job_kinds where id = run.job;
  v_sec := extract(epoch from now() - run.started_at);
  if v_sec < k.min_sec then
    update public.job_runs set ended_at = now(), score = v_score, paid = 0, xp = 0 where id = run.id;
    return jsonb_build_object('status', 'fast', 'coins', w.coins, 'ver', w.ver);
  end if;

  v_lv0 := public.job_lv(v_xp0);
  if coalesce(k.pay_mult, 1) <> 1 then -- (a side shift is no one's job: your best job's bonus, no points)
    select mult into v_mult from public.job_levels where lv = (
      select public.job_lv(max(j.xp)) from public.job_skill j join public.job_kinds o on o.id = j.job
        where j.user_id = uid and coalesce(o.pay_mult, 1) = 1 having max(j.xp) > 0);
  elsif run.mine then
    select mult into v_mult from public.job_levels where lv = v_lv0;
    v_xp := 1 + round(2 * v_score)::int;
  end if;
  select count(*) into v_today_n from public.job_runs
    where user_id = uid and paid > 0 and ended_at >= public.kst_day_start();
  if v_today_n < cfg.first_n then
    v_pay := cfg.first_pay;
  else
    v_pay := round(cfg.per_min * least(v_sec, k.std_sec) / 60.0 * coalesce(v_mult, 1) * (0.6 + 0.4 * v_score) / 10) * 10;
  end if;
  -- A shift paid more where it is a bother to get to (job_kinds.pay_mult:
  -- the North Pole's gift wrapping 1.25, 212_arctic_wrap.sql).
  v_pay := round(v_pay * coalesce(k.pay_mult, 1) / 10) * 10;
  -- The day's earning cap (wallet_settings.earn_day_max) still holds.
  select coalesce(sum(l.n), 0) into v_today from public.coin_ledger l
    where l.user_id = uid and l.kind = 'earn' and l.at >= public.kst_day_start();
  if not exists (select 1 from public.operators o where o.user_id = uid) then
    v_pay := greatest(0, least(v_pay, s.earn_day_max - v_today));
  end if;

  insert into public.job_skill (user_id, job, xp, shifts) values (uid, run.job, v_xp, 1)
    on conflict (user_id, job) do update set xp = public.job_skill.xp + v_xp, shifts = public.job_skill.shifts + 1;
  v_lv := public.job_lv(v_xp0 + v_xp);
  update public.job_runs set ended_at = now(), score = v_score, paid = v_pay, xp = v_xp where id = run.id;
  if v_pay > 0 then
    update public.wallets set coins = coins + v_pay, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, run.id, 'earn', v_pay, v_pay, 'ok', 'ledger.job · ' || run.job || coalesce(' · ' || run.store, ''), w.coins, k.r);
  end if;
  return jsonb_build_object('status', 'ok', 'paid', v_pay, 'xp', v_xp, 'lv', v_lv, 'up', v_lv > v_lv0,
    'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.job_finish(uuid, numeric) from public, anon;
grant execute on function public.job_finish(uuid, numeric) to authenticated;

notify pgrst, 'reload schema';
