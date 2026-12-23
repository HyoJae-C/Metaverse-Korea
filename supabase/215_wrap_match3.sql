-- 215: the North Pole elves' gift wrapping becomes the same match-3 round as
-- the serving shift (214), with Christmas faces (Yozi 2026-12-24: "엘프 얼굴,
-- 산타 얼굴"). 60 seconds, paid by its points (0.2x to 1.4x, the day's first
-- shifts too) and then 1.25x as before (job_kinds.pay_mult, 212), on top of
-- your best job's skill. job_finish needs no change: 214's checks the points.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 214_serving_match3.sql. Run it before the update
-- (the old wrapping cards still pay as before: a shift without points keeps
-- 0.6 + 0.4 score).
update public.job_kinds set std_sec = 60, pay_lo = 0.2, pay_hi = 1.4, full_pts = 5000, pts_move_max = 400, moves_sec = 3
  where id = 'wrap';
