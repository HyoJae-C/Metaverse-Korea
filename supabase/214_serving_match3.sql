-- 214: the serving shift becomes a food match-3 round (음식 3개 맞추기, Yozi
-- 2026-12-24: "알바를 블럭 3개 맞추기 게임으로, 최고점수만큼 돈"). One round
-- is 60 seconds (src/core/match3.js) and pays by its points: from 0.2 times
-- the base (no points) to 1.4 times (FULL_PTS or more), the day's first shifts
-- too (first_pay x the same), so a good round pays more than a slow one and an
-- hour still makes about ₩50k at Lv 5 for a good player.
-- The browser says the points and the moves (job_finish_pts); the server checks them against
-- the time it timed: a move scores at most pts_move_max, nobody makes more
-- than moves_sec moves a second, and the round lasts std_sec (60, 5 s
-- slack). A shift that fails the check pays as no points (0.2 x).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 065_jobs.sql and 212_arctic_wrap.sql.
-- Run it BEFORE the game update (the old serving quiz still pays as before:
-- a shift without points keeps 065's 0.6 + 0.4 score).
-- Tune: Table Editor → job_kinds (serving: pay_lo, pay_hi, full_pts).
-- Check after a few days:
--   select count(*), round(avg(pts)), percentile_cont(0.5) within group (order by pts), round(avg(paid))
--     from public.job_runs where job = 'serving' and pts is not null and started_at > now() - interval '7 days';

alter table public.job_kinds add column if not exists pay_lo numeric not null default 0.6 check (pay_lo between 0 and 5);
alter table public.job_kinds add column if not exists pay_hi numeric not null default 1 check (pay_hi between 0 and 5);
alter table public.job_kinds add column if not exists full_pts int check (full_pts > 0);
alter table public.job_kinds add column if not exists pts_move_max int check (pts_move_max > 0);
alter table public.job_kinds add column if not exists moves_sec numeric check (moves_sec > 0);
update public.job_kinds set std_sec = 60, pay_lo = 0.2, pay_hi = 1.4, full_pts = 5000, pts_move_max = 400, moves_sec = 3
  where id = 'serving';

alter table public.job_runs add column if not exists pts int;
alter table public.job_runs add column if not exists moves int;
alter table public.job_runs add column if not exists odd boolean; -- points the check refused

-- job_finish_pts: 212's job_finish, with p_pts and p_moves for a game that
-- scores points. job_finish itself stays as it is (the other shifts and old
-- games still call it), so nothing is dropped.
create or replace function public.job_finish_pts(p_run uuid, p_score numeric, p_pts int default null, p_moves int default null) returns jsonb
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
  v_pts boolean := false;   -- paid by points (a game with full_pts, and the game sent them)
  v_odd boolean := null;
  v_f numeric;              -- pay x by how well it went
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
  v_pts := k.full_pts is not null and p_pts is not null;
  if v_sec < k.min_sec or (v_pts and v_sec < k.std_sec - 5) then
    update public.job_runs set ended_at = now(), score = v_score, paid = 0, xp = 0, pts = p_pts, moves = p_moves where id = run.id;
    return jsonb_build_object('status', 'fast', 'coins', w.coins, 'ver', w.ver);
  end if;
  if v_pts then
    v_odd := p_pts < 0 or coalesce(p_moves, -1) < 0
      or p_pts > p_moves * coalesce(k.pts_move_max, 400)
      or p_moves > ceil(least(v_sec, k.std_sec + 5) * coalesce(k.moves_sec, 3)) + 3;
    v_score := case when v_odd then 0 else greatest(0, least(p_pts::numeric / k.full_pts, 1)) end;
    v_f := k.pay_lo + (k.pay_hi - k.pay_lo) * v_score;
  else
    v_f := 0.6 + 0.4 * v_score;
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
    v_pay := case when v_pts then round(cfg.first_pay * v_f / 10) * 10 else cfg.first_pay end;
  else
    v_pay := round(cfg.per_min * least(v_sec, k.std_sec) / 60.0 * coalesce(v_mult, 1) * v_f / 10) * 10;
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
  update public.job_runs set ended_at = now(), score = v_score, paid = v_pay, xp = v_xp, pts = p_pts, moves = p_moves, odd = v_odd
    where id = run.id;
  if v_pay > 0 then
    update public.wallets set coins = coins + v_pay, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, run.id, 'earn', v_pay, v_pay, 'ok', 'ledger.job · ' || run.job || coalesce(' · ' || run.store, ''), w.coins, k.r);
  end if;
  return jsonb_build_object('status', 'ok', 'paid', v_pay, 'xp', v_xp, 'lv', v_lv, 'up', v_lv > v_lv0,
    'coins', w.coins, 'ver', w.ver, 'odd', coalesce(v_odd, false));
end $$;
revoke all on function public.job_finish_pts(uuid, numeric, int, int) from public, anon;
grant execute on function public.job_finish_pts(uuid, numeric, int, int) to authenticated;

notify pgrst, 'reload schema';
