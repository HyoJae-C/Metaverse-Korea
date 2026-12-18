-- 159: Seongsu's winter pop-up (Pop-up A, after the autumn line): cropped and
-- long shearling jackets (무스탕) in four colours and sheepskin boots
-- (어그 부츠) in two are limited-time.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 058 (timed_items and its saves trigger).
--
-- Each leaves the account's save 7 days after it was bought, like the
-- autumn trench coats (070).
-- Keep in step with src/data/wearables.js; tests/timed-wear.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('outfit-mustang-crop-black', 604800),
  ('outfit-mustang-crop-beige', 604800),
  ('outfit-mustang-crop-brown', 604800),
  ('outfit-mustang-crop-gray', 604800),
  ('outfit-mustang-long-black', 604800),
  ('outfit-mustang-long-beige', 604800),
  ('outfit-mustang-long-brown', 604800),
  ('outfit-mustang-long-gray', 604800),
  ('shoes-ugg-beige', 604800),
  ('shoes-ugg-gray', 604800)
on conflict (item) do update set secs = excluded.secs;
