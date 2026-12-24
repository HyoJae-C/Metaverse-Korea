-- 218: shifts with hearts and stages, as puzzle games do it (Yozi 2026-12-24).
-- For the points games (serving, gift wrapping, the store's shelves; not
-- delivery, which stays as it is):
-- - A heart is one go: it begins at stage 1 and goes on, stage after stage,
--   while each round makes its stage's goal (2,000 points, +300 a stage, at
--   most 3,500), up to stage 10. A round under its goal, stopping, or
--   stage 10 done ends the go. After a round under its goal, one more heart
--   lets me try that same stage again and carry on from there. A day has 10
--   hearts for each job, counted apart (job_settings.day_max).
-- - A later stage is harder and pays +10% for each stage after the first, at
--   most +50%. Each stage is still a shift of its own, so the points check,
--   the day's first shifts (first_n, over all jobs) and the earning cap hold.
-- - The server keeps the stage: job_start_stage sets it when the shift
--   begins (the next stage, or the same one again, only right after my own
--   round of this job, ended in the last 10 minutes), and job_finish_stage
--   pays by it. The game
--   never sends a stage.
-- job_start, job_finish and job_finish_pts keep their names and arguments
-- (old pages still call them); job_start now spends a heart for these jobs.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 214, 215 and 217. Run it before the update.
alter table public.job_settings add column if not exists day_max int not null default 10 check (day_max > 0);
alter table public.job_kinds add column if not exists stage_pass int check (stage_pass > 0);            -- null: no hearts or stages
alter table public.job_kinds add column if not exists stage_pass_step int not null default 300 check (stage_pass_step >= 0);
alter table public.job_kinds add column if not exists stage_pass_max int not null default 3500 check (stage_pass_max > 0);
alter table public.job_kinds add column if not exists stage_step numeric not null default 0.1 check (stage_step between 0 and 1);
alter table public.job_kinds add column if not exists stage_max numeric not null default 0.5 check (stage_max between 0 and 5);
alter table public.job_kinds add column if not exists stage_cap int not null default 10 check (stage_cap > 0);
update public.job_kinds set stage_pass = 2000 where id in ('serving', 'wrap', 'mart');
alter table public.job_runs add column if not exists stage int;
alter table public.job_runs add column if not exists pass boolean;
alter table public.job_runs add column if not exists heart boolean not null default true; -- this shift took a heart

-- Hearts of one job spent today: the shifts begun today that took one.
create or replace function public.job_hearts_used(p_user uuid, p_job text) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.job_runs
    where user_id = p_user and job = p_job and heart
      and started_at >= public.kst_day_start();
$$;
revoke all on function public.job_hearts_used(uuid, text) from public, anon, authenticated;

-- job_start_stage: begin a shift. p_mode:
--   'new'   a new go at stage 1 (a heart); also any job without stages (none)
--   'next'  the stage after the one I just passed (no heart)
--   'again' the stage I just missed, once more (a heart)
-- 'next' and 'again' fall back to 'new' when my last shift of this job doesn't
-- allow them.
-- { status: 'ok', run, stage, left (hearts left today; null for a job without) }
-- or { status: 'limit' (no hearts left) | 'busy' | 'job' | 'signin' }.
create or replace function public.job_start_stage(p_job text, p_store text, p_mode text default 'new') returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.job_settings;
  k public.job_kinds;
  prev public.job_runs;
  v_id uuid;
  v_stage int := 1;
  v_heart boolean := true;
  v_used int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into k from public.job_kinds where id = p_job;
  if not found then return jsonb_build_object('status', 'job'); end if;
  select * into cfg from public.job_settings where id = 1;
  if (select count(*) from public.job_runs where user_id = uid and started_at > now() - interval '1 hour') >= cfg.hour_max then
    return jsonb_build_object('status', 'busy');
  end if;
  if k.stage_pass is null then -- (delivery: no hearts)
    insert into public.job_runs (user_id, job, store, mine, heart)
      values (uid, p_job, left(p_store, 60), exists (select 1 from public.player_job where user_id = uid and job = p_job), false)
      returning id into v_id;
    return jsonb_build_object('status', 'ok', 'run', v_id, 'stage', 1, 'left', null);
  end if;
  if p_mode in ('next', 'again') then
    select * into prev from public.job_runs
      where user_id = uid and job = p_job order by started_at desc limit 1;
    if found and prev.ended_at is not null and prev.ended_at > now() - interval '10 minutes' then
      if p_mode = 'next' and coalesce(prev.pass, false) and coalesce(prev.stage, 1) < k.stage_cap then
        v_stage := coalesce(prev.stage, 1) + 1;
        v_heart := false;
      elsif p_mode = 'again' and not coalesce(prev.pass, false) then
        v_stage := coalesce(prev.stage, 1);
      end if;
    end if;
  end if;
  v_used := public.job_hearts_used(uid, p_job);
  if v_heart and v_used >= cfg.day_max and not exists (select 1 from public.operators o where o.user_id = uid) then
    return jsonb_build_object('status', 'limit', 'left', 0);
  end if;
  insert into public.job_runs (user_id, job, store, mine, stage, heart)
    values (uid, p_job, left(p_store, 60), exists (select 1 from public.player_job where user_id = uid and job = p_job), v_stage, v_heart)
    returning id into v_id;
  return jsonb_build_object('status', 'ok', 'run', v_id, 'stage', v_stage,
    'left', greatest(0, cfg.day_max - v_used - case when v_heart then 1 else 0 end));
