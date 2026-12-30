-- 166: 단골 부탁 (regular errands), XP to fill the wait between levels once
-- the Seoul Outing people are done (Yozi 2026-12-27: "고레벨자들은 미션을
-- 하고 나서 다음 레벨 공백기가 길어서 몇 레벨부터 가능한 경험치 미션";
-- card: 60 · 90 · 120 XP). From Lv 45 a board of three errands built on
-- repeat play (deliveries, shifts, words, minigame rounds, a ★3+ fish). Finish
-- one and the next comes at once; no daily cap (Yozi 2026-12-15).
--
-- The server counts: an errand is done when xp_log has n rows of its kind
-- written since the errand was put up, so the browser only asks. No walking,
-- no pet bond, no escape rooms or golf (Yozi: those are "try only"), and no
-- plain fish (auto fishing writes those too; it never lands ★3+).
-- Run once; safe to run again. Until it is run the game shows nothing.
-- (169 changes what words and cooking count: if this runs again, run 169 after it.)

create table if not exists public.regular_kinds (
  code text primary key,
  xp_kind text not null,   -- xp_log.kind it counts
  ref_like text,           -- and xp_log.ref like this (minigame rounds: 'bowling:%')
  n1 int not null,         -- how many at Lv 45~59
  n2 int not null,         -- Lv 60~79
  n3 int not null,         -- Lv 80+
  on_ boolean not null default true,
  what text
);
alter table public.regular_kinds enable row level security;
revoke all on public.regular_kinds from anon, authenticated;

insert into public.regular_kinds (code, xp_kind, ref_like, n1, n2, n3, what) values
  ('delivery', 'job_delivery', null,          8, 10, 12, 'deliveries (about 65 s each)'),
  ('shift',    'job_shift',    null,         15, 20, 25, 'shop or serving shifts (about 40 s)'),
  ('words',    'vocab',        null,         15, 20, 25, 'words learned'),
  ('rare',     'fish_rare',    null,          1,  1,  2, 'a ★3 or better fish (by hand)'),
  ('bowling',  'play',         'bowling:%',   2,  3,  3, 'games of bowling'),
  ('hoop',     'play',         'basketball:%',4,  5,  6, 'basketball rounds'),
  ('bat',      'play',         'batting:%',   6,  8, 10, 'batting rounds'),
  ('cookgame', 'play',         'cook_game:%', 4,  5,  6, 'cooking minigames'),
  ('sing',     'play',         'karaoke:%',   3,  4,  5, 'karaoke songs')
on conflict (code) do update set xp_kind = excluded.xp_kind, ref_like = excluded.ref_like, what = excluded.what;
-- (n1..n3 and on_ are not overwritten on a second run, so tuned values stay)

create table if not exists public.regular_board (
  user_id uuid not null references auth.users (id) on delete cascade,
  slot int not null check (slot between 0 and 2),
  code text not null references public.regular_kinds (code),
  n int not null check (n > 0),
  since timestamptz not null default now(),
  primary key (user_id, slot)
);
alter table public.regular_board enable row level security;
revoke all on public.regular_board from anon, authenticated;

create table if not exists public.regular_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  done int not null default 0,
  swap_at timestamptz      -- the next time one errand may be swapped (once an hour)
);
alter table public.regular_state enable row level security;
revoke all on public.regular_state from anon, authenticated;

-- The XP itself (not under the hourly cap: the rows it counts already were).
insert into public.xp_rules (kind, xp, capped, what) values
  ('regular', 90, false, 'a regular errand (단골 부탁), 60 · 90 · 120 by level')
on conflict (kind) do nothing;

create or replace function public.regular_band(p_lv int) returns int
language sql immutable as $$ select case when p_lv >= 80 then 3 when p_lv >= 60 then 2 else 1 end $$;
create or replace function public.regular_xp(p_lv int) returns int
language sql immutable as $$ select (array[60, 90, 120])[public.regular_band(p_lv)] $$;

-- How many of an errand's rows were written since it went up.
create or replace function public.regular_got(p_uid uuid, p_code text, p_since timestamptz) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.xp_log l join public.regular_kinds k on k.code = p_code
  where l.user_id = p_uid and l.kind = k.xp_kind and l.at >= p_since and (k.ref_like is null or l.ref like k.ref_like)
