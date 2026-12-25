-- 240: the 🌐 button on someone else's chat line (game/chat-translate.js).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again.
--
-- Yozi 2026-12-24: translate a chat line only when the reader taps 🌐 next
-- to it, into the reader's game language; never on its own. The words go to
-- Google Cloud Translation from the server function translate
-- (supabase/functions/translate/), which holds the key; the game never sees
-- it. Everything here is for that function only (service role): players
-- cannot read or call any of it.
--
-- 1. chat_translations: each line once per language, so ten players tapping
--    the same line cost one translation. Kept 7 days (the chat itself is
--    kept 90: 024, 044).
-- 2. chat_translate_use: characters sent to Google per account per day, and
--    for everyone together, so a bill can't run away. The limits are in
--    chat_translate_take(): 3,000 characters an account a day, 15,000 for
--    the whole game a day (about 450,000 a month, under Google's 500,000 a
--    month free). A line that comes from the cache costs nothing.
--
-- To see today's use:
--   select * from public.chat_translate_use where day = current_date order by chars desc;

-- ---------- 1. cache ----------
create table if not exists public.chat_translations (
  hash text not null,        -- sha-256 of the line, hex
  target text not null,      -- Google language code (ko, en, zh-CN, zh-TW …)
  source text,               -- the language Google found
  out text not null,         -- the translation
  at timestamptz not null default now(),
  primary key (hash, target)
);
alter table public.chat_translations enable row level security;
revoke all on public.chat_translations from public, anon, authenticated;

-- ---------- 2. daily use ----------
create table if not exists public.chat_translate_use (
  day date not null,
  user_id uuid not null,     -- 00000000-… is everyone together
  chars int not null default 0,
  calls int not null default 0,
  primary key (day, user_id)
);
alter table public.chat_translate_use enable row level security;
revoke all on public.chat_translate_use from public, anon, authenticated;

-- Book p_chars for p_user today. 'ok', or 'user' / 'all' when that limit
-- would be passed (nothing is booked then).
create or replace function public.chat_translate_take(p_user uuid, p_chars int) returns text
language plpgsql security definer set search_path = public as $$
declare
  everyone constant uuid := '00000000-0000-0000-0000-000000000000';
  user_max constant int := 3000;
  all_max constant int := 15000;
  mine int; total int;
begin
  if p_user is null or p_chars is null or p_chars <= 0 or p_chars > 500 then return 'bad'; end if;
  -- one at a time, so two taps can't both slip under the limit
  perform pg_advisory_xact_lock(hashtext('chat_translate_take'));
  select chars into mine from chat_translate_use where day = current_date and user_id = p_user;
  select chars into total from chat_translate_use where day = current_date and user_id = everyone;
  if coalesce(mine, 0) + p_chars > user_max then return 'user'; end if;
  if coalesce(total, 0) + p_chars > all_max then return 'all'; end if;
  insert into chat_translate_use as u (day, user_id, chars, calls) values
    (current_date, p_user, p_chars, 1), (current_date, everyone, p_chars, 1)
  on conflict (day, user_id) do update set chars = u.chars + excluded.chars, calls = u.calls + 1;
  -- now and then, drop old cache lines and old days
  if random() < 0.02 then
    delete from chat_translations where at < now() - interval '7 days';
    delete from chat_translate_use where day < current_date - 60;
  end if;
  return 'ok';
end $$;
revoke all on function public.chat_translate_take(uuid, int) from public, anon, authenticated;
grant execute on function public.chat_translate_take(uuid, int) to service_role;
grant all on public.chat_translations, public.chat_translate_use to service_role;
