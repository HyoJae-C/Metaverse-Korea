-- 113: group chat rooms on MODUTALK (like a messenger's group chats), in
-- place of "All friends". Up to 20 people in a room (me included).
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 006 (friends), 004 (can_chat), 009 (ops_check),
-- 043 (chat_bans), 110 (player_faces) and 111 (player_reports).
--
-- How it works:
--   group_rooms: a room and its name (1–20 characters, the game filters words).
--   group_members: who is in it now. Anyone in the room can invite, but only
--     their own friends. Someone who joins sees the room from when they joined.
--   group_messages: what was said, plus grey notices (sys: 'create',
--     'invite', 'leave', 'rename'; body = the names it is about).
--   When the last person leaves, the room closes (closed_at); its messages
--   stay 90 days like friend chat, so operators can still read them (operator
--   page: Chat tab → Show → Group chats). 🚩 Report in a room keeps a copy of
--   its last 30 lines (player_reports, kind 'group').
--   New messages are pushed on each member's friend channel ('m' with room),
--   and 'f' when a room changes (made, someone joined or left, renamed).
--
-- "All friends" stops taking new messages (friend_send to nobody answers
-- 'closed'); what was said there can still be read.

begin;

create table if not exists public.group_rooms (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 20),
  owner uuid references auth.users (id) on delete set null, -- who made it
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(), -- newest message (for the list's order)
  closed_at timestamptz -- everyone left
);
create index if not exists group_rooms_closed_idx on public.group_rooms (closed_at);

create table if not exists public.group_members (
  room_id bigint not null references public.group_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

create table if not exists public.group_messages (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.group_rooms (id) on delete cascade,
  sender uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 400),
  sys text check (sys in ('create', 'invite', 'leave', 'rename')),
  created_at timestamptz not null default now()
);
create index if not exists group_messages_room_idx on public.group_messages (room_id, id);
create index if not exists group_messages_sender_idx on public.group_messages (sender, created_at);
create index if not exists group_messages_created_idx on public.group_messages (created_at);

alter table public.group_rooms enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
revoke all on public.group_rooms, public.group_members, public.group_messages from anon, authenticated;

create or replace function public.group_is_member(p_room bigint, p_who uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where room_id = p_room and user_id = p_who);
$$;
revoke all on function public.group_is_member(bigint, uuid) from public, anon, authenticated;

-- A clean room name, or null when it is empty or too long.
create or replace function public.group_clean_name(p_name text) returns text
language sql immutable set search_path = public as $$
  select case when char_length(s) between 1 and 20 then s end
  from (select btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', ' ', 'g')) as s) x;
$$;
revoke all on function public.group_clean_name(text) from public, anon, authenticated;

-- Says something in a room (a message or a notice) and pushes it to the
-- members; also_me: push it to the sender too (notices).
create or replace function public.group_post(p_room bigint, p_from uuid, p_body text, p_sys text, also_me boolean)
returns public.group_messages
language plpgsql security definer set search_path = public as $$
declare
  rec public.group_messages;
  my_name text;
  target uuid;
begin
  insert into public.group_messages (room_id, sender, body, sys) values (p_room, p_from, left(p_body, 400), p_sys) returning * into rec;
  update public.group_rooms set last_at = rec.created_at where id = p_room;
  select n.name into my_name from public.player_names n where n.user_id = p_from;
  for target in select user_id from public.group_members where room_id = p_room and (also_me or user_id <> p_from) loop
    perform public.friend_push(target, 'm', jsonb_build_object(
      'id', rec.id, 'room', p_room, 'from', p_from, 'to', null, 'name', coalesce(my_name, '?'),
      'body', rec.body, 'sys', rec.sys, 'at', rec.created_at));
  end loop;
  return rec;
end $$;
revoke all on function public.group_post(bigint, uuid, text, text, boolean) from public, anon, authenticated;

create or replace function public.group_push_all(p_room bigint) returns void
language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  for target in select user_id from public.group_members where room_id = p_room loop
    perform public.friend_push(target, 'f', '{}'::jsonb);
  end loop;
end $$;
revoke all on function public.group_push_all(bigint) from public, anon, authenticated;

-- The names of these people, joined with ", " (for notices).
create or replace function public.group_names(p_who uuid[]) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(string_agg(coalesce(n.name, '?'), ', ' order by w.ord), '')
  from unnest(p_who) with ordinality w(uid, ord)
  left join public.player_names n on n.user_id = w.uid;
$$;
revoke all on function public.group_names(uuid[]) from public, anon, authenticated;

-- My rooms, newest first, with who is in each (face and look for their pictures).
create or replace function public.group_rooms_mine()
returns table (id bigint, name text, last_at timestamptz, joined_at timestamptz, members jsonb)
language sql stable security definer set search_path = public as $$
  select r.id, r.name, r.last_at, me.joined_at,
         (select coalesce(jsonb_agg(jsonb_build_object('uid', m.user_id, 'name', coalesce(n.name, '?'), 'face', pf.face, 'look', pf.look)
                                    order by m.joined_at, m.user_id), '[]'::jsonb)
          from public.group_members m
          left join public.player_names n on n.user_id = m.user_id
          left join public.player_faces pf on pf.user_id = m.user_id
          where m.room_id = r.id)
  from public.group_members me
  join public.group_rooms r on r.id = me.room_id
  where me.user_id = auth.uid()
  order by r.last_at desc
  limit 100;
$$;
grant execute on function public.group_rooms_mine() to authenticated;

-- Make a room with some of my friends: { ok, id } or { error: 'chat' |
-- 'name' | 'few' | 'many' | 'notfriend' | 'rooms' | 'rate' | 'signin' }.
create or replace function public.group_create(p_name text, p_members uuid[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  nm text := public.group_clean_name(p_name);
  who uuid[];
  rid bigint;
begin
  if me is null then return jsonb_build_object('error', 'signin'); end if;
  if not public.can_chat() then return jsonb_build_object('error', 'chat'); end if;
  if nm is null then return jsonb_build_object('error', 'name'); end if;
  select coalesce(array_agg(distinct x), '{}') into who from unnest(coalesce(p_members, '{}')) x where x is not null and x <> me;
  if cardinality(who) < 1 then return jsonb_build_object('error', 'few'); end if;
  if cardinality(who) > 19 then return jsonb_build_object('error', 'many'); end if;
  if exists (select 1 from unnest(who) x where not public.are_friends(me, x)) then return jsonb_build_object('error', 'notfriend'); end if;
  if (select count(*) from public.group_members where user_id = me) >= 50 then return jsonb_build_object('error', 'rooms'); end if;
  if (select count(*) from public.group_rooms where owner = me and created_at > now() - interval '1 day') >= 10 then
    return jsonb_build_object('error', 'rate');
  end if;
  insert into public.group_rooms (name, owner) values (nm, me) returning id into rid;
  insert into public.group_members (room_id, user_id) select rid, x from unnest(array_prepend(me, who)) x;
  perform public.group_post(rid, me, public.group_names(who), 'create', true);
  perform public.group_push_all(rid);
  return jsonb_build_object('ok', true, 'id', rid);
end $$;
grant execute on function public.group_create(text, uuid[]) to authenticated;

-- Invite more of my friends: 'ok', 'notmember', 'many', 'notfriend', 'few', 'chat' or 'signin'.
create or replace function public.group_invite(p_room bigint, p_members uuid[]) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  who uuid[];
begin
  if me is null then return 'signin'; end if;
  if not public.group_is_member(p_room, me) then return 'notmember'; end if;
  if not public.can_chat() then return 'chat'; end if;
  select coalesce(array_agg(distinct x), '{}') into who from unnest(coalesce(p_members, '{}')) x
  where x is not null and not public.group_is_member(p_room, x);
  if cardinality(who) < 1 then return 'few'; end if;
  if exists (select 1 from unnest(who) x where not public.are_friends(me, x)) then return 'notfriend'; end if;
  perform 1 from public.group_rooms where id = p_room for update; -- one invite at a time per room
  if (select count(*) from public.group_members where room_id = p_room) + cardinality(who) > 20 then return 'many'; end if;
  insert into public.group_members (room_id, user_id) select p_room, x from unnest(who) x on conflict do nothing;
  perform public.group_post(p_room, me, public.group_names(who), 'invite', true);
  perform public.group_push_all(p_room);
  return 'ok';
end $$;
grant execute on function public.group_invite(bigint, uuid[]) to authenticated;

-- Leave a room: 'ok' (also when I wasn't in it) or 'signin'. The last one out closes it.
create or replace function public.group_leave(p_room bigint) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return 'signin'; end if;
  if not public.group_is_member(p_room, me) then return 'ok'; end if;
  delete from public.group_members where room_id = p_room and user_id = me;
  if exists (select 1 from public.group_members where room_id = p_room) then
    perform public.group_post(p_room, me, public.group_names(array[me]), 'leave', false);
    perform public.group_push_all(p_room);
  else
    update public.group_rooms set closed_at = now() where id = p_room;
  end if;
  perform public.friend_push(me, 'f', '{}'::jsonb);
  return 'ok';
end $$;
grant execute on function public.group_leave(bigint) to authenticated;

-- Rename a room: 'ok', 'name', 'notmember', 'chat', 'rate' or 'signin'.
create or replace function public.group_rename(p_room bigint, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  nm text := public.group_clean_name(p_name);
begin
  if me is null then return 'signin'; end if;
  if not public.group_is_member(p_room, me) then return 'notmember'; end if;
  if not public.can_chat() then return 'chat'; end if;
  if nm is null then return 'name'; end if;
  if (select name from public.group_rooms where id = p_room) = nm then return 'ok'; end if;
  if (select count(*) from public.group_messages where room_id = p_room and sys = 'rename' and created_at > now() - interval '1 hour') >= 10 then
    return 'rate';
  end if;
  update public.group_rooms set name = nm where id = p_room;
  perform public.group_post(p_room, me, nm, 'rename', true);
  perform public.group_push_all(p_room);
  return 'ok';
end $$;
grant execute on function public.group_rename(bigint, text) to authenticated;

-- Say something in a room. Same rules as friend chat (006): can_chat(), up
-- to 200 characters, at most 5 messages in 10 seconds.
-- Returns { ok, id, at } or { error: 'chat' | 'notmember' | 'empty' | 'rate' }.
create or replace function public.group_send(p_room bigint, msg text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  clean text := left(btrim(regexp_replace(coalesce(msg, ''), '[[:cntrl:]]', ' ', 'g')), 200);
  rec public.group_messages;
begin
  if me is null or not public.can_chat() then return jsonb_build_object('error', 'chat'); end if;
  if not public.group_is_member(p_room, me) then return jsonb_build_object('error', 'notmember'); end if;
  if clean = '' then return jsonb_build_object('error', 'empty'); end if;
  if (select count(*) from public.group_messages where sender = me and sys is null and created_at > now() - interval '10 seconds') >= 5 then
    return jsonb_build_object('error', 'rate');
  end if;
  rec := public.group_post(p_room, me, clean, null, false);
  -- Now and then, tidy up: messages older than 90 days, and closed rooms with none left.
  if random() < 0.02 then
    delete from public.group_messages where created_at < now() - interval '90 days';
    delete from public.group_rooms r where r.closed_at is not null and r.closed_at < now() - interval '90 days'
      and not exists (select 1 from public.group_messages m where m.room_id = r.id);
  end if;
  return jsonb_build_object('ok', true, 'id', rec.id, 'at', rec.created_at);
end $$;
grant execute on function public.group_send(bigint, text) to authenticated;

-- The last 50 lines of a room I'm in (before before_id, if given), newest
-- first, from when I joined.
create or replace function public.group_history(p_room bigint, before_id bigint default null)
returns table (id bigint, sender uuid, name text, body text, sys text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.sender, coalesce(n.name, '?'), m.body, m.sys, m.created_at
  from public.group_members me
  join public.group_messages m on m.room_id = me.room_id and m.created_at >= me.joined_at - interval '1 second'
  left join public.player_names n on n.user_id = m.sender
  where me.room_id = p_room and me.user_id = auth.uid()
    and (before_id is null or m.id < before_id)
  order by m.id desc
  limit 50;
$$;
grant execute on function public.group_history(bigint, bigint) to authenticated;

-- 🚩 Report someone in a room: 'ok', 'invalid', 'rate' or 'signin' (the
-- same limits as 111's report_player). Keeps the room's last 30 lines.
create or replace function public.group_report(p_room bigint, p_who uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  snap jsonb;
begin
  if me is null then return 'signin'; end if;
  if p_who is null or p_who = me or not public.group_is_member(p_room, me) then return 'invalid'; end if;
  if not exists (select 1 from public.group_messages where room_id = p_room and sender = p_who) and not public.group_is_member(p_room, p_who) then
    return 'invalid';
  end if;
  if exists (select 1 from public.player_reports where reporter = me and reported = p_who and created_at > now() - interval '1 hour') then
    return 'ok';
  end if;
  if (select count(*) from public.player_reports where reporter = me and created_at > now() - interval '1 day') >= 20 then
    return 'rate';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('at', x.created_at, 'name', coalesce(n.name, '?'), 'body', x.body) order by x.id), '[]'::jsonb)
  into snap
  from (select m.id, m.sender, m.body, m.created_at from public.group_messages m
        where m.room_id = p_room and m.sys is null order by m.id desc limit 30) x
  left join public.player_names n on n.user_id = x.sender;
  insert into public.player_reports (reporter, reported, kind, lines)
  values (me, p_who, 'group:' || (select name from public.group_rooms where id = p_room), snap);
  return 'ok';
end $$;
revoke all on function public.group_report(bigint, uuid) from public, anon;
grant execute on function public.group_report(bigint, uuid) to authenticated;

-- "All friends" takes no new messages (044's friend_send, with to_user null
-- answering 'closed'). Chats with one friend are as before.
create or replace function public.friend_send(to_user uuid, msg text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  clean text := btrim(regexp_replace(coalesce(msg, ''), '[[:cntrl:]]', ' ', 'g'));
  my_name text;
  rec public.friend_messages;
begin
  if me is null or not public.can_chat() then return jsonb_build_object('error', 'chat'); end if;
  if to_user is null then return jsonb_build_object('error', 'closed'); end if;
  if clean = '' then return jsonb_build_object('error', 'empty'); end if;
  clean := left(clean, 200);
  if (select count(*) from public.friend_messages where sender = me and created_at > now() - interval '10 seconds') >= 5 then
    return jsonb_build_object('error', 'rate');
  end if;
  if not public.are_friends(me, to_user) then return jsonb_build_object('error', 'notfriend'); end if;
  insert into public.friend_messages (sender, recipient, body) values (me, to_user, clean) returning * into rec;
  select n.name into my_name from public.player_names n where n.user_id = me;
  perform public.friend_push(to_user, 'm', jsonb_build_object(
    'id', rec.id, 'from', me, 'to', rec.recipient, 'name', coalesce(my_name, '?'), 'body', rec.body, 'at', rec.created_at));
  if random() < 0.02 then delete from public.friend_messages where created_at < now() - interval '90 days'; end if;
  return jsonb_build_object('ok', true, 'id', rec.id, 'at', rec.created_at);
end $$;
grant execute on function public.friend_send(uuid, text) to authenticated;

-- The operator page's list (newest first), in the shape of ops_all_chat:
-- place = the room's name, to_name = who else is in it; notices too.
create or replace function public.ops_group_chat(before_at timestamptz default null, lim int default 200)
returns table (kind text, ref bigint, at timestamptz, place text, uid uuid, name text, msg text,
               to_uid uuid, to_name text, guest boolean, banned boolean, state text)
language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(lim, 200), 1), 500);
begin
  perform public.ops_check();
  return query
    select 'group'::text, m.id, m.created_at, r.name, m.sender, coalesce(pn.name, '?'),
           case when m.sys is null then m.body else '(' || m.sys || ') ' || m.body end,
           null::uuid,
           (select string_agg(coalesce(n2.name, '?'), ', ' order by gm.joined_at)
            from public.group_members gm left join public.player_names n2 on n2.user_id = gm.user_id
            where gm.room_id = m.room_id),
           coalesce(u.is_anonymous, true), b.user_id is not null,
           case when r.closed_at is not null then 'closed' else '' end
    from public.group_messages m
    join public.group_rooms r on r.id = m.room_id
    left join public.player_names pn on pn.user_id = m.sender
    left join auth.users u on u.id = m.sender
    left join public.chat_bans b on b.user_id = m.sender
    where m.created_at > now() - interval '90 days' and (before_at is null or m.created_at < before_at)
    order by m.created_at desc
    limit n;
end $$;
revoke all on function public.ops_group_chat(timestamptz, int) from public, anon;
grant execute on function public.ops_group_chat(timestamptz, int) to authenticated;

commit;
