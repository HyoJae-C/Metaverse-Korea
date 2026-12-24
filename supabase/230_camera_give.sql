-- Giving a photo of my album to a friend (Yozi 2026-12-24). After
-- 080_cameras.sql; safe to run again.
--
-- The friend gets a copy in their own album and mine stays. A copy is a row
-- that points at the giver's picture (src_user / src_id): the file is not
-- copied, and it stays in storage for as long as any album still holds it,
-- so the copy outlives the giver deleting theirs. A full album (100) takes
-- no gift: the giver is told. One picture is in an album once. The friend
-- hears of it as a line in MODUTALK.

alter table public.camera_photos alter column roll drop not null;
alter table public.camera_photos
  add column if not exists kind text,           -- a copy has no roll: the print's kind
  add column if not exists src_user uuid,       -- whose picture file this row shows (null: my own)
  add column if not exists src_id uuid,
  add column if not exists from_user uuid,      -- who gave it
  add column if not exists from_name text,
  add column if not exists seen boolean not null default true;
create unique index if not exists camera_photos_one_copy on public.camera_photos (user_id, src_user, src_id)
  where deleted_at is null and src_id is not null;
create index if not exists camera_photos_src on public.camera_photos (src_user, src_id) where src_id is not null;
create index if not exists camera_photos_given on public.camera_photos (from_user, at) where from_user is not null;

-- Only my own shots are uploaded (never a file for a copy).
create or replace function public.camera_photo_mine(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.camera_photos p
    where p.user_id = auth.uid() and p.deleted_at is null and p.src_id is null
      and p_name = auth.uid()::text || '/' || p.id::text || '.jpg');
$$;
revoke all on function public.camera_photo_mine(text) from public, anon;
grant execute on function public.camera_photo_mine(text) to authenticated;

-- A file of mine may go only when no album shows it any more.
create or replace function public.camera_photo_free(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.camera_photos p
    where p.deleted_at is null
      and ((p.src_user = auth.uid() and p_name = auth.uid()::text || '/' || p.src_id::text || '.jpg')
        or (p.user_id = auth.uid() and p.src_id is null and p_name = auth.uid()::text || '/' || p.id::text || '.jpg')));
$$;
revoke all on function public.camera_photo_free(text) from public, anon;
grant execute on function public.camera_photo_free(text) to authenticated;

drop policy if exists "photos: delete my own" on storage.objects;
create policy "photos: delete my own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.camera_photo_free(name));

-- The album, with the copies friends gave me: owner / file say where the
-- picture is, "from" who gave it, "new" that I haven't seen it yet (seen
-- once this has answered).
drop function if exists public.camera_album();
create function public.camera_album() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v jsonb;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  v := jsonb_build_object(
    'status', 'ok', 'now', now(),
    'max', (select n from public.camera_settings where id = 'album'),
    'photos', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'roll', p.roll, 'kind', coalesce(r.kind, p.kind), 'look', p.look, 'at', p.at,
        'ready', p.src_id is not null or r.kind = 'insta' or r.picked_at is not null,
        'owner', coalesce(p.src_user, p.user_id), 'file', coalesce(p.src_id, p.id),
        'from', p.from_name, 'new', not p.seen) order by p.at desc)
      from public.camera_photos p left join public.camera_rolls r on r.id = p.roll
      where p.user_id = uid and p.deleted_at is null), '[]'::jsonb),
    'rolls', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'kind', r.kind, 'shots', r.shots, 'used', r.used, 'sent', r.dev_op is not null, 'ready_at', r.ready_at) order by r.at desc)
      from public.camera_rolls r
      where r.user_id = uid and r.kind <> 'insta' and r.used > 0 and r.picked_at is null), '[]'::jsonb));
  update public.camera_photos set seen = true where user_id = uid and not seen;
  return v;
end $$;
revoke all on function public.camera_album() from public, anon;
grant execute on function public.camera_album() to authenticated;

-- Give one of my prints to a friend. p_id: the copy's id, made by the game
-- (asking twice gives once).
--   { status: 'ok' } | 'signin' | 'self' | 'photo' (not mine) | 'wait' (not
--   developed yet) | 'notfriend' | 'has' (they have this one) | 'full' (their
--   album) | 'rate' (30 a day)
create or replace function public.camera_give(p_id uuid, p_photo uuid, p_friend uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  ph public.camera_photos;
  r public.camera_rolls;
  v_user uuid;
  v_file uuid;
  v_max int;
  v_name text;
  rec public.friend_messages;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_id is null or p_friend is null then return jsonb_build_object('status', 'photo'); end if;
  if p_friend = uid then return jsonb_build_object('status', 'self'); end if;
  if exists (select 1 from public.camera_photos where id = p_id and from_user = uid) then return jsonb_build_object('status', 'ok'); end if;
  select * into ph from public.camera_photos where id = p_photo and user_id = uid and deleted_at is null;
  if not found then return jsonb_build_object('status', 'photo'); end if;
  if ph.src_id is null then
    select * into r from public.camera_rolls where id = ph.roll;
    if not found or not (r.kind = 'insta' or r.picked_at is not null) then return jsonb_build_object('status', 'wait'); end if;
  end if;
  if not public.are_friends(uid, p_friend) then return jsonb_build_object('status', 'notfriend'); end if;
  v_user := coalesce(ph.src_user, uid);
  v_file := coalesce(ph.src_id, ph.id);

  perform pg_advisory_xact_lock(hashtext('camera:' || p_friend::text)); -- (two gifts at once: one at a time into their album)
  if exists (select 1 from public.camera_photos c where c.user_id = p_friend and c.deleted_at is null
      and ((c.src_user = v_user and c.src_id = v_file) or (c.src_id is null and c.user_id = v_user and c.id = v_file))) then
    return jsonb_build_object('status', 'has');
  end if;
  if (select count(*) from public.camera_photos where from_user = uid and at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('status', 'rate');
  end if;
  select n into v_max from public.camera_settings where id = 'album';
  if (select count(*) from public.camera_photos where user_id = p_friend and deleted_at is null) >= coalesce(v_max, 100) then
    return jsonb_build_object('status', 'full');
  end if;

  select n.name into v_name from public.player_names n where n.user_id = uid;
  insert into public.camera_photos (id, user_id, roll, look, kind, src_user, src_id, from_user, from_name, seen)
    values (p_id, p_friend, null, ph.look, coalesce(ph.kind, r.kind), v_user, v_file, uid, left(coalesce(v_name, '?'), 40), false);

  -- A line in our talk, so they know (words in no language: every player reads it).
  if public.can_chat() then
    insert into public.friend_messages (sender, recipient, body) values (uid, p_friend, '📷🎁 → 📒') returning * into rec;
    perform public.friend_push(p_friend, 'm', jsonb_build_object(
      'id', rec.id, 'from', uid, 'to', rec.recipient, 'name', coalesce(v_name, '?'), 'body', rec.body, 'at', rec.created_at));
  end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.camera_give(uuid, uuid, uuid) from public, anon;
grant execute on function public.camera_give(uuid, uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
