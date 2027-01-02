-- 240b: chat translation stops at 80% of Google's free amount.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again.
--
-- Yozi 2026-12-25: "80%만되어도 멈추게". Google translates 500,000
-- characters a month free; 80% is 400,000, and a 31-day month at 12,000 a
-- day is 372,000. So the game's daily limit goes 15,000 → 12,000 (an
-- account's own limit stays 3,000). Google's own quota is set to 13,000
-- characters a day as a hard stop behind it.

create or replace function public.chat_translate_take(p_user uuid, p_chars int) returns text
language plpgsql security definer set search_path = public as $$
declare
  everyone constant uuid := '00000000-0000-0000-0000-000000000000';
  user_max constant int := 3000;
  all_max constant int := 12000;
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
