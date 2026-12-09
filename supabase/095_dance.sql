-- 095: Modu Dance Academy in Hongdae (모두 댄스 아카데미, Yozi 2026-12-02).
-- Run once, after 094 (094_vocab_levels): Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql.
--
-- A player pays for a lesson in a dance move (the game's own steps:
-- src/core/dance-moves.js) and learns it on the beat with the teacher; a
-- learned move goes on the emote wheel's 💃 petal. Eight moves are made;
-- three are taught for now, one per level (dance_prices.on_sale: step,
-- wave, spin, Yozi 2026-12-03). The server keeps the receipt of every lesson paid:
--   dance_buy(op, move)   pays the move's price (dance_prices) from the
--                         wallet, with a coin_ledger line (kind 'dance',
--                         note 'dance:<move>'), and keeps the move as paid.
--                         Paying twice for a move is refused ('owned'); a
--                         retried op answers the same as the first time.
--   dance_pass(move)      today's lesson was danced (in the game, on the
--                         beat): one more day of the move learned. One a
--                         day (Korean days); the move is learned after its
--                         level's days (dance_prices.days: starter 2,
--                         intermediate 3, advanced 5, Yozi 2026-12-03).
--                         Only for a paid move, and free: a failed lesson
--                         is tried again at no cost. A move is danced on
--                         the wheel from its first day, as far as learned.
--   dance_mine()          my moves: [{ move, days, need, today, passed }]
--                         and the price list.
--
-- Operator:
--   Prices, a move on or off the class list (signed-in players see this
--   list; signed out, the game's own DANCE_OPEN in src/core/dance-lesson.js),
--   or close the academy:
--     update public.dance_prices set price = 70000 where move = 'step';
--     update public.dance_prices set on_sale = true where move = 'heart';
--     update public.dance_settings set open = false;
--   Open to everyone (it starts operators-only):
--     update public.dance_settings set ops_only = false;
--   Lessons paid today:
--     select note, count(*), -sum(n) from public.coin_ledger
--     where kind = 'dance' and at >= public.kst_day_start() group by 1;

create table if not exists public.dance_settings (
  id int primary key default 1 check (id = 1),
  open boolean not null default true
);
insert into public.dance_settings (id) values (1) on conflict (id) do nothing;
-- Operators only for now (everyone else sees "준비 중", Yozi 2026-12-10).
alter table public.dance_settings add column if not exists ops_only boolean not null default true;
alter table public.dance_settings enable row level security;
revoke all on public.dance_settings from anon, authenticated;

-- The moves and their prices in won (the order is the academy's list).
create table if not exists public.dance_prices (
  move text primary key check (move ~ '^[a-z]{2,16}$'),
  level smallint not null check (level between 1 and 3),
  price int not null check (price between 0 and 100000000),
  ord smallint not null,
  days smallint not null default 1 check (days between 1 and 30) -- days of lessons to learn it
);
alter table public.dance_prices add column if not exists days smallint not null default 1 check (days between 1 and 30);
insert into public.dance_prices (move, level, price, ord, days) values
  ('step', 1, 50000, 1, 2), ('pump', 1, 50000, 2, 2), ('heart', 1, 50000, 3, 2),
  ('wave', 2, 100000, 4, 3), ('star', 2, 100000, 5, 3), ('shimmy', 2, 100000, 6, 3),
  ('spin', 3, 200000, 7, 5), ('freeze', 3, 200000, 8, 5)
  on conflict (move) do nothing;
-- Taught now: one move per level (set once; later runs keep what the operator set).
alter table public.dance_prices add column if not exists on_sale boolean;
update public.dance_prices set on_sale = move in ('step', 'wave', 'spin') where on_sale is null;
alter table public.dance_prices alter column on_sale set default false, alter column on_sale set not null;
alter table public.dance_prices enable row level security;
revoke all on public.dance_prices from anon, authenticated;

create table if not exists public.dance_moves (
  user_id uuid not null references auth.users (id) on delete cascade,
  move text not null references public.dance_prices (move),
  op_id uuid not null,       -- the payment (coin_ledger op_id)
  price int not null,        -- what it cost
  paid_at timestamptz not null default now(),
  days smallint not null default 0, -- days of lessons passed
  last_day date,             -- the Korean day of the last lesson passed
  passed_at timestamptz,     -- null until every day is done
  primary key (user_id, move)
);
alter table public.dance_moves add column if not exists days smallint not null default 0;
alter table public.dance_moves add column if not exists last_day date;
alter table public.dance_moves enable row level security;
revoke all on public.dance_moves from anon, authenticated;

-- { status: 'ok', open, moves: [{ move, days, need, today, passed }], prices: [{ move, level, price, days }] }
create or replace function public.dance_mine() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  return jsonb_build_object('status', 'ok',
    'open', (select open and (not ops_only or public.am_operator()) from public.dance_settings where id = 1),
    'op', public.am_operator(),
    'moves', coalesce((select jsonb_agg(jsonb_build_object('move', m.move, 'days', m.days, 'need', p.days, 'today', m.last_day = today, 'passed', m.passed_at is not null) order by p.ord)
      from public.dance_moves m join public.dance_prices p using (move) where m.user_id = uid), '[]'::jsonb),
    'prices', coalesce((select jsonb_agg(jsonb_build_object('move', p.move, 'level', p.level, 'price', p.price, 'days', p.days) order by p.ord)
      from public.dance_prices p where p.on_sale), '[]'::jsonb));
end $$;
revoke all on function public.dance_mine() from public, anon;
grant execute on function public.dance_mine() to authenticated;

-- Pay for a lesson. → { status: 'ok', move, price, coins, ver } or status
-- signin, bad, closed, move (no such move, or not taught now), owned (paid for already),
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
  if not (select open and (not ops_only or public.am_operator()) from public.dance_settings where id = 1) then return jsonb_build_object('status', 'closed'); end if;
  select * into pr from public.dance_prices where move = p_move and on_sale;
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

-- Today's lesson was danced. → { status: 'ok', move, days, need } or
-- signin, unpaid, today (today's lesson of this move is done already).
create or replace function public.dance_pass(p_move text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  m public.dance_moves;
  v_need int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if not (select open and (not ops_only or public.am_operator()) from public.dance_settings where id = 1) then return jsonb_build_object('status', 'closed'); end if;
  select * into m from public.dance_moves where user_id = uid and move = p_move for update;
  if not found then return jsonb_build_object('status', 'unpaid'); end if;
  select days into v_need from public.dance_prices where move = p_move;
  if m.days >= v_need then
    return jsonb_build_object('status', 'ok', 'move', p_move, 'days', v_need, 'need', v_need);
  end if;
  if m.last_day = today then return jsonb_build_object('status', 'today', 'days', m.days, 'need', v_need); end if;
  update public.dance_moves set days = days + 1, last_day = today,
    passed_at = case when days + 1 >= v_need then now() else null end
    where user_id = uid and move = p_move returning * into m;
  return jsonb_build_object('status', 'ok', 'move', p_move, 'days', m.days, 'need', v_need);
end $$;
revoke all on function public.dance_pass(text) from public, anon;
grant execute on function public.dance_pass(text) to authenticated;

-- Operators: master a move at once, for testing (no payment, every day
-- done). → { status: 'ok', move, days, need } or signin, operator, move.
create or replace function public.dance_master(p_move text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_need int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if not public.am_operator() then return jsonb_build_object('status', 'operator'); end if;
  select days into v_need from public.dance_prices where move = p_move;
  if not found then return jsonb_build_object('status', 'move'); end if;
  insert into public.dance_moves (user_id, move, op_id, price, days, last_day, passed_at)
    values (uid, p_move, gen_random_uuid(), 0, v_need, (now() at time zone 'Asia/Seoul')::date, now())
    on conflict (user_id, move) do update set days = v_need, passed_at = coalesce(public.dance_moves.passed_at, now());
  return jsonb_build_object('status', 'ok', 'move', p_move, 'days', v_need, 'need', v_need);
end $$;
revoke all on function public.dance_master(text) from public, anon;
grant execute on function public.dance_master(text) to authenticated;

notify pgrst, 'reload schema';
