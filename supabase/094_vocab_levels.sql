-- 094: word study levels (단계: 입문·초급·중급·고급, Yozi 2026-12-02).
-- Run once, after 092: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again.
--
-- Each level of a language is a book of its own, with its own word list in
-- the game and its own word numbers: the starter book (입문) keeps the
-- language's name ('ko', 'en', 'ja', 'zh', from 092), the others add the
-- level: 'ko1' 초급, 'ko2' 중급, 'ko3' 고급 (and en1, ja1, zh1…). The
-- functions of 092 take a book as p_lang, so nothing else changes: words,
-- the open question and the receipts (note 'vocab:ko1:<word>') are kept by
-- book. Any level can be picked from the start.
--
-- What changes here:
--   * vocab_langs takes the level books; 초급 (1,000 words each) opens now.
--   * Own language (vocab_own) looks at the language, not the book: a
--     Korean player can't study any level of Korean.
--   * New words a day (vocab_settings.new_per_day) go from 50 to 20 (Yozi
--     2026-12-02: 50 was too many; a little every day is better) and count
--     every book of a language together, so more levels don't mean more.
--
-- Operator: when 중급 or 고급 words reach the game, open them like this:
--   insert into public.vocab_langs (lang, n) values ('ko2', 1500), ('en2', 1500), ('ja2', 1500), ('zh2', 1500)
--     on conflict (lang) do update set n = excluded.n;

alter table public.vocab_langs drop constraint if exists vocab_langs_lang_check;
alter table public.vocab_langs add constraint vocab_langs_lang_check check (lang ~ '^(ko|en|ja|zh)[1-3]?$');
update public.vocab_settings set new_per_day = 20 where id = 1;
insert into public.vocab_langs (lang, n) values ('ko1', 1000), ('en1', 1000), ('ja1', 1000), ('zh1', 1000)
  on conflict (lang) do update set n = excluded.n;

-- 'own' when this player may not study p_lang (any level of their country's language).
create or replace function public.vocab_own(uid uuid, p_lang text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case left(p_lang, 2)
      when 'ko' then c.country = 'KR'
      when 'ja' then c.country = 'JP'
      when 'zh' then c.country in ('CN', 'TW', 'HK', 'MO')
      when 'en' then c.country in ('US', 'GB', 'CA', 'AU', 'NZ', 'IE')
      else false end
    from public.player_country_days c where c.user_id = uid order by c.day desc limit 1), false);
$$;
revoke all on function public.vocab_own(uuid, text) from public, anon, authenticated;

-- New words this player learned today in every book of p_lang's language.
create or replace function public.vocab_new_today(uid uuid, p_lang text) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.vocab_words w
  where w.user_id = uid and left(w.lang, 2) = left(p_lang, 2)
    and w.first_day = (now() at time zone 'Asia/Seoul')::date;
$$;
revoke all on function public.vocab_new_today(uuid, text) from public, anon, authenticated;

-- As in 092; 'today' now counts the whole language.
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
    'due', (select count(*) from public.vocab_words w where w.user_id = uid and w.lang = p_lang and w.step < 4
      and w.word < v_n and w.last_day + public.vocab_gap(w.step) <= today),
    'words', coalesce((select jsonb_agg(jsonb_build_array(w.word, w.step, w.last_day) order by w.word)
      from public.vocab_words w where w.user_id = uid and w.lang = p_lang), '[]'::jsonb));
end $$;
revoke all on function public.vocab_info(text) from public, anon;
grant execute on function public.vocab_info(text) to authenticated;

-- As in 092; the new-words cap counts the whole language.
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
    if public.vocab_new_today(uid, p_lang) >= cfg.new_per_day then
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

notify pgrst, 'reload schema';
