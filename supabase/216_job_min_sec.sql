-- 216: the shortest shift that pays (job_kinds.min_sec) comes down (Yozi
-- 2026-12-24: "조작하지 않고도 빠르다고 못 받은 게 꽤 많았어"). In the 14
-- days before, 27 of 246 deliveries (9 people) and a few counter, serving and
-- wrapping shifts were refused as too quick, most of them at 7-15 seconds:
-- a shop close by is a quick ride. Pay follows the seconds worked (up to
-- std_sec), so a quick shift still pays little; the match-3 rounds always
-- last 60 seconds and are checked by job_finish_pts (214).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 065_jobs.sql. Keep src/core/career.js MIN_SEC the same.
update public.job_kinds k set min_sec = v.sec
  from (values ('delivery', 5), ('mart', 12), ('serving', 12), ('wrap', 12)) as v (id, sec)
  where k.id = v.id;
