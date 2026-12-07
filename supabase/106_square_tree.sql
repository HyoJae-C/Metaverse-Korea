-- 106: the big tree on Seongsu Square that everyone decorates together
-- (같이 꾸미는 트리, Yozi 2026-12-07). In December each player can hang one
-- ornament a day (Korean day), free: a shape, a colour and a wish from the
-- game's lists, with their name. Everyone sees the newest 240 on the tree.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 003_names.sql and 015_wallet.sql (kst_day_start).
-- Before this is run the game says the tree is being set up.
--
-- How it works (like the Jogyesa lanterns, 041, but nothing is paid):
--   hang_square_ornament(...) checks the day's limit and hangs the ornament.
--   Each ornament carries a request id made by the game: sending the same
--   one again (a double tap, a retry) returns the ornament already hung.
--   Shape, colour and wish are numbers (src/core/square-tree.js SHAPES,
--   COLORS, WISHES), so there is no free text to moderate; the name is the
--   one the account claimed. Nothing is paid or won: decoration only.
--
-- Operator:
--   Daily limit per player: Table Editor → square_tree_settings → "daily_limit".
--   Take one down: Table Editor → square_tree_ornaments → set "hidden" to true.
--   How many so far:  select count(*) from public.square_tree_ornaments;

create table if not exists public.square_tree_settings (
  id int primary key default 1 check (id = 1),
  daily_limit int not null default 1 check (daily_limit >= 0)
);
insert into public.square_tree_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.square_tree_ornaments (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  shape smallint not null check (shape between 0 and 5), -- SHAPES
  color smallint not null check (color between 0 and 5), -- COLORS
  wish smallint not null check (wish between 0 and 5),   -- WISHES
  name text not null check (char_length(name) between 1 and 16),
  created_at timestamptz not null default now(),
  hidden boolean not null default false, -- taken down by the operator
  unique (user_id, request_id)
);
create index if not exists square_tree_ornaments_user_day on public.square_tree_ornaments (user_id, created_at);

-- The game reads only these columns (no account IDs) and never writes the
-- table directly: hang_square_ornament below is the only way in.
alter table public.square_tree_ornaments enable row level security;
alter table public.square_tree_settings enable row level security;
revoke all on public.square_tree_ornaments from anon, authenticated;
revoke all on public.square_tree_settings from anon, authenticated;
grant select (id, shape, color, wish, name, created_at) on public.square_tree_ornaments to anon, authenticated;

drop policy if exists "read square ornaments" on public.square_tree_ornaments;
create policy "read square ornaments" on public.square_tree_ornaments for select using (not hidden);

-- My ornaments this season (ids), and whether one was hung today.
create or replace function public.my_square_ornaments() returns table (id bigint, today boolean)
language sql stable security definer set search_path = public as $$
  select o.id, o.created_at >= public.kst_day_start() from public.square_tree_ornaments o
  where o.user_id = auth.uid() and not o.hidden
    and o.created_at >= now() - interval '40 days';
$$;
revoke all on function public.my_square_ornaments() from public, anon;
grant execute on function public.my_square_ornaments() to authenticated;

-- Returns { status: 'ok', ornament } or { status: <why not> }: signin,
-- shape, color, wish, limit (one a day).
create or replace function public.hang_square_ornament(
  p_request_id uuid, p_shape int, p_color int, p_wish int, p_name text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.square_tree_settings;
  v_who text;
  v_o public.square_tree_ornaments;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_shape is null or p_shape not between 0 and 5 then return jsonb_build_object('status', 'shape'); end if;
  if p_color is null or p_color not between 0 and 5 then return jsonb_build_object('status', 'color'); end if;
  if p_wish is null or p_wish not between 0 and 5 then return jsonb_build_object('status', 'wish'); end if;

  -- One player at a time: two taps at once run one after the other.
  perform pg_advisory_xact_lock(hashtext('square_tree:' || uid::text));

  -- Sent before? Hand back the same ornament.
  select * into v_o from public.square_tree_ornaments where user_id = uid and request_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'ornament', jsonb_build_object('id', v_o.id, 'shape', v_o.shape, 'color', v_o.color, 'wish', v_o.wish, 'name', v_o.name, 'created_at', v_o.created_at));
  end if;

  select * into cfg from public.square_tree_settings where id = 1;
  if (select count(*) from public.square_tree_ornaments where user_id = uid
      and created_at >= public.kst_day_start()) >= cfg.daily_limit then
    return jsonb_build_object('status', 'limit');
  end if;

  -- The name this account claimed (003_names.sql), else the one sent.
  v_who := coalesce(nullif(left((select name from public.player_names where user_id = uid), 16), ''), nullif(btrim(left(coalesce(p_name, ''), 16)), ''), '?');
  insert into public.square_tree_ornaments (user_id, request_id, shape, color, wish, name)
    values (uid, p_request_id, p_shape, p_color, p_wish, v_who)
    returning * into v_o;
  return jsonb_build_object('status', 'ok', 'ornament', jsonb_build_object('id', v_o.id, 'shape', v_o.shape, 'color', v_o.color, 'wish', v_o.wish, 'name', v_o.name, 'created_at', v_o.created_at));
end $$;
revoke all on function public.hang_square_ornament(uuid, int, int, int, text) from public, anon;
grant execute on function public.hang_square_ornament(uuid, int, int, int, text) to authenticated;

notify pgrst, 'reload schema';
