-- 150: the traveler level (여행자 레벨, Yozi 2026-12-15~17). Run once; safe to
-- run again (the start-level backfill gives each account its start XP once).
--
-- Experience points (XP) come from doing things, mostly things you repeat
-- (Yozi: "오히려 반복하는 콘텐츠에 줘야 오래 할 이유가 생기는 거 아니니?"), with no
-- daily limit. Each finished action gives a fixed amount ("초당으로 돈을 주는 건
-- 말이 안 돼"): the amounts were set from how long the action usually takes,
-- about 10 XP a minute in every kind of play, but taking longer never gives
-- more. Buying things, ads, the bank, investing, gifts and codes give none,
-- so money can't buy a level.
--
-- The browser never names an amount. XP is written here, by the server, as a
-- line in xp_log (the receipt), when the server's own record of the action is
-- written: a fish landed (title_fish), a shift paid, a word learned, a
-- mission, a stamp, a medal (coin_ledger), a bed watered (farm_beds), a crop
-- picked (farm_barn), a dish upgrade tried, an escape room cleared for the
-- first time, pet bond points, a Seoul
-- Outing person paid (r 'first': kind 'first_step', 40/60/100 by level).
-- Other server functions add theirs with xp_grant(). Games with no server
-- record (minigames, board games, workouts) call xp_play(kind) when a round
-- is over: a fixed amount per finished play (xp_play_kinds).
--
-- Levels 1..200. Points from one level to the next: 20 + 4 x L^1.6 rounded to
-- tens below level 60, then that of 60 plus 45 for every level past 60
-- (src/core/player-level.js has the same numbers, tests check them). About:
-- Lv 8 in the first 45 minutes, Lv 17 in four hours, Lv 36 in thirty,
-- Lv 100 after 350 hours, Lv 200 after 1,500 ("200으로 하는 건 어때?").
--
-- Accounts that played before start where their server records put them
-- (one xp_log line, kind 'start'): the same amounts applied to every receipt
-- before this file ran.
--
-- Operator:
--   What each action gives:     select * from public.xp_rules order by kind;
--   What each game gives:       select * from public.xp_play_kinds order by xp;
--   Change one:                 update public.xp_rules set xp = 12 where kind = 'job_delivery';
--   A player's level:           select public.xp_level('<user id>');
--   Top levels:                 select user_id, xp, lv from public.xp_totals order by xp desc limit 20;
--   What gave XP today:         select kind, count(*), sum(xp) from public.xp_log where at >= public.kst_day_start() group by 1 order by 3 desc;

-- ---------- what each action gives ----------
create table if not exists public.xp_rules (
  kind text primary key,
  xp int not null check (xp between 0 and 100000),
  capped boolean not null default true, -- counts toward the hourly safety cap (repeated play)
  what text
);
alter table public.xp_rules enable row level security;
revoke all on public.xp_rules from anon, authenticated;

insert into public.xp_rules (kind, xp, capped, what) values
  ('fish',          3, true,  'a fish landed by hand (title_fish_landed)'),
  ('fish_rare',     5, true,  'extra for a ★3 or better fish'),
  ('job_shift',     7, true,  'a convenience store or serving shift paid'),
  ('job_delivery', 11, true,  'a delivery run paid'),
  ('vocab',         3, true,  'a word learned at the academy'),
  ('farm_water',    5, true,  'a farm bed watered (once a day each)'),
  ('farm_pick',    20, true,  'a crop picked'),
  ('farm_fresh',   10, true,  'extra for a fresh crop'),
  ('upgrade',       5, true,  'a dish upgrade tried'),
  ('kimchi',       30, true,  'kimchi made and sold'),
  ('walk',          0, true,  'off (Yozi 2026-12-17: walking gives no XP); was 3 per 250 game metres'),
  ('pet',           1, true,  'a pet bond point'),
  ('mission',     100, false, 'a person of the day finished'),
  ('mission_old',  50, false, 'an old daily mission (before 2026-12-15 04:14 KST), start level only'),
  ('first_step',   40, false, 'a Seoul Outing person (the caller names the amount)'),
  ('quest',        20, false, 'a guide or square quest'),
  ('checkin',      20, false, 'the daily check-in'),
  ('together',     20, false, 'a high five or cooking together'),
  ('stamp',        30, false, 'a tour stamp, once each'),
  ('medal',        20, false, 'a minigame medal, once per game and medal'),
  ('view',         30, false, 'a view or experience, once each'),
  ('order',        30, false, 'first time ordering a menu, once each'),
  ('trail',       100, false, 'a walking course finished, once each'),
  ('academy',      20, false, 'a Korean lesson passed the first time'),
  ('academy_cert', 50, false, 'a Korean lesson certificate'),
  ('escape',       60, false, 'an escape room cleared the first time: this x its flames'),
  ('play',          0, true,  'a game or workout finished (xp_play_kinds names the amount)'),
  ('start',         0, false, 'start level from the records before 150 (the amount is computed)')
on conflict (kind) do update set what = excluded.what, capped = excluded.capped;
-- (xp itself is not overwritten on a second run, so a value tuned later stays)
-- Walking and biking give no XP (Yozi 2026-12-17 "빼줘"; set on the server the same day).
-- The start levels below still count the steps before that day.
update public.xp_rules set xp = 0 where kind = 'walk';

-- Flames of each escape room (the rooms' rules in src/core/escape-*-rules.js).
create table if not exists public.xp_escape_fire (
  room text primary key,
  fire int not null check (fire between 1 and 5)
);
alter table public.xp_escape_fire enable row level security;
revoke all on public.xp_escape_fire from anon, authenticated;
insert into public.xp_escape_fire (room, fire) values
  ('press', 3), ('seongsu', 2), ('hongdae', 3), ('gangnam', 4), ('jewel', 4), ('shaman', 5), ('study', 4)
on conflict (room) do nothing;

create table if not exists public.xp_settings (
  id int primary key default 1 check (id = 1),
  hour_max int not null default 1200 check (hour_max >= 0) -- repeated-play XP an account may get in an hour (about twice what play gives)
);
insert into public.xp_settings (id) values (1) on conflict (id) do nothing;
alter table public.xp_settings enable row level security;
revoke all on public.xp_settings from anon, authenticated;

-- ---------- the curve ----------
create table if not exists public.xp_levels (
  lv int primary key check (lv between 1 and 1000),
  xp bigint not null check (xp >= 0) -- total XP to reach this level
);
alter table public.xp_levels enable row level security;
revoke all on public.xp_levels from anon, authenticated;

-- Points from level l to l + 1.
create or replace function public.xp_need(l int) returns int
language sql immutable as $$
  select case when l < 60
    then greatest(10, (round((20 + 4 * power(l::numeric, 1.6)) / 10) * 10)::int)
    else (round((20 + 4 * power(60::numeric, 1.6)) / 10) * 10)::int + 45 * (l - 60)
  end
$$;

insert into public.xp_levels (lv, xp)
select g.lv, coalesce(sum(public.xp_need(k.l)), 0)
from generate_series(1, 200) as g(lv)
left join generate_series(1, 199) as k(l) on k.l < g.lv
group by g.lv
on conflict (lv) do update set xp = excluded.xp;

create or replace function public.xp_level_of(p_xp bigint) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(max(lv), 1) from public.xp_levels where xp <= greatest(p_xp, 0)
$$;
revoke all on function public.xp_level_of(bigint) from public, anon, authenticated;

-- ---------- receipts and totals ----------
create table if not exists public.xp_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  ref text not null,
  xp int not null check (xp >= 0),
  at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index if not exists xp_log_user_at on public.xp_log (user_id, at desc);
alter table public.xp_log enable row level security;
revoke all on public.xp_log from anon, authenticated;

create table if not exists public.xp_totals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp bigint not null default 0 check (xp >= 0),
  lv int not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.xp_totals enable row level security;
revoke all on public.xp_totals from anon, authenticated;

-- Give XP: once per (account, kind, ref). p_xp: the amount (null: the rule's).
-- Repeated play (rules marked capped) stops at xp_settings.hour_max an hour.
-- Returns what was given (0: already given, unknown kind or over the cap).
-- Only for other server functions; the browser can't call it.
create or replace function public.xp_grant(p_uid uuid, p_kind text, p_ref text, p_xp int default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  r public.xp_rules;
  v int;
  v_hour bigint;
  v_cap int;
  v_total bigint;
begin
  if p_uid is null or p_kind is null or p_ref is null then return 0; end if;
  select * into r from public.xp_rules where kind = p_kind;
  if not found then return 0; end if;
  v := greatest(0, least(coalesce(p_xp, r.xp), 100000));
  if v = 0 then return 0; end if;
  if r.capped then
    select hour_max into v_cap from public.xp_settings where id = 1;
    select coalesce(sum(l.xp), 0) into v_hour from public.xp_log l
      join public.xp_rules q on q.kind = l.kind and q.capped
      where l.user_id = p_uid and l.at > now() - interval '1 hour';
    v := least(v, greatest(0, coalesce(v_cap, 1200) - v_hour)::int);
    if v = 0 then return 0; end if;
  end if;
  insert into public.xp_log (user_id, kind, ref, xp) values (p_uid, p_kind, left(p_ref, 120), v)
    on conflict (user_id, kind, ref) do nothing;
  if not found then return 0; end if;
  insert into public.xp_totals (user_id, xp) values (p_uid, v)
    on conflict (user_id) do update set xp = public.xp_totals.xp + excluded.xp, updated_at = now()
    returning xp into v_total;
  update public.xp_totals set lv = public.xp_level_of(v_total) where user_id = p_uid;
  return v;
end $$;
revoke all on function public.xp_grant(uuid, text, text, int) from public, anon, authenticated;

-- An account's level (for other server functions, e.g. Seoul Outing).
create or replace function public.xp_level(p_uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select lv from public.xp_totals where user_id = p_uid), 1)
$$;
revoke all on function public.xp_level(uuid) from public, anon, authenticated;

-- Mine, for the game: { lv, xp, into (points into this level), need (points
-- from this level to the next; 0 at the top), top }.
create or replace function public.my_level() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_xp bigint;
  v_lv int;
  v_at bigint;
  v_next bigint;
  v_top int;
begin
  if uid is null then return null; end if;
  select coalesce((select xp from public.xp_totals where user_id = uid), 0) into v_xp;
  v_lv := public.xp_level_of(v_xp);
  select max(lv) into v_top from public.xp_levels;
  select xp into v_at from public.xp_levels where lv = v_lv;
  select xp into v_next from public.xp_levels where lv = v_lv + 1;
  return jsonb_build_object('lv', v_lv, 'xp', v_xp, 'into', v_xp - v_at,
    'need', case when v_next is null then 0 else v_next - v_at end, 'top', v_top);
end $$;
revoke all on function public.my_level() from public, anon;
grant execute on function public.my_level() to authenticated;

-- ---------- where XP comes from: the server's own records ----------

-- Money receipts: shifts, words, missions, quests, stamps, medals... (op id = ref)
create or replace function public.xp_on_ledger() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k text;
begin
  if new.status <> 'ok' or new.n <= 0 then return new; end if;
  k := case
    when new.kind = 'vocab' then 'vocab'
    when new.kind <> 'earn' then null
    when new.r = 'job' then 'job_shift'
    when new.r = 'delivery' then 'job_delivery'
    when new.r = 'academy' and new.n >= 20000 then 'academy_cert'
    when new.r in ('mission', 'quest', 'checkin', 'together', 'stamp', 'medal', 'view', 'order', 'trail', 'kimchi', 'academy') then new.r
    when new.r = 'cook' then 'together'
    else null end;
  if k is not null then perform public.xp_grant(new.user_id, k, new.op_id::text); end if;
  -- A Seoul Outing person (r 'first', a fixed op id per person, 141/143):
  -- 40 XP up to Lv 20, 60 up to Lv 40, 100 after (the quest thread's numbers).
  if new.kind = 'earn' and new.r = 'first' then
    perform public.xp_grant(new.user_id, 'first_step', new.op_id::text,
      case when public.xp_level(new.user_id) <= 20 then 40 when public.xp_level(new.user_id) <= 40 then 60 else 100 end);
  end if;
  return new;
end $$;
drop trigger if exists xp_on_ledger on public.coin_ledger;
create trigger xp_on_ledger after insert on public.coin_ledger
  for each row execute function public.xp_on_ledger();

-- Fish landed (title_fish_landed counts them a week at a time; auto fishing
-- never lands ★3+, and is told apart by its 60 s gap only there, so a fish is
-- 'fish' here and the gap rule keeps auto fishing slow).
create or replace function public.xp_on_fish() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d int := new.n - coalesce(case when tg_op = 'UPDATE' then old.n end, 0);
  dr int := new.rare - coalesce(case when tg_op = 'UPDATE' then old.rare end, 0);
  i int;
begin
  for i in 1 .. least(greatest(d, 0), 5) loop
    perform public.xp_grant(new.user_id, 'fish', new.week::text || ':' || (new.n - i + 1));
  end loop;
  for i in 1 .. least(greatest(dr, 0), 5) loop
    perform public.xp_grant(new.user_id, 'fish_rare', new.week::text || ':' || (new.rare - i + 1));
  end loop;
  return new;
end $$;
drop trigger if exists xp_on_fish on public.title_fish;
create trigger xp_on_fish after insert or update of n, rare on public.title_fish
  for each row execute function public.xp_on_fish();

-- A farm bed watered.
create or replace function public.xp_on_water() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.waters > coalesce(old.waters, 0) then
    perform public.xp_grant(new.user_id, 'farm_water', new.bed || ':' || new.planted_at::text || ':' || new.waters);
  end if;
  return new;
end $$;
drop trigger if exists xp_on_water on public.farm_beds;
create trigger xp_on_water after update of waters on public.farm_beds
  for each row execute function public.xp_on_water();

-- A crop picked into the barn (selling takes from the barn and gives nothing).
create or replace function public.xp_on_pick() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  ref text := gen_random_uuid()::text;
begin
  if new.n > coalesce(case when tg_op = 'UPDATE' then old.n end, 0) then
    perform public.xp_grant(new.user_id, 'farm_pick', ref);
    if new.fresh then perform public.xp_grant(new.user_id, 'farm_fresh', ref); end if;
  end if;
  return new;
end $$;
drop trigger if exists xp_on_pick on public.farm_barn;
create trigger xp_on_pick after insert or update of n on public.farm_barn
  for each row execute function public.xp_on_pick();

-- A dish upgrade tried.
create or replace function public.xp_on_upgrade() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.xp_grant(new.user_id, 'upgrade', new.id::text);
  return new;
end $$;
drop trigger if exists xp_on_upgrade on public.upgrade_tries;
create trigger xp_on_upgrade after insert on public.upgrade_tries
  for each row execute function public.xp_on_upgrade();

-- An escape room cleared: the first time in each room only.
create or replace function public.xp_on_escape() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  f int;
  per int;
begin
  select fire into f from public.xp_escape_fire where room = new.room;
  select xp into per from public.xp_rules where kind = 'escape';
  perform public.xp_grant(new.user_id, 'escape', new.room, coalesce(f, 3) * coalesce(per, 60));
  return new;
end $$;
drop trigger if exists xp_on_escape on public.escape_clears;
create trigger xp_on_escape after insert on public.escape_clears
  for each row execute function public.xp_on_escape();

-- Pet bond points (at most 20 a day, the bond's own rule).
create or replace function public.xp_on_pet() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d int := new.pts - coalesce(case when tg_op = 'UPDATE' then old.pts end, 0);
  per int;
begin
  if d <= 0 then return new; end if;
  select xp into per from public.xp_rules where kind = 'pet';
  perform public.xp_grant(new.user_id, 'pet', new.pet || ':' || new.pts, least(d, 20) * coalesce(per, 1));
  return new;
end $$;
drop trigger if exists xp_on_pet on public.pet_bond;
create trigger xp_on_pet after insert or update of pts on public.pet_bond
  for each row execute function public.xp_on_pet();

-- Steps and bike metres (report_where drops jumps, rides and made-up moves).
create or replace function public.xp_on_move() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  a bigint := floor(coalesce(case when tg_op = 'UPDATE' then old.m end, 0) / 250);
  b bigint := floor(new.m / 250);
  i bigint;
begin
  for i in a + 1 .. least(b, a + 4) loop
    perform public.xp_grant(new.user_id, 'walk', new.week::text || ':' || new.kind || ':' || i);
  end loop;
  return new;
end $$;
drop trigger if exists xp_on_move on public.title_move;
create trigger xp_on_move after insert or update of m on public.title_move
  for each row execute function public.xp_on_move();

-- ---------- games and workouts with no server record: xp_play(kind) ----------
-- The game calls xp_play('<kind>') when a round is over (a minigame, a board
-- game, a lane of bowling, nine holes of golf, a set at the gym...). Each
-- finished play gives the same fixed amount, however long it took ("초당으로
-- 돈을 주는 건 말이 안 돼"); the amounts are about 10 XP for each minute such a
-- round usually lasts. A kind gives again only after gap_sec, a bit over half
-- a usual round, so tapping "again" at once gives nothing; the hourly cap
-- (xp_settings.hour_max) holds over all of them.
create table if not exists public.xp_play_kinds (
  kind text primary key,
  xp int not null check (xp between 0 and 1000),
  gap_sec int not null check (gap_sec >= 5),
  what text
);
alter table public.xp_play_kinds enable row level security;
revoke all on public.xp_play_kinds from anon, authenticated;

insert into public.xp_play_kinds (kind, xp, gap_sec, what) values
  ('cook_game',   25,  75, 'kimbap, japchae, pocha, ramen minigame'),
  ('cook_class',  40, 120, 'a cooking class dish'),
  ('grill',       40, 120, 'samgyeopsal grilled at the table'),
  ('jegi',        20,  40, 'jegi kicking'),
  ('tuho',        20,  40, 'tuho throwing'),
  ('neol',        20,  40, 'neolttwigi'),
  ('yut',         40, 120, 'a game of yut'),
  ('karaoke',     30,  90, 'a karaoke song'),
  ('runway',      20,  60, 'a runway walk'),
  ('basketball',  20,  45, 'a basketball round'),
  ('batting',     10,  25, 'a batting round'),
  ('darts',       10,  25, 'a game of darts'),
  ('climb',       10,  25, 'a climbing problem topped'),
  ('aim',          5,  15, 'an aim round'),
  ('gallery',      5,  15, 'a shooting gallery round'),
  ('strike',      50, 150, 'a Neon Strike match'),
  ('bowling',     50, 150, 'a game of bowling'),
  ('golf',       110, 330, 'nine holes of screen golf'),
  ('omok',        40, 120, 'a board game: omok'),
  ('onecard',     40, 120, 'a board game: one card'),
  ('croc',        15,  40, 'a board game: crocodile teeth'),
  ('pirate',      15,  40, 'a board game: pirate in a barrel'),
  ('bulldog',     15,  40, 'a board game: sleepy bulldog'),
  ('tower',       15,  40, 'a board game: block tower'),
  ('thief',       40, 120, 'a board game: skull thief'),
  ('fruitbell',   40, 120, 'a board game: fruit bell'),
  ('bingo',       60, 180, 'a board game: bingo'),
  ('gimbap',      60, 180, 'a board game: gimbap master'),
  ('ladders',     60, 180, 'a board game: snakes and ladders'),
  ('mafia',      100, 300, 'a board game: mafia'),
  ('yoga',        30,  90, 'a yoga or pilates flow'),
  ('gym',         10,  30, 'a set at the gym'),
  ('sauna',       20,  60, 'a sauna or ice room finished'),
  ('pool',        10,  30, 'a swimming race'),
  ('bumper',      15,  45, 'a bumper car round'),
  ('ride',        15,  45, 'a theme park ride')
on conflict (kind) do update set what = excluded.what;
-- (xp and gap_sec are not overwritten on a second run, so tuned values stay)

create table if not exists public.xp_play_last (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  at timestamptz not null default now(),
  primary key (user_id, kind)
);
alter table public.xp_play_last enable row level security;
revoke all on public.xp_play_last from anon, authenticated;

-- Returns the XP given (0: unknown kind, too soon after the last one, or over the hourly cap).
create or replace function public.xp_play(p_kind text) returns int
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  k public.xp_play_kinds;
  v_at timestamptz;
begin
  if uid is null then return 0; end if;
  select * into k from public.xp_play_kinds where kind = p_kind;
  if not found or k.xp <= 0 then return 0; end if;
  select at into v_at from public.xp_play_last where user_id = uid and kind = p_kind for update;
  if v_at is not null and v_at > now() - make_interval(secs => k.gap_sec) then return 0; end if;
  insert into public.xp_play_last (user_id, kind, at) values (uid, p_kind, now())
    on conflict (user_id, kind) do update set at = excluded.at;
  return public.xp_grant(uid, 'play', p_kind || ':' || gen_random_uuid()::text, k.xp);
end $$;
revoke all on function public.xp_play(text) from public, anon;
grant execute on function public.xp_play(text) to authenticated;

-- ---------- the profile card: what anyone sees when they tap a player ----------
-- (Yozi 2026-12-17: no level on name tags; tap someone and a card shows it.)
-- By the name the server knows them by: { lv, face, look (only for the 'me'
-- face), rel ('me' | 'friend' | 'out' I asked | 'in' they asked | 'none'),
-- status (only to their friends, as in MODUTALK) }, or null for no such name.
-- No XP numbers: only the level.
create or replace function public.player_card(p_name text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  them uuid;
  f public.player_faces;
  v_rel text;
begin
  if me is null or p_name is null then return null; end if;
  select n.user_id into them from public.player_names n where n.name_key = public.name_key(left(p_name, 16));
  if them is null then return null; end if;
  select * into f from public.player_faces where user_id = them;
  v_rel := case
    when them = me then 'me'
    when exists (select 1 from public.friends where user_id = me and friend_id = them)
     and exists (select 1 from public.friends where user_id = them and friend_id = me) then 'friend'
    when exists (select 1 from public.friends where user_id = me and friend_id = them) then 'out'
    when exists (select 1 from public.friends where user_id = them and friend_id = me) then 'in'
    else 'none' end;
  return jsonb_build_object(
    'lv', public.xp_level(them),
    'face', f.face,
    'look', case when f.face = 'me' then f.look end,
    'rel', v_rel,
    'status', case when v_rel in ('me', 'friend') then f.status end);
end $$;
revoke all on function public.player_card(text) from public, anon;
grant execute on function public.player_card(text) to authenticated;

-- ---------- start levels from the records before this file ----------
do $$
begin
  with led as (
    select l.user_id, sum(case
      when l.kind = 'vocab' then 3
      when l.kind <> 'earn' then 0
      when l.r = 'fish' then 3
      when l.r = 'job' then 7
      when l.r = 'delivery' then 11
      when l.r = 'mission' and l.at < timestamptz '2026-12-14 19:14:00+00' then 50
      when l.r = 'mission' then 100
      when l.r in ('quest', 'checkin', 'together', 'cook', 'medal') then 20
      when l.r = 'academy' and l.n >= 20000 then 50
      when l.r in ('stamp', 'view', 'order', 'kimchi') then 30
      when l.r = 'academy' then 20
      when l.r = 'trail' then 100
      when l.r = 'first' then 40
      else 0 end) xp
    from public.coin_ledger l
    where l.status = 'ok' and l.n > 0
    group by l.user_id
  ), esc as (
    select c.user_id, sum(coalesce(f.fire, 3) * 60) xp
    from (select distinct user_id, room from public.escape_clears) c
    left join public.xp_escape_fire f on f.room = c.room
    group by c.user_id
  ), pet as (
    select user_id, sum(pts) xp from public.pet_bond group by user_id
  ), mv as (
    select user_id, sum(floor(m / 250) * 3) xp from public.title_move group by user_id
  ), up as (
    select user_id, count(*) * 5 xp from public.upgrade_tries group by user_id
  ), al as (
    select user_id, sum(xp)::bigint xp from (
      select * from led union all select * from esc union all select * from pet
      union all select * from mv union all select * from up) s
    group by user_id
  ), ins as (
    insert into public.xp_log (user_id, kind, ref, xp)
    select al.user_id, 'start', 'start', least(al.xp, 2000000000)::int from al
    where al.xp > 0 and exists (select 1 from auth.users u where u.id = al.user_id)
    on conflict (user_id, kind, ref) do nothing
    returning user_id, xp
  )
  insert into public.xp_totals (user_id, xp)
  select user_id, xp from ins
  on conflict (user_id) do update set xp = public.xp_totals.xp + excluded.xp, updated_at = now();
  -- Escape rooms already cleared count once; a later clear gives no more.
  insert into public.xp_log (user_id, kind, ref, xp)
  select distinct c.user_id, 'escape', c.room, 0 from public.escape_clears c
  on conflict (user_id, kind, ref) do nothing;
  update public.xp_totals set lv = public.xp_level_of(xp);
end $$;
