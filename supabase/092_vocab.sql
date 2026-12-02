-- 092: word study at the Hyojae University academy (단어 외우기, Yozi 2026-12-02).
-- Run once, after 091: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 015_wallet.sql and 018_won.sql (and 010 for
-- player_country_days).
--
-- Players learn beginner words of a language they are studying: people
-- playing in Korean pick English, Japanese or Chinese; everyone else picks
-- Korean. The words themselves are in the game (src/data/words/<lang>.js);
-- this file only knows how many each language has, so a word is its number
-- in that list (0, 1, 2…). The lists only ever grow at the end.
--
-- How a word is learned (steps):
--   new word  the card shows its meaning, then a 4-choice question.
--             Right → step 1 (learned today). Wrong → it stays new.
--   step 1 → 2  right again the next day (or any day after)
--   step 2 → 3  right again 2 days after that
--   step 3 → 4  right again 4 days after that: the word is memorised (외움)
--             and pays vocab_settings.pay (₩5,000) once, with a receipt in
--             coin_ledger (kind 'vocab', note 'vocab:<lang>:<word>').
--   A wrong answer on a review sends the word back to step 1 from today.
-- So a word needs 4 right answers over at least 7 days (1, 3 and 7 days
-- after it was first learned), and pays once ever.
--
-- The server picks every question (reviews that are due first, then the
-- next new word) and checks every answer, so the browser can't skip ahead:
--   vocab_info(lang)                 my words in that language
--   vocab_next(lang)                 the next question: { word, choices[4], kind }
--   vocab_answer(request, lang, pick) the answer: right?, the word's step, paid
-- Against macros: at most vocab_settings.new_per_day new words a day in each
-- language (default 50; reviews are not limited), an answer faster than
-- min_ms after its question doesn't count, and one question is open at a
-- time. Nobody can study their own language: the country the game last
-- reported (player_country_days, guessed from the time zone) decides (KR →
-- not Korean, JP → not Japanese, CN/TW/HK/MO → not Chinese, US/GB/CA/AU/NZ/IE
-- → not English). 'vocab' receipts don't count towards
-- wallet_settings.earn_day_max (effort income has no daily cap, Yozi
-- 2026-11-21).
--
-- Operator:
--   Pay, new words a day, the answer speed limit, switch: vocab_settings.
--   More words in a language (after the game's list grows):
--     update public.vocab_langs set n = 1000 where lang = 'ko';
--   What study paid today:
--     select split_part(note, ':', 2) lang, count(*), sum(n) from public.coin_ledger
--     where kind = 'vocab' and at >= public.kst_day_start() group by 1;

create table if not exists public.vocab_langs (
  lang text primary key check (lang in ('ko', 'en', 'ja', 'zh')),
  n int not null check (n between 0 and 100000)
);
insert into public.vocab_langs (lang, n) values ('ko', 500), ('en', 500), ('ja', 500), ('zh', 500)
  on conflict (lang) do nothing;
alter table public.vocab_langs enable row level security;
revoke all on public.vocab_langs from anon, authenticated;

create table if not exists public.vocab_settings (
  id int primary key default 1 check (id = 1),
  open boolean not null default true,
  pay int not null default 5000 check (pay between 0 and 1000000),
  new_per_day int not null default 50 check (new_per_day between 0 and 10000),
  min_ms int not null default 800 check (min_ms between 0 and 60000)
);
insert into public.vocab_settings (id) values (1) on conflict (id) do nothing;
alter table public.vocab_settings enable row level security;
revoke all on public.vocab_settings from anon, authenticated;

create table if not exists public.vocab_words (
  user_id uuid not null references auth.users (id) on delete cascade,
  lang text not null,
  word int not null check (word >= 0),
  step smallint not null check (step between 1 and 4),
  first_day date not null, -- the Korean day it was first learned (counts towards new_per_day)
  last_day date not null,  -- the Korean day of the last right answer (or of a reset)
  primary key (user_id, lang, word)
);
alter table public.vocab_words enable row level security;
revoke all on public.vocab_words from anon, authenticated;

-- The one open question of each player, and the answer once given (so a
-- retried answer gets the same reply).
create table if not exists public.vocab_open (
  user_id uuid primary key references auth.users (id) on delete cascade,
  lang text not null,
  word int not null,
  choices int[] not null,
  is_new boolean not null,
  at timestamptz not null default now(),
  req uuid,
  res jsonb
);
alter table public.vocab_open enable row level security;
revoke all on public.vocab_open from anon, authenticated;

-- Days to wait after step s before the next right answer counts.
create or replace function public.vocab_gap(s int) returns int
language sql immutable as $$ select case s when 1 then 1 when 2 then 2 when 3 then 4 else 100000 end $$;

-- 'own' when this player may not study p_lang (it's their country's language).
create or replace function public.vocab_own(uid uuid, p_lang text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case p_lang
      when 'ko' then c.country = 'KR'
      when 'ja' then c.country = 'JP'
      when 'zh' then c.country in ('CN', 'TW', 'HK', 'MO')
      when 'en' then c.country in ('US', 'GB', 'CA', 'AU', 'NZ', 'IE')
      else false end
    from public.player_country_days c where c.user_id = uid order by c.day desc limit 1), false);
