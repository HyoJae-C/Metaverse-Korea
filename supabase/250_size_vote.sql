-- 250: the vote on Seongsu Square: the city's size until now, or the new one
-- (Yozi 2026-12-26: "성수광장에 투표창만들어줘. 그전이랑 현재 비율 뭐가 더
-- 좋은지 1인당 1번씩"). One vote for each account, checked here; it can't be
-- changed. Nothing is paid and nothing is won.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again (votes stay). Needs 009 (am_operator).
--
-- The vote starts CLOSED: the game shows no vote board until
--   update public.polls set open = true where id = 'size-2026-12';
-- and hides it again with open = false.
--
-- The result (operators also see the counts in the game before voting):
--   select case choice when 0 then 'before' else 'new' end as pick,
--          count(*) as votes,
--          count(*) filter (where not guest) as google,
--          count(*) filter (where guest) as guests,
--          count(*) filter (where tried) as walked_the_new_size
--   from public.poll_votes where poll = 'size-2026-12' group by 1;
-- A guest who clears the browser gets a new account and could vote again,
-- so look at the google column too.

begin;

create table if not exists public.polls (
  id text primary key,
  choices smallint not null check (choices between 2 and 10),
  open boolean not null default false
);
create table if not exists public.poll_votes (
  poll text not null references public.polls (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  choice smallint not null,
  guest boolean not null,  -- a guest account when voting
  tried boolean not null,  -- had walked the new size in that browser (as the game says)
  at timestamptz not null default now(),
  primary key (poll, user_id) -- one vote for each account
);
alter table public.polls enable row level security; -- only the functions below touch them
alter table public.poll_votes enable row level security;
revoke all on public.polls, public.poll_votes from anon, authenticated;

insert into public.polls (id, choices) values ('size-2026-12', 2) on conflict (id) do nothing;

-- { open, mine (my choice or null), counts ([n, n], or null until I have
-- voted, so nobody votes along with the crowd; operators always see them) }
create or replace function public.poll_state(p_poll text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p public.polls;
  v_mine smallint;
  v_counts jsonb;
begin
  select * into p from public.polls where id = p_poll;
  if uid is null or not found then return jsonb_build_object('open', false, 'mine', null, 'counts', null); end if;
  select choice into v_mine from public.poll_votes where poll = p.id and user_id = uid;
  if v_mine is not null or public.am_operator() then
    select jsonb_agg((select count(*) from public.poll_votes v where v.poll = p.id and v.choice = c) order by c)
      into v_counts from generate_series(0, p.choices - 1) as c;
  end if;
  return jsonb_build_object('open', p.open, 'mine', v_mine, 'counts', v_counts);
end $$;
revoke all on function public.poll_state(text) from public, anon;
grant execute on function public.poll_state(text) to authenticated;

-- Votes once. { status: 'ok' | 'already' | 'closed' | 'choice' | 'signin', …poll_state }
create or replace function public.poll_vote(p_poll text, p_choice int, p_tried boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p public.polls;
  v_status text := 'ok';
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into p from public.polls where id = p_poll;
  if not found or not p.open then return jsonb_build_object('status', 'closed'); end if;
  if p_choice is null or p_choice < 0 or p_choice >= p.choices then return jsonb_build_object('status', 'choice'); end if;
  insert into public.poll_votes (poll, user_id, choice, guest, tried)
    values (p.id, uid, p_choice, coalesce((select is_anonymous from auth.users where id = uid), true), coalesce(p_tried, false))
    on conflict (poll, user_id) do nothing;
  if not found then v_status := 'already'; end if;
  return jsonb_build_object('status', v_status) || public.poll_state(p_poll);
end $$;
revoke all on function public.poll_vote(text, int, boolean) from public, anon;
grant execute on function public.poll_vote(text, int, boolean) to authenticated;

commit;

notify pgrst, 'reload schema';
