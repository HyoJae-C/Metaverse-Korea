-- 141: Seoul's First Steps pay under their own rule (Yozi 2026-12-15).
-- Run once, any time before the game that sends r = 'first' is live. Safe to
-- run again.
--
-- "1일 미션이랑 다른 거야. 게임의 지표가 되는 가이드라인 미션": the 41 first-step
-- people are a guide to the game, not a daily mission, so their pay doesn't
-- share the daily people's six pays a day ('mission'). Each person pays once
-- per account: the game sends a fixed op id made from 'people:first:<id>'
-- (onceId in src/core/wallet.js), the ledger takes an op id once per account,
-- and the server pays only the op ids listed here (075), so a changed browser
-- can't make up more. A first step already paid under 'mission' has the same
-- op id and isn't paid twice.
--
-- Adding a first-step person: add its row in a new file
-- (tests/reward-once-ids.test.mjs fails until you do; it prints the row).

insert into public.reward_rules (r, op_max, day_max, day_n, what) values
  ('first', 45000, 2000000, 41, 'Seoul''s First Steps: 30k..45k a person, each once per account, no daily limit')
on conflict (r) do update set op_max = excluded.op_max, day_max = excluded.day_max,
  day_n = excluded.day_n, what = excluded.what;

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'f-coffee', '40d153e2-c4ec-473f-b2b8-bcd66e161733'),
  ('first', 'f-meal', 'cf9c6bfd-4612-4157-ba53-6b9d7220c477'),
  ('first', 'f-hair', '5816d8d2-d625-43b8-8ae7-db4052b981ea'),
  ('first', 'f-style', '61c561a6-42f3-4e72-8270-a810327a7c00'),
  ('first', 'f-cat', '60158772-8a68-4bb5-b22c-7c476ae5d333'),
  ('first', 'f-bike', '4999932b-1cb8-466a-8289-2d7646ca371f'),
  ('first', 'f-subway', '25fc6aeb-6adf-48ea-8a54-d87c2a8d8bde'),
  ('first', 'f-taxi', 'c0c08c46-fc27-4566-a27f-ea0fee29e9d4'),
  ('first', 'f-guide', 'ac38840e-62d8-4c62-82f6-d56292acf5d1'),
  ('first', 'f-boat', 'ea9e4b06-a60e-463a-8a95-a37a5a9ac70c'),
  ('first', 'f-job', '3f3b2797-20e2-47fd-8abb-a175263f6e49'),
  ('first', 'f-fish', '8ea0fe0d-9637-4f1d-8a21-3d162285ee38'),
  ('first', 'f-cook', 'b0301936-b038-4147-a2d2-1d047e965600'),
  ('first', 'f-bank', 'f2a1d87e-3cea-4fe7-825e-daeffef9b978'),
  ('first', 'f-invest', 'f90bf90b-8690-4bf3-aa09-2ff94226470d'),
  ('first', 'f-used', '19cc4980-2ad0-4058-babe-3c598a19bca3'),
  ('first', 'f-parrot', 'dc029dfa-62c2-4c9f-8ac3-11391a90a9cd'),
  ('first', 'f-appliance', '1b07260e-ca9a-472f-82e1-868c7a103b3e'),
  ('first', 'f-bowl', '3c8b150a-5eba-49eb-9a71-0001aaf5849e'),
  ('first', 'f-board', '14bbfb92-aa64-4e8b-922b-233a521663b2'),
  ('first', 'f-sing', 'b3aef419-d04b-4ac8-925b-8e4cd65a1a5d'),
  ('first', 'f-tarot', 'b8a89f61-44ac-4447-bafa-5bbdae23d174'),
  ('first', 'f-movie', '88d4bd38-f0c1-4b52-aa70-6a3bbe32780a'),
  ('first', 'f-photo', '2072fdd6-fcb9-432c-9ab8-80641e77ccac'),
  ('first', 'f-club', 'e0965aa0-c04c-4db2-8284-764f0eca325d'),
  ('first', 'f-land', 'd9432746-92ed-4048-ba28-a4773285a4d7'),
  ('first', 'f-zoo', '28405587-3e51-4aed-b2c3-20e55a4f3b11'),
  ('first', 'f-ball', '3123d47d-1662-42b8-9a21-617ffa80aed3'),
  ('first', 'f-pool', '729e6c36-2a7a-4c70-ba50-7a225a792e2d'),
  ('first', 'f-word', 'a4e3ab0d-ce72-4bf1-9aee-40ed1af71ad0'),
  ('first', 'f-dance', '538b5cc5-3ae1-4013-a244-f1ce82d5e1fc'),
  ('first', 'f-yoga', 'cca254bc-9c98-4c61-8278-c4ca76de90a9'),
  ('first', 'f-hanbok', '755f1627-9417-41bd-8206-1e17d6475acc'),
  ('first', 'f-cable', '5dcb365a-0ca9-4418-9af3-74177625a8be'),
  ('first', 'f-museum', 'a86cce76-4a3c-4e35-aae7-d4b8fa79faca'),
  ('first', 'f-ddp', 'ac98447c-ac8e-475b-badd-0bc6be3b543f'),
  ('first', 'f-sky', 'd1e6a548-804a-4c9b-9adc-0448beb930d5'),
  ('first', 'f-aqua', '0c79e34b-c8b5-4b68-a2c6-d631369dbf21'),
  ('first', 'f-63', 'c7327451-c667-4acc-9a41-527d1a8d1825'),
  ('first', 'f-friend', '04f1299b-8222-455c-aac3-f807dac14005'),
  ('first', 'f-market', 'bcf26645-a8b0-4341-921f-1cb396547f64')
on conflict (op_id) do nothing;
