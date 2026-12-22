-- 162: Seoul Outing (서울 나들이), Lv 61~72: the pay of 15 more people
-- (Yozi 2026-12-19: harder favours after Lv 60). Run once, before the game
-- with these people is live. Safe to run again.
--
-- The rule 'first' stays as 146 left it (up to 90,000 at once: Lv 41 and up
-- pay twice the base). 24 rows: 15 people and the third, fourth and fifth
-- favours of those who ask three or more in a row ('<id>-s3' .. '-s5').

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'n-rainnight', 'acd2e424-ac7a-473f-9a03-703f4e2cfd6a'),
  ('first', 'n-snowhill', '946a799c-60c6-48fa-9271-94589e398d71'),
  ('first', 'n-mangwonstar', 'a3095e03-8c2c-4eef-bac2-b236cee9087d'),
  ('first', 'n-nightwalk', '63afd97a-f28d-49f2-8204-2f1e12ae6117'),
  ('first', 'n-nightwalk-s3', 'f8698bc2-3c25-46f6-8a39-5220f61d9550'),
  ('first', 'n-rainsong', 'd35ebc6d-8665-405e-aad9-6751b2c8794d'),
  ('first', 'n-courier', 'e76b750b-ee7e-4ddd-92b6-9c2e42a1c825'),
  ('first', 'n-rinkpro', '09f011f8-3ec8-4670-8270-f77fca4d13d3'),
  ('first', 'n-bigfarm', '86bc6241-b6a4-44ad-922a-e80c3a84dc9c'),
  ('first', 'n-bigfarm-s3', '45bae813-b014-4527-9a9d-c4fa8ec7eb5e'),
  ('first', 'n-wordlord', '9b0a0c71-9056-4df6-926b-70ad9ef1fec2'),
  ('first', 'n-hundred', '5844ab1d-3cd4-423e-9aae-521606bbf0f6'),
  ('first', 'n-airport', 'cb542dcd-e0c6-4e3f-aae1-6d323e1f6367'),
  ('first', 'n-bukhan', 'd159c4dc-16ae-4992-9aa3-a0eacac00c35'),
  ('first', 'n-fourgates', '14cf114a-5239-4c94-b27e-3986d2d0a470'),
  ('first', 'n-fourgates-s3', '1bcb653f-10c8-494b-aa46-ea935e312e6f'),
  ('first', 'n-fourgates-s4', 'fad26544-024d-4bb6-a21b-a99db21a4c84'),
  ('first', 'n-stampline', '890eb1ed-4c7d-4039-9a7a-574096c9484b'),
  ('first', 'n-stampline-s3', '8ea206bf-b64f-4b88-b273-8244bac39f36'),
  ('first', 'n-stampline-s4', '47a706c2-0cf7-4d78-9a0f-4550166cc308'),
  ('first', 'n-riverstar', '4655e59e-30b6-47dd-aa0e-21560e43c391'),
  ('first', 'n-riverstar-s3', '05e1c45c-be13-4639-a2c3-a66db220a13f'),
  ('first', 'n-riverstar-s4', '00d6c455-a859-41b7-baff-60724e099ede'),
  ('first', 'n-riverstar-s5', '93d7c456-aeae-4368-8222-ad86b2bb0bdc')
on conflict (op_id) do nothing;
