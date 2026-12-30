-- 169: two regular errands (단골 부탁, 166) that didn't count what players did
-- (a player's report, 2026-12-30).
-- Run once, after 101, 150 and 166; safe to run again.
--
-- words: it counted xp_log 'vocab', which is written only when a word is
--   learned for good: its fourth right answer, a week after the first. So 15
--   new words in a day moved it by 0. Now a word counts each time it moves up
--   a step: a new word got right, or a review that was due. The academy's own
--   limits (new words a day, reviews only when due) still hold.
-- cookgame: it counted 'cook_game' only (japchae, kimbap, tteokbokki, ramen).
--   Now the other cooking classes ('cook_class') and the grill count too.
--   (The kimchi class told the server nothing; the game now sends it.)

begin;

-- One row each time a word moves up a step, only while a words errand is up.
create table if not exists public.regular_word_steps (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists regular_word_steps_user on public.regular_word_steps (user_id, at);
alter table public.regular_word_steps enable row level security;
revoke all on public.regular_word_steps from anon, authenticated;

-- Words errands already up: the words studied on the Korean days after the
-- errand went up (the day itself is left out: only days are kept). A word at
-- step 1 again after its first day was a wrong answer, so it is left out.
insert into public.regular_word_steps (user_id, at)
select b.user_id, w.last_day::timestamp at time zone 'Asia/Seoul'
  from public.regular_board b join public.vocab_words w on w.user_id = b.user_id
 where b.code = 'words' and w.last_day > (b.since at time zone 'Asia/Seoul')::date
   and (w.step > 1 or w.first_day = w.last_day)
   and not exists (select 1 from public.regular_word_steps);

create or replace function public.regular_on_word() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.step <= old.step then return new; end if;
  end if;
  insert into public.regular_word_steps (user_id)
    select new.user_id where exists (select 1 from public.regular_board where user_id = new.user_id and code = 'words');
  return new;
end $$;
revoke all on function public.regular_on_word() from public, anon, authenticated;
drop trigger if exists regular_on_word on public.vocab_words;
create trigger regular_on_word after insert or update of step on public.vocab_words
  for each row execute function public.regular_on_word();

update public.regular_kinds set xp_kind = 'word_step', what = 'words moved up a step (new or a due review)' where code = 'words';
update public.regular_kinds set ref_like = 'cook_game:%|cook_class:%|grill:%', what = 'cooking classes, stalls, ramen and the grill' where code = 'cookgame';

-- As in 166, with word steps, and ref_like may name several, split by '|'.
create or replace function public.regular_got(p_uid uuid, p_code text, p_since timestamptz) returns int
language sql stable security definer set search_path = public as $$
  select case when k.xp_kind = 'word_step'
    then (select count(*) from public.regular_word_steps s where s.user_id = p_uid and s.at >= p_since)
    else (select count(*) from public.xp_log l where l.user_id = p_uid and l.kind = k.xp_kind and l.at >= p_since
      and (k.ref_like is null or l.ref like any (string_to_array(k.ref_like, '|'))))
    end::int
  from public.regular_kinds k where k.code = p_code
$$;
revoke all on function public.regular_got(uuid, text, timestamptz) from public, anon, authenticated;

commit;
