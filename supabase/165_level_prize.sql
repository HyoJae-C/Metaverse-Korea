-- 165: level rewards you pick once (Yozi 2026-12-27: "돗자리 저 둘 중에
-- 고르게", "50부터", "이미 달성한 사람은 바로 창에 뜨게"). The first: at
-- Lv 50, one of two fireworks picnic mats (colour 4 navy and gold, 5 cream
-- and red; core/picnic-mat.js MAT_PRIZES). The server keeps who picked what
-- (the mat's receipt: op), once per account. Run once; safe to run again.
-- Until it is run the game shows no window (game/level-prize.js).

create table if not exists public.level_prizes (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  c int not null,
  op uuid not null default gen_random_uuid(),
  at timestamptz not null default now(),
  primary key (user_id, kind)
);
alter table public.level_prizes enable row level security;
revoke all on public.level_prizes from anon, authenticated;

-- What I picked of `kind` ({ c, op }), or {} if nothing yet.
create or replace function public.level_prize_get(p_kind text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('c', c, 'op', op) from public.level_prizes where user_id = auth.uid() and kind = p_kind), '{}'::jsonb)
$$;
revoke all on function public.level_prize_get(text) from public, anon;
grant execute on function public.level_prize_get(text) to authenticated;

-- Pick it: only at the level it opens at, only a colour it offers, once
-- (a second pick returns the first: { c, op, again: true }).
create or replace function public.level_prize_pick(p_kind text, p_c int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_row public.level_prizes;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if p_kind = 'mat50' then
    if public.xp_level(uid) < 50 then raise exception 'not yet: Lv 50'; end if;
    if p_c not in (4, 5) then raise exception 'not one of the two'; end if;
  else
    raise exception 'no such prize';
  end if;
  insert into public.level_prizes (user_id, kind, c) values (uid, p_kind, p_c)
  on conflict (user_id, kind) do nothing returning * into v_row;
  if found then return jsonb_build_object('c', v_row.c, 'op', v_row.op); end if;
  select * into v_row from public.level_prizes where user_id = uid and kind = p_kind;
  return jsonb_build_object('c', v_row.c, 'op', v_row.op, 'again', true);
end $$;
revoke all on function public.level_prize_pick(text, int) from public, anon;
grant execute on function public.level_prize_pick(text, int) to authenticated;
