-- 152: the weekend farm by hand (Yozi 2026-12-17: "밭을 갈거나 하는 걸로
-- 재밌게, 대신 보상을 조금 더", the bonus 1.25×).
--   Till: an empty bed can be tilled with the hoe (farm_till). Planting in
--     tilled soil marks the crop tilled; the soil is used up by the crop, so
--     a harvested bed is hard again. Tilling is never needed to plant.
--   Weeds: while a crop grows, on some Korean days a bed grows 1 to 3 weeds
--     (fixed by the server from the player, the bed, the planting and the
--     day: about one day in three). Pulling (farm_weed) clears all that are
--     showing in the bed. Weeds never hurt the crop.
--   Care: a crop that was tilled, watered on every day it needed (fresh) and
--     had every weed pulled sells for its fresh price × 1.25 ("정성").
-- The server alone decides all of it: the game only shows what farm_info
-- says. Crops stay in the server's barn (not bag items), so they can't be
-- traded or bought.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 064, 066 and 067. Run it right after the game
-- update (until then the hoe and weeds say the farm is being set up).
-- Beds already growing when this runs count as tilled (planted before the
-- hoe existed); their weeds so far can be pulled.

-- The price of a cared-for crop: fresh × 1.25, to the hundred.
alter table public.farm_crops add column if not exists care_sell int check (care_sell between 0 and 10000000);
update public.farm_crops set care_sell = (round(coalesce(fresh_sell, sell) * 1.25 / 100) * 100)::int;

-- Tilled empty beds.
create table if not exists public.farm_soil (
  user_id uuid not null references auth.users (id) on delete cascade,
  bed int not null,
  primary key (user_id, bed)
);
alter table public.farm_soil enable row level security;
revoke all on public.farm_soil from anon, authenticated;

-- A crop: planted in tilled soil? how many weeds pulled?
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_beds' and column_name = 'tilled') then
    alter table public.farm_beds add column tilled boolean not null default false;
    update public.farm_beds set tilled = true; -- (planted before the hoe)
  end if;
end $$;
alter table public.farm_beds add column if not exists weeds_pulled int not null default 0;

-- The barn keeps cared-for crops apart.
alter table public.farm_barn add column if not exists care boolean not null default false;
do $$ begin
  if exists (select 1 from pg_constraint where conname = 'farm_barn_pkey'
             and array_length(conkey, 1) = 3) then
    alter table public.farm_barn drop constraint farm_barn_pkey;
    alter table public.farm_barn add primary key (user_id, crop, fresh, care);
  end if;
end $$;

-- Planting takes the soil: the crop is tilled if the bed was.
create or replace function public.farm_take_soil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.farm_soil where user_id = new.user_id and bed = new.bed;
  new.tilled := found;
  return new;
end $$;
drop trigger if exists farm_take_soil on public.farm_beds;
create trigger farm_take_soil before insert on public.farm_beds
  for each row execute function public.farm_take_soil();

-- How many weeds have come up in a bed by p_now (or, after it is grown,
-- by the time it was grown): on each Korean day after the planting day
-- that began before it was grown, one day in three, 1 to 3 weeds.
create or replace function public.farm_weeds(p_user uuid, p_bed int, p_planted timestamptz, p_ripe timestamptz, p_now timestamptz) returns int
language sql stable as $$
  select coalesce(sum(case when h % 3 = 0 then 1 + (h / 3) % 3 else 0 end), 0)::int
  from (
    select abs(hashtext(p_user::text || ':' || p_bed || ':' || public.farm_ms(p_planted) || ':' || d::text)::bigint) as h
    from generate_series(1, public.farm_kst(least(p_now, p_ripe)) - public.farm_kst(p_planted)) k
    cross join lateral (select public.farm_kst(p_planted) + k as d) q
    where (q.d::timestamp at time zone 'Asia/Seoul') < p_ripe
  ) s
$$;

-- What a bed holds, as the game reads it: { bed, crop, at, wet, n, tl
-- (tilled), w (weeds showing now) }.
create or replace function public.farm_bed_json(b public.farm_beds) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('bed', b.bed, 'crop', b.crop, 'at', public.farm_ms(b.planted_at),
    'wet', case when b.watered_at is null then null else public.farm_ms(b.watered_at) end, 'n', b.waters,
    'tl', b.tilled,
    'w', greatest(0, public.farm_weeds(b.user_id, b.bed, b.planted_at, b.planted_at + make_interval(mins => c.grow_min), now()) - b.weeds_pulled))
  from public.farm_crops c where c.id = b.crop
$$;
revoke all on function public.farm_bed_json(public.farm_beds) from public, anon, authenticated;

create or replace function public.farm_barn_json(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_object_agg(crop || case when care then '*' when fresh then '+' else '' end, n)
                   from public.farm_barn where user_id = p_user and n > 0), '{}'::jsonb)
$$;
revoke all on function public.farm_barn_json(uuid) from public, anon, authenticated;

-- { status: 'ok', now, beds, crops: { id: { grow, seed, sell, fresh, care, from } },
--   mine: [{ bed, crop, at, wet, n, tl, w }], soil: [tilled empty beds],
--   barn: { '<crop>' | '<crop>+' | '<crop>*': n }, seeds }
-- ('+' fresh, '*' cared for) or { status: 'signin' }.
create or replace function public.farm_info() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.farm_settings;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.farm_settings where id = 1;
  return jsonb_build_object(
    'status', 'ok', 'now', public.farm_ms(now()), 'beds', cfg.beds,
    'crops', (select jsonb_object_agg(id, jsonb_build_object('grow', grow_min, 'seed', seed, 'sell', sell, 'fresh', coalesce(fresh_sell, sell),
                'care', coalesce(care_sell, fresh_sell, sell), 'from', src)) from public.farm_crops),
    'mine', coalesce((select jsonb_agg(public.farm_bed_json(b) order by b.bed) from public.farm_beds b where b.user_id = uid), '[]'::jsonb),
    'soil', coalesce((select jsonb_agg(bed order by bed) from public.farm_soil where user_id = uid), '[]'::jsonb),
    'barn', public.farm_barn_json(uid),
    'seeds', public.farm_pouch(uid));
