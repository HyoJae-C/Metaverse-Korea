-- 110: a profile face for the friends panel. Each player picks one emoji
-- face (free, from a fixed set); friends see it in their friend list, in
-- friend requests and beside their messages. No face yet = 🙂.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Replaces 006's friend_list (one more column: face).
--
-- The face is kept as a short key ('bear'), not the emoji, and only the
-- keys below are allowed (the same list as FACES in src/core/friends.js).

begin;

create table if not exists public.player_faces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  face text not null,
  updated_at timestamptz not null default now()
);
alter table public.player_faces enable row level security; -- read and written only through the functions below

create or replace function public.face_ok(p text) returns boolean
language sql immutable as $$
  select p = any (array['ramen','chicken','riceball','boba','dumpling','berry','icecream','coffee',
                        'cat','dog','rabbit','bear','panda','tiger','ghost','robot']);
$$;

-- My face: the key, or null when I haven't picked one.
create or replace function public.my_face() returns text
language sql stable security definer set search_path = public as $$
  select face from public.player_faces where user_id = auth.uid();
$$;
grant execute on function public.my_face() to authenticated;

-- Pick my face: 'ok', 'invalid' or 'signin'. Friends see it the next time
-- their list loads; a friend-list push tells those online now.
create or replace function public.set_my_face(p_face text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f uuid;
  was public.player_faces;
begin
  if me is null then return 'signin'; end if;
  if not public.face_ok(p_face) then return 'invalid'; end if;
  select * into was from public.player_faces where user_id = me;
  if was.face = p_face then return 'ok'; end if;
  insert into public.player_faces (user_id, face, updated_at) values (me, p_face, now())
  on conflict (user_id) do update set face = excluded.face, updated_at = now();
  -- (not for quick changes in a row: tapping through faces shouldn't ping
  -- every friend each time; they see the last one on their next load)
  if was.updated_at is null or was.updated_at < now() - interval '10 seconds' then
    for f in select x from public.my_friends(me) x loop
      perform public.friend_push(f, 'f', '{}'::jsonb);
    end loop;
  end if;
  return 'ok';
end $$;
grant execute on function public.set_my_face(text) to authenticated;

-- 006's friend_list plus each person's face (null = not picked). A new
-- column changes the function's type, so it is dropped and made again.
drop function if exists public.friend_list();
create function public.friend_list()
returns table (user_id uuid, name text, state text, face text)
language sql stable security definer set search_path = public as $$
  with mine as (select f.friend_id as other from public.friends f where f.user_id = auth.uid()),
       theirs as (select f.user_id as other from public.friends f where f.friend_id = auth.uid()),
       everyone as (
         select m.other, case when m.other in (select t.other from theirs t) then 'friend' else 'outgoing' end as state from mine m
         union all
         select t.other, 'incoming' from theirs t where t.other not in (select m.other from mine m)
       )
  select e.other, coalesce(n.name, '?'), e.state, pf.face
  from everyone e
  left join public.player_names n on n.user_id = e.other
  left join public.player_faces pf on pf.user_id = e.other
  order by e.state, n.name;
$$;
grant execute on function public.friend_list() to authenticated;

commit;