$$;
revoke all on function public.vocab_own(uuid, text) from public, anon, authenticated;

-- My words in p_lang: { status: 'ok', n, pay, cap, today (new words learned
-- today), due (reviews waiting now), own, words: [[word, step, last_day]] }.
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
    'today', (select count(*) from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.first_day = today),
    'due', (select count(*) from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.step < 4
      and w.word < v_n and w.last_day + public.vocab_gap(w.step) <= today),
    'words', coalesce((select jsonb_agg(jsonb_build_array(w.word, w.step, w.last_day) order by w.word)
      from public.vocab_words w where w.user_id = uid and w.lang = p_lang), '[]'::jsonb));
end $$;
revoke all on function public.vocab_info(text) from public, anon;
grant execute on function public.vocab_info(text) to authenticated;

-- The next question in p_lang: { status: 'ok', word, choices (4 word
-- numbers, the answer among them), kind: 'review' | 'new', step } or status
-- signin, lang, closed, own, nosave, cap (today's new words are done and no
-- review is due), done (every word memorised).
create or replace function public.vocab_next(p_lang text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  cfg public.vocab_settings;
  v_n int;
  v_word int;
  v_step int := 0;
  v_new boolean := false;
  v_choices int[];
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select n into v_n from public.vocab_langs where lang = p_lang;
  if not found or v_n < 4 then return jsonb_build_object('status', 'lang'); end if;
  select * into cfg from public.vocab_settings where id = 1;
  if not cfg.open then return jsonb_build_object('status', 'closed'); end if;
  if public.vocab_own(uid, p_lang) then return jsonb_build_object('status', 'own'); end if;
  if not exists (select 1 from public.wallets where user_id = uid) then return jsonb_build_object('status', 'nosave'); end if;

  select w.word, w.step into v_word, v_step from public.vocab_words w
    where w.user_id = uid and w.lang = p_lang and w.step < 4 and w.word < v_n
      and w.last_day + public.vocab_gap(w.step) <= today
    order by w.last_day, w.word limit 1;
  if v_word is null then
    if (select count(*) from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.first_day = today) >= cfg.new_per_day then
      return jsonb_build_object('status', 'cap');
    end if;
    select g into v_word from generate_series(0, v_n - 1) g
      where not exists (select 1 from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.word = g)
      order by g limit 1;
    if v_word is null then
      if exists (select 1 from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.step < 4) then
        return jsonb_build_object('status', 'cap'); -- every word started; reviews come on later days
      end if;
      return jsonb_build_object('status', 'done');
    end if;
    v_new := true;
    v_step := 0;
  end if;

  select array_agg(x order by random()) into v_choices from (
    select v_word as x
    union all
    (select g from generate_series(0, v_n - 1) g where g <> v_word order by random() limit 3)
  ) c;
  insert into public.vocab_open (user_id, lang, word, choices, is_new, at, req, res)
    values (uid, p_lang, v_word, v_choices, v_new, now(), null, null)
    on conflict (user_id) do update set lang = excluded.lang, word = excluded.word, choices = excluded.choices,
      is_new = excluded.is_new, at = excluded.at, req = null, res = null;
  return jsonb_build_object('status', 'ok', 'word', v_word, 'choices', to_jsonb(v_choices),
    'kind', case when v_new then 'new' else 'review' end, 'step', v_step);
end $$;
revoke all on function public.vocab_next(text) from public, anon;
grant execute on function public.vocab_next(text) to authenticated;

-- Answer the open question with p_pick (a word number). → { status: 'ok',
-- right, word (the answer), step (the word's step now; 0 = still new), next
-- (the Korean day its next review opens, or null), paid (won, 0 or the
-- pay), coins, ver } or status signin, none (no open question), fast (too
-- quick: ask again), nosave.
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

  v_res := jsonb_build_object('status', 'ok', 'right', v_right, 'word', q.word, 'step', v_step,
    'next', case when v_step between 1 and 3 then to_jsonb(v_last + public.vocab_gap(v_step)) else null end,
    'paid', v_paid, 'coins', w.coins, 'ver', w.ver);
  update public.vocab_open set req = p_request_id, res = v_res where user_id = uid;
  return v_res;
end $$;
revoke all on function public.vocab_answer(uuid, text, int) from public, anon;
grant execute on function public.vocab_answer(uuid, text, int) to authenticated;

notify pgrst, 'reload schema';
