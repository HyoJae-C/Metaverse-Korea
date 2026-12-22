-- 211: Find Santa (산타를 찾아라), Christmas 2026 (Yozi 2026-12-22).
-- Santa walks the Christmas alleys (game/santa-hunt.js). Talk to him once,
-- the first time only, until the end of 27 December KST, and he gives:
-- ₩54,321, a reindeer pet "Rudolph" for 7 days, and the Christmas umbrella.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Replaces 109's saves_drop_timed (same, plus Santa's
-- reindeer counted from when you found him).
--
-- What the server checks:
-- - santa_find(): one row per account (the first time only), and only
--   before the end; the game gives the pet and the umbrella only on 'ok'.
-- - the coins: reward 'santa' pays at most 54,321, once a day, and only its
--   one fixed op id (reward_once_ids), so once per account ever. Outside
--   the day's ₩1,000,000 total (over_day, 144), so a busy day doesn't eat it.
-- - the reindeer leaves the save 7 days after santa_finds.at (the trigger).
--
-- After the event (28 December or later), to stop the coins too:
--   update public.reward_rules set day_n = 0 where r = 'santa';
--
-- Check:
--   select count(*) from public.santa_finds;
--   select * from public.santa_finds order by at desc limit 20;
--   select count(*), sum(n) from public.coin_ledger where r = 'santa' and status in ('ok', 'cap');

create table if not exists public.santa_finds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  items text[] not null default '{}',
  at timestamptz not null default now()
);
alter table public.santa_finds enable row level security;
revoke all on public.santa_finds from anon, authenticated;
-- (no policies: only santa_find writes, the trigger and the operator read)

-- Found him. → 'ok' (the first time: give the present), 'again' (this account
-- had it already), 'over' (after 27 December KST), 'signin'.
create or replace function public.santa_find() returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return 'signin'; end if;
  if now() >= timestamptz '2026-12-28 00:00:00+09' then return 'over'; end if;
  insert into public.santa_finds (user_id, items) values (uid, array['pet-rudolph', 'umbrella:xmas'])
    on conflict (user_id) do nothing;
  if not found then return 'again'; end if;
  return 'ok';
end $$;
revoke all on function public.santa_find() from public, anon;
grant execute on function public.santa_find() to authenticated;

-- The coins: 54,321 once.
alter table public.reward_rules add column if not exists over_day boolean not null default false;
insert into public.reward_rules (r, op_max, day_max, day_n, what) values
  ('santa', 54321, 54321, 1, 'Find Santa (Christmas 2026): 54,321 once')
on conflict (r) do update set op_max = excluded.op_max, day_max = excluded.day_max, day_n = excluded.day_n, what = excluded.what;
update public.reward_rules set over_day = true where r = 'santa';
insert into public.reward_once_ids (r, what, op_id) values
  ('santa', '2026', '311311d8-ca11-45d2-a266-14dcba4f1ac0')
on conflict do nothing;

-- The reindeer is a 7-day pet.
insert into public.timed_items (item, secs) values
  ('pet-rudolph', 604800)
on conflict (item) do update set secs = excluded.secs;

create or replace function public.saves_drop_timed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_items jsonb;
  v_paid jsonb;
  v_op text;
  v_at timestamptz;
  v_end timestamptz;
  v_ext timestamptz;
  v_seen timestamptz;
  t public.timed_items;
  v_drop boolean;
  v_changed boolean := false;
