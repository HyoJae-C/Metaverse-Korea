-- 105: Seongsu's Christmas home pop-up (Pop-up C): limited-time home pieces
-- that can be bought again once for 7 more days.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 058 (timed_items and its saves trigger).
--
-- Yozi 2026-12-07: the wreath, the mini tree, its five ornaments and three
-- light strings and the three neon signs are gone 7 days after buying, like
-- the Christmas clothes. Buying one again while you have it adds 7 days, but
-- only while no more than 7 days are left ("지금 가진 일자 + 7일, 1번 더"), so
-- it is never more than 14 days ahead.
--
-- The game keeps the extra purchase in the item's receipt (mk.paid →
-- { op, ext: [{ op }] }, core/resale.js recordExt). This replaces 058's
-- trigger function so that the server counts the days the same way: from the
-- first purchase, plus 7 days for each extra purchase made while it still had
-- 7 days or less. Items with no ext (all the clothes) are dropped exactly as
-- before.
-- Keep in step with src/core/xmas-decor.js; tests/xmas-home.test.mjs checks it.

insert into public.timed_items (item, secs) values
  ('xmas-wreath', 604800),
  ('xmas-tree', 604800),
  ('lamp-xneon-merry', 604800),
  ('lamp-xneon-tree', 604800),
  ('lamp-xneon-snow', 604800),
  ('xo-ball', 604800),
  ('xo-star', 604800),
  ('xo-cane', 604800),
  ('xo-ginger', 604800),
  ('xo-snow', 604800),
  ('xl-warm', 604800),
  ('xl-color', 604800),
  ('xl-twinkle', 604800)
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
