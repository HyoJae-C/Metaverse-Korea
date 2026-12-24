-- 220: the puzzle shifts are easier to pass (Yozi 2026-12-24: "서빙 알바 조금
-- 어렵다": the day's first real rounds scored 640 to 1,600 points and none
-- made stage 1's 2,000). A stage's goal is now 800 points, +200 a stage, at
-- most 2,400; serving and gift wrapping pay the most at 3,000 points instead
-- of 5,000. (The orders also ask for fewer dishes: that is in the game.)
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 218_job_stages.sql.
update public.job_kinds set stage_pass = 800, stage_pass_step = 200, stage_pass_max = 2400 where id in ('serving', 'wrap', 'mart');
update public.job_kinds set full_pts = 3000 where id in ('serving', 'wrap');