begin
  -- Most saves: no limited item in the closet.
  if not exists (select 1 from public.timed_items ti
                 where position('"' || ti.item || '"' in coalesce(new.data ->> 'mk.items', '')) > 0) then
    return new;
  end if;
  begin
    v_items := (new.data ->> 'mk.items')::jsonb;
    v_paid := coalesce((new.data ->> 'mk.paid')::jsonb, '{}'::jsonb);
  exception when others then
    return new; -- a broken save: the game can't read it either
  end;
  if jsonb_typeof(v_items) <> 'array' then return new; end if;
  if jsonb_typeof(v_paid) <> 'object' then v_paid := '{}'::jsonb; end if;

  for t in select * from public.timed_items ti where v_items ? ti.item loop
    v_op := v_paid -> t.item ->> 'op';
    v_at := null;
    if v_op ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select l.at into v_at from public.coin_ledger l
        where l.user_id = new.user_id and l.op_id = v_op::uuid and l.kind = 'spend' and l.status = 'ok' and l.n < 0;
      -- A gift: the receipt is the giver's purchase (gift_binds), counted from
      -- when the giver paid, like the game's own clock (mk.timed).
      if v_at is null then
        select l.at into v_at from public.gift_binds g
          join public.coin_ledger l on l.user_id = g.giver and l.op_id = g.op
            and l.kind = 'spend' and l.status = 'ok' and l.n < 0
          where g.op = v_op::uuid and g.to_uid = new.user_id and g.item = t.item;
      end if;
    end if;
    -- 211: Santa's present (no payment): counted from when you found him.
    if v_at is null then
      select f.at into v_at from public.santa_finds f
        where f.user_id = new.user_id and t.item = any (f.items);
    end if;
    if v_at is not null then
      v_end := v_at + make_interval(secs => t.secs);
      -- Bought again (ext): 7 more days each time it still had 7 or fewer left.
      if jsonb_typeof(v_paid -> t.item -> 'ext') = 'array' then
        for v_ext in
          select l.at from public.coin_ledger l
          where l.user_id = new.user_id and l.kind = 'spend' and l.status = 'ok' and l.n < 0 and l.op_id::text in (
            select lower(e ->> 'op') from jsonb_array_elements(v_paid -> t.item -> 'ext') e
            where (e ->> 'op') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
            and l.op_id <> v_op::uuid
          order by l.at
        loop
          if v_ext < v_end and v_end - v_ext <= make_interval(secs => t.secs) then
            v_end := v_end + make_interval(secs => t.secs);
          end if;
        end loop;
      end if;
      v_drop := v_end <= now();
      delete from public.timed_seen where user_id = new.user_id and item = t.item;
    else
      insert into public.timed_seen (user_id, item) values (new.user_id, t.item)
        on conflict (user_id, item) do nothing;
      select s.at into v_seen from public.timed_seen s where s.user_id = new.user_id and s.item = t.item;
      v_drop := v_seen < now() - interval '10 minutes';
    end if;
    if v_drop then
      v_items := v_items - t.item;
      v_paid := v_paid - t.item;
      delete from public.timed_seen where user_id = new.user_id and item = t.item;
      v_changed := true;
    end if;
  end loop;

  if v_changed then
    new.data := jsonb_set(new.data, '{mk.items}', to_jsonb(v_items::text));
    if new.data ? 'mk.paid' then
      new.data := jsonb_set(new.data, '{mk.paid}', to_jsonb(v_paid::text));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.saves_drop_timed() from public, anon, authenticated;

-- The title 「산타를 믿는 사람」 (🎅 'santa', core/titles.js): everyone who
-- found Santa wears it for good, not just one week. 108's title_wearers,
-- plus that list.
create or replace function public.title_wearers() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  w timestamptz := public.title_week();
  prev timestamptz := public.title_week() - interval '7 days';
begin
  perform public.title_settle(prev);
  return jsonb_build_object('status', 'ok', 'until', (extract(epoch from w + interval '7 days') * 1000)::bigint)
    || coalesce((select jsonb_object_agg(k, coalesce((select jsonb_agg(n.name order by h.place nulls last, n.name) from public.title_holders h
         join public.player_names n using (user_id) where h.week = prev and h.kind = k), '[]'::jsonb))
       from unnest(array['job', 'delivery', 'saver', 'rich', 'fund', 'bike', 'student', 'walk', 'errand', 'hobby', 'angler']) k), '{}'::jsonb)
    || jsonb_build_object('santa', coalesce((select jsonb_agg(n.name order by n.name) from public.santa_finds f
         join public.player_names n using (user_id)), '[]'::jsonb))
    || jsonb_build_object('place', coalesce((select jsonb_object_agg(k, coalesce((select jsonb_object_agg(n.name, h.place) from public.title_holders h
         join public.player_names n using (user_id) where h.week = prev and h.kind = k and h.place is not null), '{}'::jsonb))
       from unnest(array['job', 'delivery', 'saver', 'rich', 'fund', 'bike']) k), '{}'::jsonb));
end $$;
revoke all on function public.title_wearers() from public;
grant execute on function public.title_wearers() to anon, authenticated;
