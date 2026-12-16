-- 143: Seoul Outing (서울 나들이), Lv 1~20: the 30 people's pay (Yozi 2026-12-17).
-- Run once, before the game with the 30 new people is live. Safe to run again.
--
-- Seoul's First Steps (141) becomes Seoul Outing: 30 people in a fixed order,
-- no answers to pick. They pay under the same rule 'first' (once per account
-- each, no daily limit, 142), with new ids (n-…), so this adds their op ids
-- to the list the server pays from (075). The 41 old rows (f-…) stay: the
-- game no longer sends them, and a pay already made keeps its receipt.
--
-- Adding a person: add its row in a new file
-- (tests/reward-once-ids.test.mjs fails until you do; it prints the row).

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'n-coffee', '28598bbb-7472-4d62-a22c-85f2aeea674a'),
  ('first', 'n-meal', '47b7f0eb-962f-4c91-9a33-635fc2a161ff'),
  ('first', 'n-hair', '307534b1-e64f-40e2-aaef-3df8225028a8'),
  ('first', 'n-style', '494602b2-023b-4dc6-b26a-026e624bd03f'),
  ('first', 'n-job', '87484373-60e9-4ec9-8ae1-2ccf164b42f2'),
  ('first', 'n-fish', '06a2fa3f-06cb-4d81-8a1f-c3e8b21d1ab3'),
  ('first', 'n-guide', '8447fcbb-82ee-438c-b244-3bc462b958c2'),
  ('first', 'n-subway', 'ede19319-cad9-435c-aa68-37bceab019c7'),
  ('first', 'n-taxi', '38cd5403-5c1c-4b77-b259-d28f2e0cde2c'),
  ('first', 'n-boat', '926ee19b-768c-4c2f-aab1-eb289a0fe910'),
  ('first', 'n-serve', '6f057e3e-a015-4afb-9ae7-778afe75cc81'),
  ('first', 'n-bank', '8ab19d54-dc29-4411-9291-8127feb6e588'),
  ('first', 'n-farm', 'c87b16fa-3030-487f-82b6-e8edde3a8e12'),
  ('first', 'n-home', '2383ce51-44ff-4abe-b206-67a3a617f174'),
  ('first', 'n-used', 'f17975af-2a3a-427d-baf7-4c002a2d1175'),
  ('first', 'n-appliance', '33d6b5f8-fa40-4393-92b0-dddc7a249dda'),
  ('first', 'n-bowl', 'f492f9af-5ec7-4d65-ba15-f77ecaad4791'),
  ('first', 'n-movie', '202e8956-900c-4726-8adc-94aa5e2ccf86'),
  ('first', 'n-board', '0c6ad235-3a20-48b4-a227-6218e23fad4f'),
  ('first', 'n-photo', 'b8bf4195-8ced-45d6-9ae8-8198fea3b38e'),
  ('first', 'n-land', 'd15e3f96-e2f1-4575-9aac-70ee22188dff'),
  ('first', 'n-ball', '29659973-664e-456a-9ac5-48b55a5d86e8'),
  ('first', 'n-rink', '523a7ad1-5c5e-4133-a2af-07a0cee64bf3'),
  ('first', 'n-word', 'cc691a06-6e8e-4d05-9aff-45021a5d4202'),
  ('first', 'n-dance', '6b21ee46-8a92-478f-b21d-25c1d23bcc3f'),
  ('first', 'n-hanbok', 'ad72e067-e434-490b-b22b-6b4b06344163'),
  ('first', 'n-museum', 'a0d7502d-6afd-4210-aa2d-12db5a5fde14'),
  ('first', 'n-63', '9f9bed1a-b6b4-49db-ba3a-06315a012290'),
  ('first', 'n-friend', '3c00160a-f2ef-407b-8a2f-9231faac73c3'),
  ('first', 'n-again', 'b858c567-1807-480d-baca-0b824614d171')
on conflict (op_id) do nothing;
