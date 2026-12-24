-- 221: the convenience store shift becomes a crate of goods that merge (Yozi
-- 2026-12-24 picked "물건 합치기" after trying the shelf round of 217). Still
-- 60 seconds, hearts and stages (218), paid by its points; full pay at 3,000
-- like the other puzzle shifts (220). job_finish_pts (214) checks them: at
-- most 150 points for each thing dropped, at most 4 dropped a second.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 218_job_stages.sql.
update public.job_kinds set std_sec = 60, pay_lo = 0.2, pay_hi = 1.4, full_pts = 3000, pts_move_max = 150, moves_sec = 4
  where id = 'mart';
