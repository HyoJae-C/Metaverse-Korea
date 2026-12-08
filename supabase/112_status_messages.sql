-- 112: a status message on MODUTALK's Friends tab (like a messenger's):
-- up to 20 characters under my profile, shown to my friends next to my name.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 110 (player_faces), 009 (ops_check), 043 (chat_bans).
--
-- Players write it for others to read, so operators can see every one
-- (the rule: all player-to-player text is reviewable): each change is kept
-- in status_log for 90 days, listed in the operator page (Chat tab → Show →
-- Status messages). A player banned from chat can't set one.

begin;

-- A status without a picked face: the face may be empty now.
alter table public.player_faces alter column face drop not null;
alter table public.player_faces add column if not exists status text;
alter table public.player_faces drop constraint if exists player_faces_status_len;
alter table public.player_faces add constraint player_faces_status_len check (status is null or char_length(status) between 1 and 20);

create table if not exists public.status_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text, -- null = cleared
  created_at timestamptz not null default now()
);
create index if not exists status_log_created_idx on public.status_log (created_at);
alter table public.status_log enable row level security; -- only through the functions below

-- My status: the text, or null.
create or replace function public.my_status() returns text
language sql stable security definer set search_path = public as $$
  select status from public.player_faces where user_id = auth.uid();
$$;
grant execute on function public.my_status() to authenticated;

-- Set my status ('' clears it): 'ok', 'long', 'chat' (banned from chat),
-- 'rate' or 'signin'. The game filters words before sending (core/safety.js).
create or replace function public.set_my_status(p_status text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  s text := nullif(btrim(regexp_replace(coalesce(p_status, ''), '[[:cntrl:]]', ' ', 'g')), '');
  f uuid;
begin
  if me is null then return 'signin'; end if;
  if char_length(s) > 20 then return 'long'; end if;
  if exists (select 1 from public.chat_bans where user_id = me) then return 'chat'; end if;
  if (select status from public.player_faces where user_id = me) is not distinct from s then return 'ok'; end if;
  if (select count(*) from public.status_log where user_id = me and created_at > now() - interval '1 hour') >= 20 then return 'rate'; end if;
  insert into public.player_faces (user_id, status, updated_at) values (me, s, now())
  on conflict (user_id) do update set status = excluded.status, updated_at = now();
  insert into public.status_log (user_id, status) values (me, s);
  if random() < 0.02 then delete from public.status_log where created_at < now() - interval '90 days'; end if;
  for f in select x from public.my_friends(me) x loop
    perform public.friend_push(f, 'f', '{}'::jsonb);
  end loop;
  return 'ok';
end $$;
grant execute on function public.set_my_status(text) to authenticated;

-- 110's friend_list plus each person's status.
drop function if exists public.friend_list();
create function public.friend_list()
returns table (user_id uuid, name text, state text, face text, look jsonb, status text)
language sql stable security definer set search_path = public as $$
  with mine as (select f.friend_id as other from public.friends f where f.user_id = auth.uid()),
       theirs as (select f.user_id as other from public.friends f where f.friend_id = auth.uid()),
       everyone as (
         select m.other, case when m.other in (select t.other from theirs t) then 'friend' else 'outgoing' end as state from mine m
         union all
         select t.other, 'incoming' from theirs t where t.other not in (select m.other from mine m)
       )
  select e.other, coalesce(n.name, '?'), e.state, pf.face, pf.look, pf.status
  from everyone e
  left join public.player_names n on n.user_id = e.other
  left join public.player_faces pf on pf.user_id = e.other
  order by e.state, n.name;
$$;
grant execute on function public.friend_list() to authenticated;

-- The operator page's list (newest first), in the shape of ops_all_chat.
create or replace function public.ops_statuses(before_at timestamptz default null, lim int default 200)
returns table (kind text, ref bigint, at timestamptz, place text, uid uuid, name text, msg text,
               to_uid uuid, to_name text, guest boolean, banned boolean, state text)
language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(lim, 200), 1), 500);
begin
  perform public.ops_check();
  return query
    select 'status'::text, s.id, s.created_at, 'status'::text, s.user_id, coalesce(pn.name, '?'),
           coalesce(s.status, '(cleared)'), null::uuid, null::text,
           coalesce(u.is_anonymous, true), b.user_id is not null,
           case when pf.status is not distinct from s.status then 'now' else '' end
    from public.status_log s
    left join public.player_names pn on pn.user_id = s.user_id
    left join public.player_faces pf on pf.user_id = s.user_id
    left join auth.users u on u.id = s.user_id
    left join public.chat_bans b on b.user_id = s.user_id
    where before_at is null or s.created_at < before_at
    order by s.created_at desc
    limit n;
end $$;
revoke all on function public.ops_statuses(timestamptz, int) from public, anon;
grant execute on function public.ops_statuses(timestamptz, int) to authenticated;

-- Take a player's status down (the operator page's "Clear" button).
create or replace function public.ops_clear_status(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.ops_check();
  update public.player_faces set status = null, updated_at = now() where user_id = target and status is not null;
  if found then insert into public.status_log (user_id, status) values (target, null); end if;
end $$;
revoke all on function public.ops_clear_status(uuid) from public, anon;
grant execute on function public.ops_clear_status(uuid) to authenticated;

commit;