end $$;
revoke all on function public.farm_info() from public, anon;
grant execute on function public.farm_info() to authenticated;

-- Till an empty bed. Returns { status: 'ok' } or signin, bed (no such
-- bed), busy (something grows there), done (already tilled).
create or replace function public.farm_till(p_bed int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.farm_settings;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into cfg from public.farm_settings where id = 1;
  if p_bed is null or p_bed < 0 or p_bed >= cfg.beds then return jsonb_build_object('status', 'bed'); end if;
  if exists (select 1 from public.farm_beds where user_id = uid and bed = p_bed) then return jsonb_build_object('status', 'busy'); end if;
  insert into public.farm_soil (user_id, bed) values (uid, p_bed) on conflict do nothing;
  if not found then return jsonb_build_object('status', 'done'); end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.farm_till(int) from public, anon;
grant execute on function public.farm_till(int) to authenticated;

-- Pull every weed showing in a bed. Returns { status: 'ok', pulled } or
-- signin, empty, noweeds.
create or replace function public.farm_weed(p_bed int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.farm_beds;
  c public.farm_crops;
  v_all int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into b from public.farm_beds where user_id = uid and bed = p_bed for update;
  if not found then return jsonb_build_object('status', 'empty'); end if;
  select * into c from public.farm_crops where id = b.crop;
  v_all := public.farm_weeds(uid, b.bed, b.planted_at, b.planted_at + make_interval(mins => c.grow_min), now());
  if v_all <= b.weeds_pulled then return jsonb_build_object('status', 'noweeds'); end if;
  update public.farm_beds set weeds_pulled = v_all where user_id = uid and bed = p_bed;
  return jsonb_build_object('status', 'ok', 'pulled', v_all - b.weeds_pulled);
end $$;
revoke all on function public.farm_weed(int) from public, anon;
grant execute on function public.farm_weed(int) to authenticated;

-- Pick a grown bed into the barn: fresh if it had all its waterings; cared
-- for if also tilled and every weed pulled. Returns
-- { status: 'ok', crop, fresh, care, barn } or signin, empty, unripe ({ left }).
create or replace function public.farm_pick(p_bed int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.farm_beds;
  c public.farm_crops;
  v_ripe timestamptz;
  v_fresh boolean;
  v_care boolean;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into b from public.farm_beds where user_id = uid and bed = p_bed for update;
  if not found then return jsonb_build_object('status', 'empty'); end if;
  select * into c from public.farm_crops where id = b.crop;
  v_ripe := b.planted_at + make_interval(mins => c.grow_min);
  if now() < v_ripe then
    return jsonb_build_object('status', 'unripe', 'left', public.farm_ms(v_ripe) - public.farm_ms(now()));
  end if;
  v_fresh := b.waters >= public.farm_need(c.grow_min);
  v_care := v_fresh and b.tilled and b.weeds_pulled >= public.farm_weeds(uid, b.bed, b.planted_at, v_ripe, v_ripe);
  delete from public.farm_beds where user_id = uid and bed = p_bed;
  insert into public.farm_barn (user_id, crop, fresh, care, n) values (uid, b.crop, v_fresh, v_care, 1)
    on conflict (user_id, crop, fresh, care) do update set n = public.farm_barn.n + 1;
  return jsonb_build_object('status', 'ok', 'crop', b.crop, 'fresh', v_fresh, 'care', v_care, 'barn', public.farm_barn_json(uid));
end $$;
revoke all on function public.farm_pick(int) from public, anon;
grant execute on function public.farm_pick(int) to authenticated;

-- Sell everything in the barn, each at its plain, fresh or cared-for price.
-- Returns { status: 'ok', paid, sold, coins, ver } or signin, nosave, none.
create or replace function public.farm_sell(p_request_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.wallets;
  v_row public.coin_ledger;
  v_paid bigint;
  v_sold bigint;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'nosave'); end if;

  select * into v_row from public.coin_ledger where user_id = uid and op_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'paid', v_row.n, 'sold', 0, 'coins', w.coins, 'ver', w.ver);
  end if;

  select coalesce(sum((case when b.care then coalesce(c.care_sell, c.fresh_sell, c.sell)
                            when b.fresh then coalesce(c.fresh_sell, c.sell) else c.sell end)::bigint * b.n), 0), coalesce(sum(b.n), 0)
    into v_paid, v_sold
    from public.farm_barn b join public.farm_crops c on c.id = b.crop
    where b.user_id = uid and b.n > 0;
  if v_sold = 0 then return jsonb_build_object('status', 'none'); end if;

  delete from public.farm_barn where user_id = uid;
  update public.wallets set coins = coins + v_paid, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_request_id, 'farm', v_paid, v_paid, 'ok', 'farm:sell', w.coins);
  return jsonb_build_object('status', 'ok', 'paid', v_paid, 'sold', v_sold, 'coins', w.coins, 'ver', w.ver);
end $$;
revoke all on function public.farm_sell(uuid) from public, anon;
grant execute on function public.farm_sell(uuid) to authenticated;

notify pgrst, 'reload schema';
