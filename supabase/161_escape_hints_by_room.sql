-- Escape rooms: how many hints each room gives (Yozi 2026-12-19: "every room
-- has 6 hints; shouldn't they differ?"). By the room's fire: 🔥2 → 3, 🔥3 → 4,
-- 🔥4 → 5, 🔥5 → 6, and the long rooms (12+ puzzles or 50 minutes) more
-- (Yozi picked "the rule, and more for the long rooms"):
--   seongsu 3 · press 4 · hongdae 4 · gangnam 5 · shaman 6 · jewel 6 · train 6 · study 8
-- (cheshire is set by its own thread.) Games already running keep counting
-- against the new number from their next hint. Run once; running again changes nothing.

update public.escape_settings set hints = 4 where id = 1;            -- press (the first room keeps its numbers here)
update public.escape_room_defs set hints = 3 where room = 'seongsu';
update public.escape_room_defs set hints = 4 where room = 'hongdae';
update public.escape_room_defs set hints = 5 where room = 'gangnam';
update public.escape_room_defs set hints = 6 where room = 'shaman';
update public.escape_room_defs set hints = 6 where room = 'jewel';
update public.escape_room_defs set hints = 6 where room = 'train';
update public.escape_room_defs set hints = 8 where room = 'study';

-- Check: select room, hints from public.escape_room_defs order by room; select hints from public.escape_settings;

-- The notebook's escape page also says the fewest hints I used in each room,
-- out of the room's hints now (Yozi 2026-12-19: "show in the record how many hints were used").
create or replace function public.escape_book() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  return jsonb_build_object('status', 'ok', 'open', (public.escape_is_open('press') or exists (select 1 from public.escape_room_defs d where public.escape_is_open(d.room))),
    'rooms', (select coalesce(jsonb_agg(jsonb_build_object('room', x.room, 'clears', x.n, 'best_ms', x.best, 'stars', x.stars,
                'least_hints', x.least, 'hint_max', (select d.hints from public.escape_def(x.room) d),
                'first_at', (extract(epoch from x.first_at) * 1000)::bigint)), '[]'::jsonb)
              from (select c.room, count(*) as n, min(c.ms) as best, max(c.stars) as stars, min(c.hints) as least, min(c.at) as first_at
                    from public.escape_clears c where c.user_id = uid group by c.room) x));
end $$;
revoke all on function public.escape_book() from public, anon;
grant execute on function public.escape_book() to authenticated;
