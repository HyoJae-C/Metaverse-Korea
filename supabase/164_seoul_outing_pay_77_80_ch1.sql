-- 164: Seoul Outing (서울 나들이): the pay of the skill people (Lv 77~80:
-- a bowling, karaoke, basketball or archery score to reach, ten home runs)
-- and of Chapter 1 「불꽃놀이 전날」 (Lv 60, four people met before, back one
-- after another). Run once, before the game with them is live. Safe to run
-- again.
--
-- The rule 'first' stays as 146 left it (up to 90,000 at once: Lv 41 and up
-- pay twice the base). 10 rows: 5 + 4 people and the third favour of the
-- chapter's last ('<id>-s3').

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'n-strike', 'aedac34c-fc56-4890-a206-71977ec628e8'),
  ('first', 'n-highnote', '242ad9c4-2e20-49d6-9a9a-e3d7c295c11b'),
  ('first', 'n-sharp', 'b068f123-40df-4b93-8aa2-e438becd4289'),
  ('first', 'n-bowman', '3455203f-8ce5-4574-a257-c729fe2e8571'),
  ('first', 'n-slugger', 'a74910ac-5e33-4b62-823e-aafdea170913'),
  ('first', 'n-ramen-c1', '0a7dea2e-b0b8-4369-92d5-4970deaeaece'),
  ('first', 'n-63-c1', 'da2fb3ce-c09c-4ebe-8ade-57505662827e'),
  ('first', 'n-lawn-c1', '7d9c2b72-c274-469a-a23b-faebba39b18b'),
  ('first', 'n-finale-c1', '46f5a742-981d-428f-9a5e-1c784e8b370a'),
  ('first', 'n-finale-c1-s3', '0581d887-96fc-4f44-a2d8-c869a200c396')
on conflict (op_id) do nothing;
