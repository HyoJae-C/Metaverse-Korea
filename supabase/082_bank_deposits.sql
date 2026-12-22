-- 082: Seoul Bank savings become two accounts (Yozi 2026-12-02):
--   입출금 통장 (savings): put in and take out any time; interest once a
--     week, every Monday 00:00 KST, on the LOWEST amount that was in it
--     during the week before (money put in on Sunday night earns nothing
--     until it has stayed a whole week). 2.6% a year: 0.05% a week.
--   정기예금 (term deposits): money moved from the savings account and
--     locked for 2, 4, 12 or 24 weeks or a year (52 weeks), at 5%, 6%, 8%, 10% or
--     13% a year. When it ends, the money and its interest go back into the
--     savings account. Taken out early: only the money comes back, no
--     interest.
-- No cap on how much earns interest any more ("상한을 없애고", and the
-- rates are near real banks' instead: on 2026-12-02 the richest player had
-- 6.7 million and nine in ten had under 1.1 million).
--
-- Run once, after 078_savings.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Rules (wallet_settings, change without a release):
--   savings_rate   0.0005   interest a week on the savings account
--   savings_cap    0        0: no cap (else interest is paid on at most this
--                           much, and the account holds at most this much)
--   deposit_rates  {"2":0.05,"4":0.06,"12":0.08,"24":0.10,"52":0.13}
--                           weeks → interest a YEAR; a term earns
--                           rate × weeks / 52 of what was put in
--   deposit_min    10000    smallest term deposit
--   update public.wallet_settings set savings_rate = 0.0005 where id = 1;
--   update public.wallet_settings set deposit_rates = '{"2":0.05,"4":0.06,"12":0.08,"24":0.10,"52":0.13}' where id = 1;
--
--   savings_status()            { status, open, amount, low, week (interest
--                                 next Monday on what's in now), next (that
--                                 Monday), new, total, last, rate, cap,
--                                 rates, min, deposits: [{ id, n, weeks,
--                                 rate, interest, ends, left (seconds) }] }
--   savings_move(op, n)         as in 078 (wallet ↔ savings account)
--   deposit_open(op, weeks, n)  savings account → a new term deposit
--   deposit_break(id)           a term deposit → the savings account, early
--                               (no interest)
-- Moves inside the bank (account ↔ deposits) don't touch the wallet, so
-- they're not coin_ledger lines. What a deposit earns is counted in
-- interest_total like the account's.
--
-- Who has what: select p.name, s.amount, (select sum(n) from public.deposits d
--   where d.user_id = s.user_id and d.status = 'open') locked, s.interest_total
--   from public.savings s left join public.player_names p on p.user_id = s.user_id
--   order by s.amount desc limit 50;

alter table public.wallet_settings add column if not exists deposit_rates jsonb not null
  default '{"2":0.05,"4":0.06,"12":0.08,"24":0.10,"52":0.13}';
alter table public.wallet_settings add column if not exists deposit_min bigint not null default 10000;

-- Pay what 078 owed up to today the old way (0.1% a day) before the rules
-- change, once: only rows that have no week yet.
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'savings' and column_name = 'week') then
    perform public.savings_settle(user_id) from public.savings;
  end if;
end $$;

alter table public.savings add column if not exists week date;          -- interest paid up to this Monday
alter table public.savings add column if not exists week_from date;     -- this week counts from here (a part week: the first one)
alter table public.savings add column if not exists week_low bigint;    -- the least that was in it since `week`
update public.savings set week = (now() at time zone 'Asia/Seoul')::date
    - (extract(isodow from (now() at time zone 'Asia/Seoul')::date)::int - 1),
  week_from = (now() at time zone 'Asia/Seoul')::date, week_low = amount
  where week is null;

-- The new rates. (Only the first time: a rate Yozi changes later stays.)
do $$ begin
  if exists (select 1 from public.wallet_settings where id = 1 and savings_rate = 0.001 and savings_cap = 5000000) then
    update public.wallet_settings set savings_rate = 0.0005, savings_cap = 0 where id = 1;
  end if;
end $$;
alter table public.wallet_settings alter column savings_rate set default 0.0005;
alter table public.wallet_settings alter column savings_cap set default 0;