$$;
revoke all on function public.regular_got(uuid, text, timestamptz) from public, anon, authenticated;

-- Put up an errand in an empty slot: one the board doesn't show (nor `p_not`).
create or replace function public.regular_put(p_uid uuid, p_slot int, p_not text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  k public.regular_kinds;
  b int := public.regular_band(public.xp_level(p_uid));
begin
  select * into k from public.regular_kinds q
   where q.on_ and q.code is distinct from p_not
     and q.code not in (select code from public.regular_board where user_id = p_uid)
   order by random() limit 1;
  if not found then return; end if;
  insert into public.regular_board (user_id, slot, code, n)
  values (p_uid, p_slot, k.code, (array[k.n1, k.n2, k.n3])[b])
  on conflict (user_id, slot) do nothing;
end $$;
revoke all on function public.regular_put(uuid, int, text) from public, anon, authenticated;

-- My board: { lv, xp (each), done, swap_at, slots: [{ slot, code, n, got }] },
-- or null under Lv 45.
create or replace function public.regular_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_lv int;
  s public.regular_state;
begin
  if uid is null then return null; end if;
  v_lv := public.xp_level(uid);
  if v_lv < 45 then return null; end if;
  for i in 0..2 loop
    if not exists (select 1 from public.regular_board where user_id = uid and slot = i) then
      perform public.regular_put(uid, i);
    end if;
  end loop;
  select * into s from public.regular_state where user_id = uid;
  return jsonb_build_object('lv', v_lv, 'xp', public.regular_xp(v_lv), 'done', coalesce(s.done, 0), 'swap_at', s.swap_at,
    'slots', coalesce((select jsonb_agg(jsonb_build_object('slot', b.slot, 'code', b.code, 'n', b.n,
      'got', least(b.n, public.regular_got(uid, b.code, b.since))) order by b.slot)
      from public.regular_board b where b.user_id = uid), '[]'::jsonb));
end $$;
revoke all on function public.regular_get() from public, anon;
grant execute on function public.regular_get() to authenticated;

-- Hand one in: the XP (60 · 90 · 120 by my level now) and the next errand at
-- once. { gained, board } or an error if it isn't done.
create or replace function public.regular_claim(p_slot int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.regular_board;
  v_lv int;
  v int;
begin
  if uid is null then raise exception 'sign in first'; end if;
  v_lv := public.xp_level(uid);
  if v_lv < 45 then raise exception 'not yet: Lv 45'; end if;
  select * into b from public.regular_board where user_id = uid and slot = p_slot for update;
  if not found then raise exception 'no such errand'; end if;
  if public.regular_got(uid, b.code, b.since) < b.n then raise exception 'not done yet'; end if;
  delete from public.regular_board where user_id = uid and slot = p_slot;
  v := public.xp_grant(uid, 'regular', 'regular:' || gen_random_uuid()::text, public.regular_xp(v_lv));
  insert into public.regular_state (user_id, done) values (uid, 1)
    on conflict (user_id) do update set done = public.regular_state.done + 1;
  perform public.regular_put(uid, p_slot, b.code);
  return jsonb_build_object('gained', v, 'board', public.regular_get());
end $$;
revoke all on function public.regular_claim(int) from public, anon;
grant execute on function public.regular_claim(int) to authenticated;

-- Swap one I don't feel like for another: once an hour.
create or replace function public.regular_swap(p_slot int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.regular_board;
  s public.regular_state;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if public.xp_level(uid) < 45 then raise exception 'not yet: Lv 45'; end if;
  select * into s from public.regular_state where user_id = uid for update;
  if s.swap_at is not null and s.swap_at > now() then raise exception 'swap later'; end if;
  select * into b from public.regular_board where user_id = uid and slot = p_slot for update;
  if not found then raise exception 'no such errand'; end if;
  delete from public.regular_board where user_id = uid and slot = p_slot;
  perform public.regular_put(uid, p_slot, b.code);
  insert into public.regular_state (user_id, swap_at) values (uid, now() + interval '1 hour')
    on conflict (user_id) do update set swap_at = excluded.swap_at;
  return public.regular_get();
end $$;
revoke all on function public.regular_swap(int) from public, anon;
grant execute on function public.regular_swap(int) to authenticated;
