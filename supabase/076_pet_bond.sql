-- 076: how close each pet is to its owner (친밀도, Yozi 2026-12-01).
-- Run once, after 075: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again.
--
-- Looking after a pet makes it closer to you, and a closer pet learns tricks
-- (game/pet-bond.js). The points are kept here, not in the browser, so they
-- can't be typed in: the game only says "I patted this pet", and this file
-- decides what that is worth.
--   pat      +1, the same pet once every 10 minutes
--   walk     +2, for 5 minutes walked together (so once every 5 minutes)
--   poop     +2, cleaned up after it (at most once a minute)
--   frisbee  +3, it caught the frisbee (at most once a minute)
--   at most 20 points a day for each pet (the day turns at midnight in Korea)
-- Nothing here costs or pays money.

create table if not exists public.pet_bond (
  user_id uuid not null references auth.users (id) on delete cascade,
  pet text not null check (pet ~ '^pet-[a-z]{1,24}$'),
  pts int not null default 0 check (pts >= 0),
  day date not null default ((now() at time zone 'Asia/Seoul')::date),
  day_pts int not null default 0,
  last jsonb not null default '{}'::jsonb, -- { kind: when it last counted }
  primary key (user_id, pet)
);
alter table public.pet_bond enable row level security;
revoke all on public.pet_bond from anon, authenticated;

-- My pets' points: [{ pet, pts, today }].
create or replace function public.pet_bonds() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('pet', b.pet, 'pts', b.pts,
    'today', case when b.day = (now() at time zone 'Asia/Seoul')::date then b.day_pts else 0 end)), '[]'::jsonb)
  from public.pet_bond b where b.user_id = auth.uid();
$$;
revoke all on function public.pet_bonds() from public, anon;
grant execute on function public.pet_bonds() to authenticated;

-- "I did p_kind with p_pet": { pts, today, added }. added is 0 when it
-- doesn't count (too soon, or the day's 20 are in).
create or replace function public.pet_bond_add(p_pet text, p_kind text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Seoul')::date;
  worth int := case p_kind when 'pat' then 1 when 'walk' then 2 when 'poop' then 2 when 'frisbee' then 3 end;
  wait interval := case p_kind when 'pat' then interval '10 minutes' when 'walk' then interval '290 seconds' else interval '1 minute' end;
  b public.pet_bond;
  add int;
begin
  if uid is null or worth is null or p_pet !~ '^pet-[a-z]{1,24}$' then return null; end if;
  insert into public.pet_bond (user_id, pet) values (uid, p_pet) on conflict do nothing;
  select * into b from public.pet_bond where user_id = uid and pet = p_pet for update;
  if b.day <> today then b.day := today; b.day_pts := 0; end if;
  add := least(worth, 20 - b.day_pts);
  if add <= 0 or (b.last ? p_kind and (b.last ->> p_kind)::timestamptz > now() - wait) then
    add := 0;
  else
    b.pts := b.pts + add;
    b.day_pts := b.day_pts + add;
    b.last := b.last || jsonb_build_object(p_kind, now());
  end if;
  update public.pet_bond set pts = b.pts, day = b.day, day_pts = b.day_pts, last = b.last where user_id = uid and pet = p_pet;
  return jsonb_build_object('pts', b.pts, 'today', b.day_pts, 'added', add);
end;
$$;
revoke all on function public.pet_bond_add(text, text) from public, anon;
grant execute on function public.pet_bond_add(text, text) to authenticated;

notify pgrst, 'reload schema';
