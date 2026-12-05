-- 078: savings at Seoul Bank (서울은행 저축). Put won in, take it out any
-- time, and it grows 0.1% a day (Yozi 2026-12-02, "0.1로 하자 당분간").
-- Run once, after 077_bank_rules.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Rules (wallet_settings, change without a release):
--   savings_rate  0.001     interest a day (0.1%), added to the savings
--   savings_cap   5000000   savings can hold up to this much put in, and
--                           interest is paid on at most this much: 5,000 a
--                           day at most (about 150,000 a month, a day of
--                           daily missions), however rich the player is
--   savings_open  true      false: the teller doesn't offer savings
--   update public.wallet_settings set savings_rate = 0.001, savings_cap = 5000000 where id = 1;
--
-- How interest is paid: one Korean day (00:00 KST) at a time, on what was
-- in savings when the day began, worked out whenever the player next asks
-- (no timer job). Money put in today starts earning tomorrow. Up to a year
-- of missed days is paid at once.
--
-- Everyone can save (it's the player's own money and moves nobody's), so it
-- isn't behind bank_open. Savings aren't wallet money: they can't be spent
-- or sent until taken out, and 077's "keep 1,000,000 after sending" looks
-- at the wallet only.
--
--   savings_status()           { status, open, amount, today, new, total, last, rate, cap }
--   savings_move(op, n)        n > 0 puts n in, n < 0 takes -n out; op is the
--                              move's id (sending it twice moves it once)
-- Each move is a coin_ledger line (kind save_in / save_out), so it isn't
-- counted as earning or spending. Interest stays in savings (interest_total).
--
-- Who saves: select p.name, s.amount, s.interest_total from public.savings s
--   left join public.player_names p on p.user_id = s.user_id order by s.amount desc limit 50;

alter table public.wallet_settings add column if not exists savings_rate numeric not null default 0.001;
alter table public.wallet_settings add column if not exists savings_cap bigint not null default 5000000;
alter table public.wallet_settings add column if not exists savings_open boolean not null default true;

create table if not exists public.savings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  amount bigint not null default 0 check (amount >= 0),
  day date not null,                            -- interest paid up to the start of this Korean day
  interest_total bigint not null default 0,     -- all interest ever paid
  last_interest bigint not null default 0,      -- interest paid when last worked out
  updated_at timestamptz not null default now()
);
alter table public.savings enable row level security;
revoke all on public.savings from anon, authenticated;

-- Pay the days since p_uid's savings were last worked out, and lock the row.
create or replace function public.savings_settle(p_uid uuid) returns public.savings
language plpgsql security definer set search_path = public as $$
declare
  s public.wallet_settings;
  v public.savings;
  today date := (now() at time zone 'Asia/Seoul')::date;
  d int;
  a bigint;
  inc bigint;
  got bigint := 0;
begin
  select * into s from public.wallet_settings where id = 1;
  insert into public.savings (user_id, day) values (p_uid, today) on conflict (user_id) do nothing;
  select * into v from public.savings where user_id = p_uid for update;
  d := least(today - v.day, 366);
  if d > 0 then
    a := v.amount;
    for i in 1 .. d loop
      inc := floor(least(a, s.savings_cap) * s.savings_rate)::bigint;
      exit when inc <= 0;
      a := a + inc;
      got := got + inc;
    end loop;
    update public.savings set amount = a, day = today, interest_total = interest_total + got,
      last_interest = case when got > 0 then got else last_interest end, updated_at = now()
      where user_id = p_uid returning * into v;
  end if;
  return v;
end $$;
revoke all on function public.savings_settle(uuid) from public, anon, authenticated;

-- { status: 'ok', open, amount, today (interest a day on what's in now),
--   new (interest added just now, for the "your savings grew" message),
--   total (interest ever), last (interest added when last worked out), rate, cap }
create or replace function public.savings_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  v public.savings;
  v_before bigint;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into s from public.wallet_settings where id = 1;
  select coalesce((select interest_total from public.savings where user_id = uid), 0) into v_before;
  v := public.savings_settle(uid);
  return jsonb_build_object('status', 'ok', 'open', s.savings_open, 'new', v.interest_total - v_before,
    'amount', v.amount, 'today', floor(least(v.amount, s.savings_cap) * s.savings_rate)::bigint,
    'total', v.interest_total, 'last', v.last_interest, 'rate', s.savings_rate, 'cap', s.savings_cap);
end $$;
revoke all on function public.savings_status() from public, anon;
grant execute on function public.savings_status() to authenticated;

-- Put in (p_n > 0) or take out (p_n < 0). Returns { status, coins, ver,
-- amount }: status ok, closed, amount (0, or not a whole won), full (more
-- than savings_cap put in), poor (not enough in the wallet), short (not
-- that much in savings), open (no server wallet yet), bad, signin.
create or replace function public.savings_move(p_op uuid, p_n bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  v public.savings;
  w public.wallets;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  select * into s from public.wallet_settings where id = 1;
  if not s.savings_open then return jsonb_build_object('status', 'closed'); end if;
  if p_n is null or p_n = 0 or abs(p_n) > 2000000000 then return jsonb_build_object('status', 'amount'); end if;

  -- Wallet first, then savings (always this order).
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'open'); end if;
  v := public.savings_settle(uid);

  -- Done before (a retry): report it again, move nothing.
  if exists (select 1 from public.coin_ledger l where l.user_id = uid and l.op_id = p_op) then
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount);
  end if;

  if p_n > 0 then
    if v.amount + p_n > s.savings_cap then return jsonb_build_object('status', 'full', 'amount', v.amount); end if;
    if w.coins < p_n then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount); end if;
  elsif v.amount < -p_n then
    return jsonb_build_object('status', 'short', 'amount', v.amount);
  end if;

  update public.wallets set coins = coins - p_n, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  update public.savings set amount = amount + p_n, updated_at = now()
    where user_id = uid returning * into v;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
    values (uid, p_op, case when p_n > 0 then 'save_in' else 'save_out' end, -p_n, -p_n, 'ok',
            case when p_n > 0 then 'savings in' else 'savings out' end, w.coins, 'bank');
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount);
end $$;
revoke all on function public.savings_move(uuid, bigint) from public, anon;
grant execute on function public.savings_move(uuid, bigint) to authenticated;

-- Check (as a player): select public.savings_status();