create table if not exists public.deposits (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  op_id uuid not null unique,                -- the open request's id (sent twice, opened once)
  n bigint not null check (n > 0),
  weeks int not null check (weeks > 0),
  rate numeric not null,                     -- a year, when opened
  interest bigint not null,                  -- what it pays at the end
  started timestamptz not null default now(),
  ends timestamptz not null,
  status text not null default 'open' check (status in ('open', 'paid', 'broken')),
  closed_at timestamptz
);
create index if not exists deposits_open on public.deposits (user_id) where status = 'open';
alter table public.deposits enable row level security;
revoke all on public.deposits from anon, authenticated;

-- Pay what's due on p_uid's savings (Mondays since last time, and term
-- deposits that have ended), and lock the row. Called before every look
-- or move, so there's no timer job.
create or replace function public.savings_settle(p_uid uuid) returns public.savings
language plpgsql security definer set search_path = public as $$
declare
  s public.wallet_settings;
  v public.savings;
  today date := (now() at time zone 'Asia/Seoul')::date;
  mon date := today - (extract(isodow from today)::int - 1);
  cap bigint;
  a bigint;
  inc bigint;
  got bigint := 0;
  d record;
  i int;
begin
  select * into s from public.wallet_settings where id = 1;
  cap := case when coalesce(s.savings_cap, 0) > 0 then s.savings_cap else 9000000000000000 end;
  insert into public.savings (user_id, day, week, week_from, week_low) values (p_uid, today, mon, today, 0)
    on conflict (user_id) do nothing;
  select * into v from public.savings where user_id = p_uid for update;
  if v.week is null then -- (a row 082 hadn't seen)
    update public.savings set week = mon, week_from = today, week_low = amount where user_id = p_uid returning * into v;
  end if;
  a := v.amount;

  -- Mondays passed: the first week pays on its lowest amount (and only for
  -- the days it counted from), each later one on all of it (nothing moved).
  if v.week < mon then
    inc := floor(least(coalesce(v.week_low, 0), cap) * s.savings_rate
                 * least(7, (v.week + 7) - greatest(v.week_from, v.week)) / 7.0)::bigint;
    a := a + greatest(inc, 0);
    got := got + greatest(inc, 0);
    for i in 1 .. least((mon - (v.week + 7)) / 7, 104) loop
      inc := floor(least(a, cap) * s.savings_rate)::bigint;
      exit when inc <= 0;
      a := a + inc;
      got := got + inc;
    end loop;
  end if;

  -- Term deposits that have ended: the money and its interest come back.
  for d in select * from public.deposits where user_id = p_uid and status = 'open' and ends <= now() order by id for update loop
    update public.deposits set status = 'paid', closed_at = now() where id = d.id;
    a := a + d.n + d.interest;
    got := got + d.interest;
  end loop;

  if a <> v.amount or v.week < mon then
    update public.savings set amount = a, day = today,
      week_low = case when v.week < mon then a else week_low end,
      week_from = case when v.week < mon then mon else week_from end,
      week = greatest(week, mon),
      interest_total = interest_total + got,
      last_interest = case when got > 0 then got else last_interest end, updated_at = now()
      where user_id = p_uid returning * into v;
  end if;
  return v;
end $$;
revoke all on function public.savings_settle(uuid) from public, anon, authenticated;

drop function if exists public.savings_status();
create or replace function public.savings_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  v public.savings;
  v_before bigint;
  cap bigint;
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into s from public.wallet_settings where id = 1;
  cap := case when coalesce(s.savings_cap, 0) > 0 then s.savings_cap else 9000000000000000 end;
  select coalesce((select interest_total from public.savings where user_id = uid), 0) into v_before;
  v := public.savings_settle(uid);
  return jsonb_build_object('status', 'ok', 'open', s.savings_open, 'new', v.interest_total - v_before,
    'amount', v.amount, 'low', v.week_low,
    'week', floor(least(v.week_low, cap) * s.savings_rate * least(7, (v.week + 7) - greatest(v.week_from, v.week)) / 7.0)::bigint,
    'next', to_char(v.week + 7, 'YYYY-MM-DD'),
    'total', v.interest_total, 'last', v.last_interest, 'rate', s.savings_rate, 'cap', coalesce(s.savings_cap, 0),
    'rates', s.deposit_rates, 'min', s.deposit_min,
    'deposits', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'n', d.n, 'weeks', d.weeks, 'rate', d.rate,
        'interest', d.interest, 'ends', d.ends, 'left', greatest(0, floor(extract(epoch from d.ends - now())))::bigint) order by d.ends)
      from public.deposits d where d.user_id = uid and d.status = 'open'), '[]'::jsonb));
