-- 163: Seoul Outing (서울 나들이), Lv 73~76: the pay of 5 more people, the
-- market errands at Yongmaru Market, Itaewon (Yozi 2026-12-19: "시장에
-- 식재료를 넣어놓고 당근 몇 개 사 오라고"). Run once, before the game with
-- these people is live. Safe to run again.
--
-- The rule 'first' stays as 146 left it (up to 90,000 at once: Lv 41 and up
-- pay twice the base). 8 rows: 5 people and the third and fourth favours
-- of those who ask three or more in a row ('<id>-s3', '-s4').

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'n-carrot', '13a60574-6e74-40cf-ba2c-bfbb5216c6c5'),
  ('first', 'n-radish', '898618b6-9cd7-4dc8-a274-4a0d4eaabc18'),
  ('first', 'n-kimjang', 'd5d47bc0-28f1-40d3-9a92-528e76b30b63'),
  ('first', 'n-kimjang-s3', '0af221eb-6aeb-4c58-82f5-97822ac0c144'),
  ('first', 'n-broth', '19952e4a-96e4-43c3-a24c-e251a274bf67'),
  ('first', 'n-errand', 'e4001827-feb5-4ec9-baa6-bf94a234d3bc'),
  ('first', 'n-errand-s3', 'ebd9fd3d-64de-4f23-82eb-7bf7d67ec603'),
  ('first', 'n-errand-s4', 'cae1fd42-ee10-4e38-8a75-71ca627e17b1')
on conflict (op_id) do nothing;
