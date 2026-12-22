-- 101: word study streak (연속 공부, Yozi 2026-12-04).
-- Run once, after 094: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again.
--
-- A day counts towards the streak once the player answers
-- vocab_settings.streak_need (10) word-study questions that Korean day, in
-- any language or level (right or wrong; a too-fast answer doesn't count).
-- Days in a row make the streak; a day missed starts it again from 1. Every
-- streak_every (7) days in a row (7, 14, 21…) pays streak_pay (₩30,000),
-- with a receipt in coin_ledger (kind 'vocab', note 'vocab:streak:<days>';
-- like word pay it doesn't count towards wallet_settings.earn_day_max).
-- Yozi picked "7일 연속마다 3만원" on 2026-12-04.
--
-- vocab_answer is the one from 092 with the streak added at the end; its
-- reply also has bonus (won, 0 or the pay), streak (days), up (today just
-- became a streak day) and today_n. vocab_info's reply gets streak:
-- { days (0 when broken), best, today_n, need, every, pay }.
--
-- Operator:
--   Change the rule:  update public.vocab_settings set streak_need = 10, streak_every = 7, streak_pay = 30000;
--   Streak bonuses paid today:
--     select count(*), sum(n) from public.coin_ledger
--     where kind = 'vocab' and note like 'vocab:streak:%' and at >= public.kst_day_start();

alter table public.vocab_settings add column if not exists streak_need int not null default 10 check (streak_need between 1 and 1000);
alter table public.vocab_settings add column if not exists streak_every int not null default 7 check (streak_every between 0 and 365);
alter table public.vocab_settings add column if not exists streak_pay int not null default 30000 check (streak_pay between 0 and 1000000);

create table if not exists public.vocab_streak (
  user_id uuid primary key references auth.users (id) on delete cascade,
  day date,                         -- the last Korean day that counted
  days int not null default 0,      -- days in a row up to `day`
  best int not null default 0,
  today date,                       -- the Korean day today_n is for
  today_n int not null default 0    -- questions answered that day
);
alter table public.vocab_streak enable row level security;
revoke all on public.vocab_streak from anon, authenticated;

-- The streak as the player sees it now (days 0 once a day was missed).
create or replace function public.vocab_streak_info(uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'days', case when s.day >= (now() at time zone 'Asia/Seoul')::date - 1 then s.days else 0 end,
    'best', coalesce(s.best, 0),
    'today_n', case when s.today = (now() at time zone 'Asia/Seoul')::date then s.today_n else 0 end,
    'done', coalesce(s.day = (now() at time zone 'Asia/Seoul')::date, false),
    'need', c.streak_need, 'every', c.streak_every, 'pay', c.streak_pay)
  from public.vocab_settings c left join public.vocab_streak s on s.user_id = uid
  where c.id = 1;
$$;
revoke all on function public.vocab_streak_info(uuid) from public, anon, authenticated;

-- As in 094, with streak added.
create or replace function public.vocab_info(p_lang text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  cfg public.vocab_settings;
  v_n int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select n into v_n from public.vocab_langs where lang = p_lang;
  if not found then return jsonb_build_object('status', 'lang'); end if;
  select * into cfg from public.vocab_settings where id = 1;
  return jsonb_build_object('status', 'ok', 'n', v_n, 'pay', cfg.pay, 'cap', cfg.new_per_day, 'open', cfg.open,
    'own', public.vocab_own(uid, p_lang),
    'today', public.vocab_new_today(uid, p_lang),
    'streak', public.vocab_streak_info(uid),
    'due', (select count(*) from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.step < 4
      and w.word < v_n and w.last_day + public.vocab_gap(w.step) <= today),
    'words', coalesce((select jsonb_agg(jsonb_build_array(w.word, w.step, w.last_day) order by w.word)
      from public.vocab_words w where w.user_id = uid and w.lang = p_lang), '[]'::jsonb));
end $$;
revoke all on function public.vocab_info(text) from public, anon;
grant execute on function public.vocab_info(text) to authenticated;

-- As in 092, with the streak at the end.
create or replace function public.vocab_answer(p_request_id uuid, p_lang text, p_pick int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  cfg public.vocab_settings;
  q public.vocab_open;
  w public.wallets;
  v_row public.vocab_words;
  v_right boolean;
  v_step int := 0;
  v_paid int := 0;
  v_last date := today;
  v_res jsonb;
  st public.vocab_streak;
  v_bonus int := 0;
  v_up boolean := false;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.vocab_settings where id = 1;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;
  select * into q from public.vocab_open where user_id = uid for update;
  if not found or q.lang is distinct from p_lang then return jsonb_build_object('status', 'none'); end if;
  if q.req is not null then
    if q.req = p_request_id then return q.res; end if;
    return jsonb_build_object('status', 'none');
  end if;
  if now() - q.at < make_interval(secs => cfg.min_ms / 1000.0) then
    delete from public.vocab_open where user_id = uid;
    return jsonb_build_object('status', 'fast');
  end if;
  if now() - q.at > interval '30 minutes' then
    delete from public.vocab_open where user_id = uid;
    return jsonb_build_object('status', 'none');
  end if;

  v_right := p_pick = q.word;
  select * into v_row from public.vocab_words where user_id = uid and lang = p_lang and word = q.word for update;
  if not found then
    if v_right then
      insert into public.vocab_words (user_id, lang, word, step, first_day, last_day)
        values (uid, p_lang, q.word, 1, today, today) on conflict do nothing;
      v_step := 1;
    end if;
  elsif v_row.step < 4 then
    if v_right and v_row.last_day + public.vocab_gap(v_row.step) <= today then
      v_step := v_row.step + 1;
    elsif v_right then
      v_step := v_row.step; -- not due yet (asked again on the same day): no change
      v_last := v_row.last_day;
    else
      v_step := 1;
    end if;
    update public.vocab_words set step = v_step,
      last_day = case when v_step <> v_row.step or not v_right then today else last_day end
      where user_id = uid and lang = p_lang and word = q.word;
    if v_step = 4 and cfg.pay > 0 then
      v_paid := cfg.pay;
      update public.wallets set coins = coins + v_paid, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
        values (uid, p_request_id, 'vocab', v_paid, v_paid, 'ok', 'vocab:' || p_lang || ':' || q.word, w.coins);
    end if;
  else
    v_step := 4;
  end if;

  -- The study streak: every answer counts towards today's streak_need; the
  -- one that reaches it makes today a streak day, and every streak_every
  -- days in a row pays streak_pay with its own receipt.
  insert into public.vocab_streak (user_id) values (uid) on conflict (user_id) do nothing;
  select * into st from public.vocab_streak where user_id = uid for update;
  if st.today is distinct from today then st.today := today; st.today_n := 0; end if;
  st.today_n := st.today_n + 1;
  if st.today_n >= cfg.streak_need and st.day is distinct from today then
    st.days := case when st.day = today - 1 then st.days + 1 else 1 end;
    st.day := today;
    st.best := greatest(st.best, st.days);
    v_up := true;
    if cfg.streak_every > 0 and st.days % cfg.streak_every = 0 and cfg.streak_pay > 0 then
      v_bonus := cfg.streak_pay;
      update public.wallets set coins = coins + v_bonus, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
        values (uid, gen_random_uuid(), 'vocab', v_bonus, v_bonus, 'ok', 'vocab:streak:' || st.days, w.coins);
    end if;
  end if;
  update public.vocab_streak set today = st.today, today_n = st.today_n, day = st.day, days = st.days, best = st.best
    where user_id = uid;

  v_res := jsonb_build_object('status', 'ok', 'right', v_right, 'word', q.word, 'step', v_step,
    'next', case when v_step between 1 and 3 then to_jsonb(v_last + public.vocab_gap(v_step)) else null end,
    'paid', v_paid, 'bonus', v_bonus, 'streak', st.days, 'up', v_up, 'today_n', st.today_n,
    'coins', w.coins, 'ver', w.ver);
  update public.vocab_open set req = p_request_id, res = v_res where user_id = uid;
  return v_res;
end $$;
revoke all on function public.vocab_answer(uuid, text, int) from public, anon;
grant execute on function public.vocab_answer(uuid, text, int) to authenticated;

notify pgrst, 'reload schema';