end $$;
revoke all on function public.savings_status() from public, anon;
grant execute on function public.savings_status() to authenticated;

-- Wallet ↔ savings account (as 078, with the week's lowest amount kept
-- and the cap only when there is one).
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

  if exists (select 1 from public.coin_ledger l where l.user_id = uid and l.op_id = p_op) then
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount);
  end if;

  if p_n > 0 then
    if coalesce(s.savings_cap, 0) > 0 and v.amount + p_n > s.savings_cap then return jsonb_build_object('status', 'full', 'amount', v.amount); end if;
    if w.coins < p_n then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount); end if;
  elsif v.amount < -p_n then
    return jsonb_build_object('status', 'short', 'amount', v.amount);
  end if;

  update public.wallets set coins = coins - p_n, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  update public.savings set amount = amount + p_n, week_low = least(week_low, amount + p_n), updated_at = now()
    where user_id = uid returning * into v;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
    values (uid, p_op, case when p_n > 0 then 'save_in' else 'save_out' end, -p_n, -p_n, 'ok',
            case when p_n > 0 then 'savings in' else 'savings out' end, w.coins, 'bank');
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'amount', v.amount);
end $$;
revoke all on function public.savings_move(uuid, bigint) from public, anon;
grant execute on function public.savings_move(uuid, bigint) to authenticated;

-- Savings account → a new term deposit. { status, amount (account), id }:
-- ok, closed, weeks (not a term on offer), amount (under deposit_min),
-- short (not that much in the account), bad, signin.
create or replace function public.deposit_open(p_op uuid, p_weeks int, p_n bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  v public.savings;
  r numeric;
  d public.deposits;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  select * into s from public.wallet_settings where id = 1;
  if not s.savings_open then return jsonb_build_object('status', 'closed'); end if;
  r := (s.deposit_rates ->> p_weeks::text)::numeric;
  if p_weeks is null or r is null or r < 0 then return jsonb_build_object('status', 'weeks'); end if;
  v := public.savings_settle(uid);
  select * into d from public.deposits where op_id = p_op;
  if found then return jsonb_build_object('status', 'ok', 'amount', v.amount, 'id', d.id); end if; -- (a retry)
  if p_n is null or p_n < s.deposit_min or p_n > 2000000000 then return jsonb_build_object('status', 'amount', 'min', s.deposit_min); end if;
  if v.amount < p_n then return jsonb_build_object('status', 'short', 'amount', v.amount); end if;
  update public.savings set amount = amount - p_n, week_low = least(week_low, amount - p_n), updated_at = now()
    where user_id = uid returning * into v;
  insert into public.deposits (user_id, op_id, n, weeks, rate, interest, ends)
    values (uid, p_op, p_n, p_weeks, r, floor(p_n * r * p_weeks / 52.0)::bigint, now() + make_interval(weeks => p_weeks))
    returning * into d;
  return jsonb_build_object('status', 'ok', 'amount', v.amount, 'id', d.id);
end $$;
revoke all on function public.deposit_open(uuid, int, bigint) from public, anon;
grant execute on function public.deposit_open(uuid, int, bigint) to authenticated;

-- A term deposit back to the savings account before it ends: the money
-- only. { status, amount }: ok, gone (not mine, or already over), signin.
create or replace function public.deposit_break(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v public.savings;
  d public.deposits;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  v := public.savings_settle(uid); -- (pays it in full if it has just ended)
  select * into d from public.deposits where id = p_id and user_id = uid and status = 'open' for update;
  if not found then return jsonb_build_object('status', 'gone', 'amount', v.amount); end if;
  update public.deposits set status = 'broken', closed_at = now() where id = d.id;
  update public.savings set amount = amount + d.n, updated_at = now() where user_id = uid returning * into v;
  return jsonb_build_object('status', 'ok', 'amount', v.amount);
end $$;
revoke all on function public.deposit_break(bigint) from public, anon;
grant execute on function public.deposit_break(bigint) to authenticated;

-- Check (as a player): select public.savings_status();
