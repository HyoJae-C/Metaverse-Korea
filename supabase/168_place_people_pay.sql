-- 168: Seoul Outing (서울 나들이): the pay of the places' own people (core/
-- first-steps.js PLACES): Seoul Forest Lv 3 and 6, Eungbongsan Lv 10 and 13,
-- the Olympic Stadium Lv 15, 17 and 20. Run once, before the game with them is
-- live. Safe to run again.
--
-- The rule 'first' stays as 146 left it; each of these pays 30,000. 7 rows.

insert into public.reward_once_ids (r, what, op_id) values
  ('first', 'p-pond', '9d1e5e26-aab6-4e74-9a1a-e5fdea48dee2'),
  ('first', 'p-roses', '56285ef1-8077-43e6-aaff-0629468e58e8'),
  ('first', 'p-climb', 'bf67885c-182f-463a-baea-1a94d62a56a1'),
  ('first', 'p-view', 'a7adf1a8-44e6-4412-929c-f7ebdec45a73'),
  ('first', 'p-pitch', 'a43be3a7-844e-467a-8a6a-37fa2eb133a7'),
  ('first', 'p-goal', '29dc839d-7e4d-4f8f-8a1b-82e6aa85d6d4'),
  ('first', 'p-lap', '97bfb7ff-9443-4c0c-aa47-da6fb632cb77')
on conflict (op_id) do nothing;
