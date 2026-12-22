-- 109: limited-time items received as gifts were dropped 10 minutes after
-- the receiver's next save.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Replaces 105's trigger function.
--
-- 2026-12-08: a player lost the "Merry Christmas" neon sign a friend gave
-- them. A gift's receipt (mk.paid → op) is the giver's purchase, but the
-- trigger only looked for that op in the receiver's own ledger, found none,
-- and treated the item as having no receipt (10-minute grace, then gone).
-- Now a gift bound to this player (gift_binds) counts from the giver's
-- purchase, which is also when the game starts the item's 7 days.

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
