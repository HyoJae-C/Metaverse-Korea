-- 216: the shortest delivery that pays (job_kinds.min_sec) comes down from 15
-- to 5 seconds (Yozi 2026-12-24: "조작하지 않고도 빠르다고 못 받은 게 꽤
-- 많았어", "배달은 그 시간 편집하고"). In the 14 days before, 27 of 246
-- deliveries (9 people) were refused as too quick, most at 7-15 seconds: a
-- shop close by is a quick ride. Pay follows the seconds worked (up to
-- std_sec), so a quick ride still pays little. Serving and gift wrapping are
-- 60-second match-3 rounds now (214, 215); the counter shift gets a game of its own.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 065_jobs.sql. Keep src/core/career.js MIN_SEC the same.
update public.job_kinds k set min_sec = v.sec
  from (values ('delivery', 5), ('mart', 25), ('serving', 25), ('wrap', 20)) as v (id, sec)
  where k.id = v.id;
