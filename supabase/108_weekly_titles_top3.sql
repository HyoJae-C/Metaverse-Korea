-- 108: weekly kings go to the top three (Yozi 2026-12-08), after 103 and 104.
-- Run once: Supabase → SQL Editor → New query → paste → Run. Safe to run again.
--
-- Each number-one title (알바왕, 배달왕, 저축왕, 주식부자, 펀드매니저, 엄복동)
-- now goes to the week's top title_settings.king_n (3) players, by the same
-- order as the board (more first, then whoever got there first). The name tag
-- shows 🥇 🥈 🥉 for the place instead of the title's icon, on a gold, silver
-- or bronze ribbon. Goal titles (모범생 …) are unchanged. A player with
-- nothing that week still never places.
-- Weeks already settled keep their one holder (place 1).
--
-- Operator:
--   update public.title_settings set king_n = 3;   -- 1 = number one only again

alter table public.title_settings add column if not exists king_n int not null default 3 check (king_n between 1 and 10);
alter table public.title_holders add column if not exists place smallint; -- 1–3 for a king; null for a goal
update public.title_holders set place = 1 where place is null
  and kind in ('job', 'delivery', 'saver', 'rich', 'fund', 'bike');

create or replace function public.title_settle(w timestamptz) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  k text;
  top int := (select king_n from public.title_settings where id = 1);
begin
  if w + interval '7 days' > now() then return; end if;
  insert into public.title_weeks (week) values (w) on conflict do nothing;
  if not found then return; end if; -- someone else settled it
  begin perform public.invest_catch_up(); exception when others then null; end; -- (prices up to now)
  foreach k in array array['job', 'delivery', 'saver', 'rich', 'fund', 'bike'] loop
    insert into public.title_holders (week, kind, user_id, n, place)
    select w, k, r.user_id, r.n, r.place from (
      select s.user_id, s.n, row_number() over (order by s.n desc, s.last_at asc, s.user_id) as place
      from public.title_scores(k, w) s where s.n > 0
    ) r where r.place <= coalesce(top, 3);
  end loop;
  insert into public.title_holders (week, kind, user_id, n)
  select w, g.kind, g.user_id, g.n from public.title_goals(w) g where g.n >= g.need;
end $$;
revoke all on function public.title_settle(timestamptz) from public, anon, authenticated;

-- { status, until, job: [names, by place], …, place: { job: { name: 1–3 }, … } }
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
    || jsonb_build_object('place', coalesce((select jsonb_object_agg(k, coalesce((select jsonb_object_agg(n.name, h.place) from public.title_holders h
         join public.player_names n using (user_id) where h.week = prev and h.kind = k and h.place is not null), '{}'::jsonb))
       from unnest(array['job', 'delivery', 'saver', 'rich', 'fund', 'bike']) k), '{}'::jsonb));
end $$;
revoke all on function public.title_wearers() from public;
grant execute on function public.title_wearers() to anon, authenticated;
