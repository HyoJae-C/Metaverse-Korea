-- 106: Pan Records' Christmas carol records are limited-time too.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 058 (timed_items and its saves trigger).
--
-- Yozi 2026-12-07: four carol records (Jingle Bells, We Wish You a Merry
-- Christmas, Deck the Halls, Silent Night), ₩10,000 each, sold at Pan
-- Records in Seongsu until 30 December. Like the other Christmas goods
-- ("크리스마스용은 기간으로 팔아야 해") they leave the account's save 7 days
-- after they were bought.
-- Keep in step with src/data/carol-records.js; tests/timed-wear.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('lp-carol-jingle', 604800),
  ('lp-carol-wish', 604800),
  ('lp-carol-deck', 604800),
  ('lp-carol-silent', 604800)
on conflict (item) do update set secs = excluded.secs;