end $$;
revoke all on function public.job_start_stage(text, text, text) from public, anon;
grant execute on function public.job_start_stage(text, text, text) to authenticated;

-- job_start (065): the same as a new go.
create or replace function public.job_start(p_job text, p_store text) returns jsonb
language sql security definer set search_path = public as $$
  select public.job_start_stage(p_job, p_store, 'new');
$$;
revoke all on function public.job_start(text, text) from public, anon;
grant execute on function public.job_start(text, text) to authenticated;

-- job_finish_stage: 214's job_finish_pts, paid by the shift's stage. Also
-- answers stage, pass (made the goal), more (may go on) and left (hearts).
create or replace function public.job_finish_stage(p_run uuid, p_score numeric, p_pts int default null, p_moves int default null) returns jsonb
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
  v_stage int := 1;
  v_pass boolean := false;  -- made the stage's goal
  v_more boolean := false;  -- and may go on to the next stage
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

  -- The stage was set when the shift began (job_start_stage), never by the game.
  if v_pts and k.stage_pass is not null then
    v_stage := greatest(1, coalesce(run.stage, 1));
    v_pass := coalesce(v_odd, false) = false
      and p_pts >= least(k.stage_pass_max, k.stage_pass + k.stage_pass_step * (v_stage - 1));
    v_more := v_pass and v_stage < k.stage_cap;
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
  -- A later stage pays more: stage_step for each stage after the first, up to
  -- stage_max (Yozi 2026-12-24: +10% a stage, at most +50%).
  v_pay := round(v_pay * (1 + least(k.stage_max, k.stage_step * (v_stage - 1))) / 10) * 10;
  -- The day's earning cap (wallet_settings.earn_day_max) still holds.
  select coalesce(sum(l.n), 0) into v_today from public.coin_ledger l
    where l.user_id = uid and l.kind = 'earn' and l.at >= public.kst_day_start();
  if not exists (select 1 from public.operators o where o.user_id = uid) then
    v_pay := greatest(0, least(v_pay, s.earn_day_max - v_today));
  end if;

  insert into public.job_skill (user_id, job, xp, shifts) values (uid, run.job, v_xp, 1)
    on conflict (user_id, job) do update set xp = public.job_skill.xp + v_xp, shifts = public.job_skill.shifts + 1;
  v_lv := public.job_lv(v_xp0 + v_xp);
  update public.job_runs set ended_at = now(), score = v_score, paid = v_pay, xp = v_xp, pts = p_pts, moves = p_moves, odd = v_odd, stage = v_stage, pass = v_pass
    where id = run.id;
  if v_pay > 0 then
    update public.wallets set coins = coins + v_pay, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, run.id, 'earn', v_pay, v_pay, 'ok', 'ledger.job · ' || run.job || coalesce(' · ' || run.store, ''), w.coins, k.r);
  end if;
  return jsonb_build_object('status', 'ok', 'paid', v_pay, 'xp', v_xp, 'lv', v_lv, 'up', v_lv > v_lv0,
    'coins', w.coins, 'ver', w.ver, 'odd', coalesce(v_odd, false), 'stage', v_stage, 'pass', v_pass, 'more', v_more,
    'left', greatest(0, cfg.day_max - public.job_hearts_used(uid, run.job)));
end $$;
revoke all on function public.job_finish_stage(uuid, numeric, int, int) from public, anon;
grant execute on function public.job_finish_stage(uuid, numeric, int, int) to authenticated;

notify pgrst, 'reload schema';
