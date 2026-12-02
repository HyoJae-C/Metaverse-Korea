-- 095: Modu Dance Academy in Hongdae (모두 댄스 아카데미, Yozi 2026-12-02).
-- Run once, after 094 (094_vocab_levels): Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql.
--
-- A player pays for a lesson in one of eight dance moves (the game's own
-- steps: src/core/dance-moves.js) and learns it on the beat with the
-- teacher; a learned move can take a basic emote's place on the emote
-- wheel. The server keeps the receipt of every lesson paid:
--   dance_buy(op, move)   pays the move's price (dance_prices) from the
--                         wallet, with a coin_ledger line (kind 'dance',
--                         note 'dance:<move>'), and keeps the move as paid.
--                         Paying twice for a move is refused ('owned'); a
--                         retried op answers the same as the first time.
--   dance_pass(move)      the lesson was danced (in the game, on the beat):
--                         the move is learned. Only for a paid move, and
--                         free: a failed lesson is tried again at no cost.
--   dance_mine()          my moves: [{ move, passed }] and the price list.
--
-- Operator:
--   Prices, or close the academy:
--     update public.dance_prices set price = 70000 where move = 'step';
--     update public.dance_settings set open = false;
--   Lessons paid today:
--     select note, count(*), -sum(n) from public.coin_ledger
--     where kind = 'dance' and at >= public.kst_day_start() group by 1;

create table if not exists public.dance_settings (
  id int primary key default 1 check (id = 1),
  open boolean not null default true
);
insert into public.dance_settings (id) values (1) on conflict (id) do nothing;
alter table public.dance_settings enable row level security;
revoke all on public.dance_settings from anon, authenticated;

-- The moves and their prices in won (the order is the academy's list).
create table if not exists public.dance_prices (
  move text primary key check (move ~ '^[a-z]{2,16}$'),
  level smallint not null check (level between 1 and 3),
  price int not null check (price between 0 and 100000000),
  ord smallint not null
);
insert into public.dance_prices (move, level, price, ord) values
  ('step', 1, 50000, 1), ('pump', 1, 50000, 2), ('heart', 1, 50000, 3),
  ('wave', 2, 100000, 4), ('star', 2, 100000, 5), ('shimmy', 2, 100000, 6),
  ('spin', 3, 200000, 7), ('freeze', 3, 200000, 8)
  on conflict (move) do nothing;
alter table public.dance_prices enable row level security;
revoke all on public.dance_prices from anon, authenticated;

create table if not exists public.dance_moves (
  user_id uuid not null references auth.users (id) on delete cascade,
  move text not null references public.dance_prices (move),
  op_id uuid not null,       -- the payment (coin_ledger op_id)
  price int not null,        -- what it cost
  paid_at timestamptz not null default now(),
  passed_at timestamptz,     -- null until the lesson is danced
  primary key (user_id, move)
);
alter table public.dance_moves enable row level security;
revoke all on public.dance_moves from anon, authenticated;

-- { status: 'ok', open, moves: [{ move, passed }], prices: [{ move, level, price }] }
create or replace function public.dance_mine() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  return jsonb_build_object('status', 'ok',
    'open', (select open from public.dance_settings where id = 1),
    'moves', coalesce((select jsonb_agg(jsonb_build_object('move', m.move, 'passed', m.passed_at is not null) order by p.ord)
      from public.dance_moves m join public.dance_prices p using (move) where m.user_id = uid), '[]'::jsonb),
    'prices', coalesce((select jsonb_agg(jsonb_build_object('move', p.move, 'level', p.level, 'price', p.price) order by p.ord)
      from public.dance_prices p), '[]'::jsonb));
end $$;
revoke all on function public.dance_mine() from public, anon;
grant execute on function public.dance_mine() to authenticated;

-- Pay for a lesson. → { status: 'ok', move, price, coins, ver } or status
-- signin, bad, closed, move (no such move), owned (paid for already),
-- poor (not enough in the wallet), nosave (no server wallet yet).
create or replace function public.dance_buy(p_op uuid, p_move text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  pr public.dance_prices;
  w public.wallets;
  m public.dance_moves;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;
  -- Done before (a retry): the same answer, nothing paid again.
  select * into m from public.dance_moves where user_id = uid and op_id = p_op;
  if found then
    return jsonb_build_object('status', 'ok', 'move', m.move, 'price', m.price, 'coins', w.coins, 'ver', w.ver);
  end if;
  if not (select open from public.dance_settings where id = 1) then return jsonb_build_object('status', 'closed'); end if;
  select * into pr from public.dance_prices where move = p_move;
  if not found then return jsonb_build_object('status', 'move'); end if;
  if exists (select 1 from public.dance_moves where user_id = uid and move = p_move) then
    return jsonb_build_object('status', 'owned');
  end if;
  if w.coins < pr.price then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver); end if;

  update public.wallets set coins = coins - pr.price, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_op, 'dance', -pr.price, -pr.price, 'ok', 'dance:' || p_move, w.coins);
  insert into public.dance_moves (user_id, move, op_id, price) values (uid, p_move, p_op, pr.price);
  return jsonb_build_object('status', 'ok', 'move', p_move, 'price', pr.price, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.dance_buy(uuid, text) from public, anon;
grant execute on function public.dance_buy(uuid, text) to authenticated;

-- The lesson was danced. → { status: 'ok', move } or signin, unpaid.
create or replace function public.dance_pass(p_move text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  update public.dance_moves set passed_at = coalesce(passed_at, now()) where user_id = uid and move = p_move;
  if not found then return jsonb_build_object('status', 'unpaid'); end if;
  return jsonb_build_object('status', 'ok', 'move', p_move);
end $$;
revoke all on function public.dance_pass(text) from public, anon;
grant execute on function public.dance_pass(text) to authenticated;

notify pgrst, 'reload schema';
