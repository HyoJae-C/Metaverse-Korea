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
