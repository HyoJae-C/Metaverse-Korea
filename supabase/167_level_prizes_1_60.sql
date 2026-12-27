-- 167: level rewards Lv 1 ~ 60 (Yozi 2026-12-27: "10레벨 20레벨 30레벨
-- 40레벨도 주는 건 어때?", "60까지만 설계해서 만들어줘", "ㅎㅇ 머리띠는 3가지
-- 색상 선택1"; early rewards stay small: "어차피 레벨 200까지 몇 번씩 더 주니까").
-- Lv 1 welcome postcard, Lv 10 ㅎㅇ headband (pick one of three colours),
-- Lv 20 Seoul fan, Lv 30 pinwheel, Lv 40 moon jar, Lv 50 the fireworks mat
-- (165), Lv 60 haechi plush. Once per account, kept in level_prizes (165).
-- Needs 165. Run once; safe to run again.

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
-- (a second pick returns the first: { c, op, again: true }).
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
  if found then return jsonb_build_object('c', v_row.c, 'op', v_row.op); end if;
  select * into v_row from public.level_prizes where user_id = uid and kind = p_kind;
  return jsonb_build_object('c', v_row.c, 'op', v_row.op, 'again', true);
end $$;
revoke all on function public.level_prize_pick(text, int) from public, anon;
grant execute on function public.level_prize_pick(text, int) to authenticated;

-- Everything I picked: { kind: { c, op }, ... } ({} if nothing yet).
create or replace function public.level_prize_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(kind, jsonb_build_object('c', c, 'op', op)), '{}'::jsonb)
  from public.level_prizes where user_id = auth.uid()
$$;
revoke all on function public.level_prize_list() from public, anon;
grant execute on function public.level_prize_list() to authenticated;
