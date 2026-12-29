-- A photo sent in MODUTALK, and an album photo as my profile face
-- (Yozi 2026-12-25). After 110, 112 and 230; safe to run again.
--
-- Sending is the giving of 230 (the friend gets a copy in their album and
-- mine stays): the line in our talk now says which picture it is, so both
-- of us see the photo in the conversation, and the giver gets that line
-- back at once. A profile face may be a print of my album: look = { "p":
-- "<owner>/<file>" }, the picture's place in the photos bucket.

-- ---------- The line in our talk carries the picture ----------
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

  -- A line in our talk with the picture's place (words in no language:
  -- every player reads it; the game shows the photo itself).
  if public.can_chat() then
    insert into public.friend_messages (sender, recipient, body)
      values (uid, p_friend, '📷🎁 → 📒 [' || v_user::text || '/' || v_file::text || ']') returning * into rec;
    perform public.friend_push(p_friend, 'm', jsonb_build_object(
      'id', rec.id, 'from', uid, 'to', rec.recipient, 'name', coalesce(v_name, '?'), 'body', rec.body, 'at', rec.created_at));
    return jsonb_build_object('status', 'ok', 'msg', jsonb_build_object('id', rec.id, 'body', rec.body, 'at', rec.created_at));
  end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.camera_give(uuid, uuid, uuid) from public, anon;
grant execute on function public.camera_give(uuid, uuid, uuid) to authenticated;

-- ---------- A print of my album as my face ----------
create or replace function public.face_ok(p text) returns boolean
language sql immutable as $$
  select p = 'me' or p = 'photo' or p = any (array['smile','cool','love','sleepy','cat','dog','rabbit','bear',
                        'chicken','coffee','berry','ade','flower','star','ghost','robot']);
$$;

-- 'photo': p_look = { "p": "<owner>/<file>" }, a developed print that is in
-- my album now (my own shot or one a friend gave me).
create or replace function public.set_my_face(p_face text, p_look jsonb default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  f uuid;
  was public.player_faces;
  v_p text;
begin
  if me is null then return 'signin'; end if;
  if not public.face_ok(p_face) then return 'invalid'; end if;
  if p_face = 'photo' then
    v_p := p_look->>'p';
    if v_p is null or not exists (
      select 1 from public.camera_photos p left join public.camera_rolls r on r.id = p.roll
      where p.user_id = me and p.deleted_at is null
        and (p.src_id is not null or r.kind = 'insta' or r.picked_at is not null)
        and coalesce(p.src_user, p.user_id)::text || '/' || coalesce(p.src_id, p.id)::text = v_p) then
      return 'invalid';
    end if;
    p_look := jsonb_build_object('p', v_p);
  elsif p_face <> 'me' then p_look := null;
  elsif p_look is null or jsonb_typeof(p_look) <> 'object' or octet_length(p_look::text) > 2000 then return 'invalid';
  end if;
  select * into was from public.player_faces where user_id = me;
  if was.face = p_face and was.look is not distinct from p_look then return 'ok'; end if;
  insert into public.player_faces (user_id, face, look, updated_at) values (me, p_face, p_look, now())
  on conflict (user_id) do update set face = excluded.face, look = excluded.look, updated_at = now();
  -- (not for quick changes in a row: tapping through faces shouldn't ping
  -- every friend each time; they see the last one on their next load)
  if was.updated_at is null or was.updated_at < now() - interval '10 seconds' then
    for f in select x from public.my_friends(me) x loop
      perform public.friend_push(f, 'f', '{}'::jsonb);
    end loop;
  end if;
  return 'ok';
end $$;
grant execute on function public.set_my_face(text, jsonb) to authenticated;

-- Which print my face is ("<owner>/<file>"), or null.
create or replace function public.my_face_photo() returns text
language sql stable security definer set search_path = public as $$
  select look->>'p' from public.player_faces where user_id = auth.uid() and face = 'photo';
$$;
revoke all on function public.my_face_photo() from public, anon;
grant execute on function public.my_face_photo() to authenticated;

-- A file of mine may go only when no album shows it any more, and nobody's
-- face is this picture.
create or replace function public.camera_photo_free(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.camera_photos p
    where p.deleted_at is null
      and ((p.src_user = auth.uid() and p_name = auth.uid()::text || '/' || p.src_id::text || '.jpg')
        or (p.user_id = auth.uid() and p.src_id is null and p_name = auth.uid()::text || '/' || p.id::text || '.jpg')))
    and not exists (
    select 1 from public.player_faces f
    where f.face = 'photo' and (f.look->>'p') || '.jpg' = p_name);
$$;
revoke all on function public.camera_photo_free(text) from public, anon;
grant execute on function public.camera_photo_free(text) to authenticated;

notify pgrst, 'reload schema';
