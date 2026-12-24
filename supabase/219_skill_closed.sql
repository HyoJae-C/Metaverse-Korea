-- 219: job skill is closed for now (Yozi 2026-12-24, while the part-time
-- shifts are reworked into puzzle games with stages: "숙련도 시스템을
-- 일시적으로 폐쇄하자"). Nobody picks a job, gains skill or gets its pay
-- bonus; every shift pays the base rate. To open it again:
--   update public.job_settings set skill_on = true where id = 1;
-- The skills and jobs players had were paid off and set to zero by hand that
-- day (kept in job_skill_old and player_job_old); that part is not in this
-- file, since it pays coins and must run only once.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 065_jobs.sql.
alter table public.job_settings add column if not exists skill_on boolean not null default false;

-- job_choose (065): the same, but { status: 'closed' } while skill is closed.
create or replace function public.job_choose(p_job text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.job_settings;
  pj public.player_job;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if not exists (select 1 from public.job_kinds where id = p_job) then return jsonb_build_object('status', 'job'); end if;
  select * into cfg from public.job_settings where id = 1;
  if not cfg.skill_on then return jsonb_build_object('status', 'closed'); end if;
  select * into pj from public.player_job where user_id = uid for update;
  if found then
    if pj.job = p_job then return jsonb_build_object('status', 'same'); end if;
    if pj.chosen_at + make_interval(days => cfg.change_days) > now() then
      return jsonb_build_object('status', 'wait', 'next', (extract(epoch from pj.chosen_at + make_interval(days => cfg.change_days)) * 1000)::bigint);
    end if;
  end if;
  insert into public.player_job (user_id, job, chosen_at) values (uid, p_job, now())
    on conflict (user_id) do update set job = excluded.job, chosen_at = excluded.chosen_at;
  return jsonb_build_object('status', 'ok', 'job', p_job,
    'next', (extract(epoch from now() + make_interval(days => cfg.change_days)) * 1000)::bigint);
end $$;
revoke all on function public.job_choose(text) from public, anon;
grant execute on function public.job_choose(text) to authenticated;

notify pgrst, 'reload schema';
