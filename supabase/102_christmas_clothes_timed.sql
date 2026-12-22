-- 102: Santa Pop-up's Christmas clothes and gloves are limited-time too.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 058 (timed_items and its saves trigger) and 059.
--
-- Santa suit, Santa dress, Rudolph onesie, Santa gloves and Rudolph gloves
-- (Seongsu) leave the account's save 7 days after they were bought.
-- Keep in step with src/data/wearables.js; tests/timed-wear.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('outfit-santa-suit', 604800),
  ('outfit-dress-santa', 604800),
  ('outfit-onesie-rudolph', 604800),
  ('acc-santa-gloves', 604800),
  ('acc-rudolph-gloves', 604800)
on conflict (item) do update set secs = excluded.secs;
