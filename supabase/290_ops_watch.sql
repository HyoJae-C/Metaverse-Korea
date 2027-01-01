-- 👁 Watch a player (admin.html, Live map and Reports): where one account is
-- right now, and which page id it plays under, so the operator's view can
-- follow it. Operators only: anyone else gets an error, here on the server.
--
-- A home is never shown, whoever's it is: for someone in a home this says
-- only that (no spot, no page id, so no way into the home's room either).
-- The names of the homes are homes.json's ids (tests/watch.test.mjs checks).
-- Religious places (Myeongdong Cathedral, Jogyesa, Bongeunsa: the halls and
-- their grounds) are never shown either, the same way: src/data/worship.js.
--
-- Reads only. Nothing about the watching is written anywhere the watched
-- player's game could read.
-- Needs 008, 019 and 116. Run once in Supabase → SQL Editor. Safe to run again.

create or replace function public.ops_watch(target uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  w public.player_where;
  who text;
  age real;
begin
  if not exists (select 1 from public.operators o where o.user_id = auth.uid()) then
    raise exception 'operators only' using errcode = '42501';
  end if;
  select * into w from public.player_where p where p.user_id = target;
  select n.name into who from public.player_names n where n.user_id = target;
  if w.user_id is null then return jsonb_build_object('state', 'gone', 'name', who); end if;
  who := coalesce(who, nullif(w.name, ''), '?');
  age := extract(epoch from now() - w.updated_at)::real;
  if age > 90 then return jsonb_build_object('state', 'gone', 'name', who, 'age', age); end if;
  if w.place in ('forest-lane-apt', 'sunny-villa') then
    return jsonb_build_object('state', 'home', 'name', who, 'age', age);
  end if;
  if w.place in ('myeongdong-cathedral', 'jogyesa-daeungjeon', 'bongeunsa-daeungjeon')
    or (w.place = 'street' and (
      (w.x between -1542 and -1478 and w.z between -556 and -483)
      or (w.x between -1659 and -1609 and w.z between -845 and -791)
      or (w.x between -50 and 79 and w.z between 744 and 866))) then
    return jsonb_build_object('state', 'worship', 'name', who, 'age', age);
  end if;
  return jsonb_build_object(
    'state', 'here', 'name', who, 'age', age, 'place', w.place, 'x', w.x, 'z', w.z,
    -- The page ids this account claimed (019), newest first: one a visit.
    'nets', coalesce((select jsonb_agg(c.net_id) from (
      select i.net_id from public.chat_ids i where i.user_id = target order by i.created_at desc limit 4) c), '[]'::jsonb),
    -- The escape game being played: its team has a room of its own.
    'run', (select r.id from public.escape_members m join public.escape_runs r on r.id = m.run_id
      where m.user_id = target and not m.quit and r.status = 'playing' order by r.started_at desc nulls last limit 1));
end $$;
revoke all on function public.ops_watch(uuid) from public, anon;
grant execute on function public.ops_watch(uuid) to authenticated;
