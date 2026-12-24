-- 217: the convenience store shift becomes a shelf-stocking round (Yozi
-- 2026-12-24 picked "진열대 채우기" over the counter quiz: "반복적이고
-- 재미없는 알바"). 60 seconds, paid by its points like the serving shift
-- (0.2x to 1.4x, the day's first shifts too). job_finish_pts (214) checks
-- them: at most 150 points for each thing placed, at most 4 placed a second.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 214_serving_match3.sql. Run it before the update
-- (the old counter quiz still pays: a shift without points keeps 0.6 + 0.4
-- score, for 60 seconds at most instead of 90).
update public.job_kinds set std_sec = 60, pay_lo = 0.2, pay_hi = 1.4, full_pts = 5000, pts_move_max = 150, moves_sec = 4
  where id = 'mart';
