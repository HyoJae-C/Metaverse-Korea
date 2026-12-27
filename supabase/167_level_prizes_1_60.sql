-- 167: level rewards Lv 1 ~ 60 (Yozi 2026-12-27: "10레벨 20레벨 30레벨
-- 40레벨도 주는 건 어때?", "60까지만 설계해서 만들어줘", "ㅎㅇ 머리띠는 3가지
-- 색상 선택1"; early rewards stay small: "어차피 레벨 200까지 몇 번씩 더 주니까").
-- Lv 1 welcome postcard, Lv 10 ㅎㅇ headband (pick one of three colours),
-- Lv 20 Seoul fan, Lv 30 pinwheel, Lv 40 moon jar, Lv 50 the fireworks mat
-- (165), Lv 60 haechi plush. Once per account, kept in level_prizes (165).
-- The headband is for 7 days from the pick (Yozi 2026-12-27, "7일 동안만"):
-- it leaves the account's save then, and is not given a second time.
-- Needs 165 and 211 (replaces 211's saves_drop_timed: the same, plus the
-- headband counted from its pick). Run once; safe to run again.

create table if not exists public.level_prize_kinds (
  kind text primary key,
  lv int not null,
  choices int[] not null   -- the c it may be picked with (0: no choice)
);
alter table public.level_prize_kinds enable row level security;
revoke all on public.level_prize_kinds from anon, authenticated;

insert into public.level_prize_kinds (kind, lv, choices) values
  ('lv1',   1, '{0}'),
  ('lv10', 10, '{1,2,3}'),
  ('lv20', 20, '{0}'),
  ('lv30', 30, '{0}'),
  ('lv40', 40, '{0}'),
  ('mat50', 50, '{4,5}'),
  ('lv60', 60, '{0}')
on conflict (kind) do update set lv = excluded.lv, choices = excluded.choices;

-- Pick it (any kind above): only at its level, only a choice it offers, once
-- (a second pick returns the first: { c, op, again: true }). age: seconds since the pick.
create or replace function public.level_prize_pick(p_kind text, p_c int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  k public.level_prize_kinds;
  v_row public.level_prizes;
begin
  if uid is null then raise exception 'sign in first'; end if;
  select * into k from public.level_prize_kinds where kind = p_kind;
  if not found then raise exception 'no such prize'; end if;
  if public.xp_level(uid) < k.lv then raise exception 'not yet: Lv %', k.lv; end if;
  if not (coalesce(p_c, -1) = any (k.choices)) then raise exception 'not one of the choices'; end if;
  insert into public.level_prizes (user_id, kind, c) values (uid, p_kind, p_c)
  on conflict (user_id, kind) do nothing returning * into v_row;
  if found then return jsonb_build_object('c', v_row.c, 'op', v_row.op, 'age', 0); end if;
  select * into v_row from public.level_prizes where user_id = uid and kind = p_kind;
  return jsonb_build_object('c', v_row.c, 'op', v_row.op, 'again', true, 'age', extract(epoch from now() - v_row.at)::int);
end $$;
revoke all on function public.level_prize_pick(text, int) from public, anon;
grant execute on function public.level_prize_pick(text, int) to authenticated;

-- Everything I picked: { kind: { c, op, age }, ... } ({} if nothing yet).
create or replace function public.level_prize_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(kind, jsonb_build_object('c', c, 'op', op, 'age', extract(epoch from now() - at)::int)), '{}'::jsonb)
  from public.level_prizes where user_id = auth.uid()
$$;
revoke all on function public.level_prize_list() from public, anon;
grant execute on function public.level_prize_list() to authenticated;

-- The headband is a 7-day item.
insert into public.timed_items (item, secs) values
  ('acc-hiband-pink', 604800),
  ('acc-hiband-yellow', 604800),
  ('acc-hiband-sky', 604800)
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
    -- 167: the Lv 10 headband (no payment): counted from its pick, and only the colour picked.
    if v_at is null then
      select p.at into v_at from public.level_prizes p
        where p.user_id = new.user_id and p.kind = 'lv10' and t.item = 'acc-hiband-' || (array['pink', 'yellow', 'sky'])[p.c];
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
