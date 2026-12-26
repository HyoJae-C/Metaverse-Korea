-- 260: three winter home pieces are limited-time.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 105 (timed_items, its saves trigger and the
-- "buy it again for 7 more days" rule).
--
-- Yozi 2026-12-26: the fireplace, the warm quilt table and the indoor tent
-- are sold cheap and leave the account's save 7 days after they were bought.
-- Buying one again while you have it adds 7 days, once.
-- Keep in step with src/core/furniture-winter.js; tests/timed-wear.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('f-fireplace', 604800),
  ('f-quilt-table', 604800),
  ('f-tent', 604800)
on conflict (item) do update set secs = excluded.secs;
