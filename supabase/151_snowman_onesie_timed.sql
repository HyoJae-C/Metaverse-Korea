-- 151: the snowman onesies at Seongsu's Christmas Pop-up B are limited-time.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 058 (timed_items and its saves trigger).
--
-- Snowman onesie, red scarf and green scarf: leave the account's save 7 days
-- after they were bought, like the Rudolph onesie (102).
-- Keep in step with src/data/wearables.js; tests/timed-wear.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('outfit-onesie-snowman-red', 604800),
  ('outfit-onesie-snowman-green', 604800)
on conflict (item) do update set secs = excluded.secs;
