-- 213: Rovaniemi's Arctic Circle title (Christmas 2026, game/arctic.js).
--
-- Crossing the Arctic Circle line in Santa Claus Village gives the
-- certificate and, for good, the title 「북극권을 넘은 사람」 (❄️ 'circle',
-- core/titles.js FOREVER), like 211's 「산타를 믿는 사람」.
-- - arctic_cross(): one row per account, only for an account that bought the
--   ₩150,000 MODU AIR round trip (a 'spend' of 150,000 in coin_ledger since
--   23 December), and only until the end of 31 December KST.
-- - title_wearers(): 211's, plus the 'circle' list. (Before running: the
--   live title_wearers must be 211's; this replaces it whole.)
--
-- Check:
--   select count(*) from public.arctic_circle;

create table if not exists public.arctic_circle (
  user_id uuid primary key references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
alter table public.arctic_circle enable row level security;
revoke all on public.arctic_circle from anon, authenticated;
-- (no policies: only arctic_cross writes; title_wearers and the operator read)

-- Crossed the line. → 'ok' (the first time), 'again', 'noticket' (no
-- Rovaniemi ticket bought), 'over' (after 31 December KST), 'signin'.
create or replace function public.arctic_cross() returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return 'signin'; end if;
  if now() >= timestamptz '2027-01-01 00:00:00+09' then return 'over'; end if;
  if not exists (select 1 from public.coin_ledger where user_id = uid and kind = 'spend' and n = -150000
                 and status = 'ok' and at >= timestamptz '2026-12-23 00:00:00+09') then return 'noticket'; end if;
  insert into public.arctic_circle (user_id) values (uid) on conflict (user_id) do nothing;
  if not found then return 'again'; end if;
  return 'ok';
end $$;
revoke all on function public.arctic_cross() from public, anon;
grant execute on function public.arctic_cross() to authenticated;

-- The title: 211's title_wearers, plus the 'circle' list.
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
    || jsonb_build_object('circle', coalesce((select jsonb_agg(n.name order by n.name) from public.arctic_circle c
         join public.player_names n using (user_id)), '[]'::jsonb))
    || jsonb_build_object('place', coalesce((select jsonb_object_agg(k, coalesce((select jsonb_object_agg(n.name, h.place) from public.title_holders h
         join public.player_names n using (user_id) where h.week = prev and h.kind = k and h.place is not null), '{}'::jsonb))
       from unnest(array['job', 'delivery', 'saver', 'rich', 'fund', 'bike']) k), '{}'::jsonb));
end $$;
revoke all on function public.title_wearers() from public;
grant execute on function public.title_wearers() to anon, authenticated;
