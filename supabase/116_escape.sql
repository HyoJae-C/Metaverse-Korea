-- 116: escape rooms (방탈출, Yozi 2026-12-10). The first room: the Euljiro
-- basement, a closed print shop (을지로 지하실, "마지막 인쇄"). One to four
-- players walk in as a team and have 25 minutes for three rooms and ten
-- puzzles.
-- Run once: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 003_names.sql, 009_admin.sql, 015_wallet.sql and 018_won.sql.
-- Before this is run the game's front desk says the room is being set up.
--
-- The server makes every team its own answers, keeps them, and judges every
-- try; the browser only ever gets the pieces of the clues that this player
-- may see (a team's clues are dealt out between its members, so they have
-- to talk), and only of puzzles the team has reached. The clock is the
-- server's. src/core/escape-rules.js has the same rules for a game with no
-- server (alone, nothing kept).
--
--   escape_state(room, run)   everything the game shows: the price, my best
--                             time, the teams waiting at the desk, my team,
--                             and in a game what is done, the clock and my
--                             pieces of the clues
--   escape_open(room)         a new team waiting at the desk (I lead it)
--   escape_join(run)          join a waiting team (4 at most)
--   escape_leave(run)         leave: a waiting team (the leader leaving ends
--                             it), or give up a game (the others play on)
--   escape_begin(op, run)     the leader starts: the answers are made, the
--                             clock runs, the leader pays the price
--   escape_enter(op, run)     every other member pays their own price as
--                             they go down the stairs; no clue before that
--   escape_try(run, k, answer)  a lock (puzzles 0 1 3 4 5 6 8 9)
--   escape_search(run, prop)  look into a thing in the room: the key
--                             (puzzle 2) or a piece of the torn order (6)
--   escape_step(run, what)    the press: power, paper, forme, in the
--                             manual's order (puzzle 7)
--   escape_lever(run, i)      then its two levers: both inside lever_ms,
--                             by two people (alone: one after the other
--                             inside solo_lever_ms)
--   escape_hint(run, k)       the next hint of a puzzle: 1 where, 2 how,
--                             3 the answer; each one counts
--
-- The ten puzzles (bit k of escape_runs.done), and what each needs first:
--   0 the plate's mirrored digits → the desk drawer
--   1 the page layout's blanks → the filing cabinet            (0)
--   2 the key, where the owner's note shows → the workshop door (1)
--   3 the order against the proof: the wrong lines → the toolbox (2)
--   4 the four inks in the press's order                         (2)
--   5 the type, set backwards                                    (2)
--   6 the torn order's six pieces: its number → the basement door (2)
--   7 run the press: three steps in the manual's order, two levers (3 4 5)
--   8 the dispatch ledger: the one line that fits → the safe     (6)
--   9 the four stamps in the order of the work → the back door   (7 8)
-- Getting out writes one line for each member in escape_clears: the receipt
-- of the keepsake (the game gives the proof sheet to whoever has a line
-- here, once), the time and the stars. It cannot be bought: the only way to
-- a line is a team that got out.
-- Money: the price leaves the wallet with a coin_ledger line (kind
-- 'escape', note 'escape:<room>'); the same op sent twice pays once.
--
-- What the server cannot check: where a player stands. Someone who edits
-- the game could press a lock from the stairs, but cannot know an answer: a
-- wrong try costs wait_ms (and every fifth 10 seconds).
--
-- Operator:
--   Open to everyone (it starts operators-only):
--     update public.escape_settings set ops_only = false;
--   Close it, the price, the minutes, the hints:
--     update public.escape_settings set open = false;
--     update public.escape_settings set fee = 5000, mins = 25, hints = 6;
--   Today's games:
--     select status, count(*) from public.escape_runs
--     where created_at >= public.kst_day_start() group by 1;
--   The fastest teams:
--     select run_id, min(ms) ms, max(team) team, max(hints) hints, min(at) at
--     from public.escape_clears where room = 'press' group by 1 order by 2 limit 10;

create table if not exists public.escape_settings (
  id int primary key default 1 check (id = 1),
  open boolean not null default true,
  ops_only boolean not null default true,   -- operators only until it has been played through
  fee int not null default 5000 check (fee between 0 and 10000000),  -- won, each player
  mins int not null default 25 check (mins between 1 and 120),
  hints int not null default 6 check (hints between 0 and 10),
  wait_ms int not null default 2000 check (wait_ms between 0 and 600000),          -- after a wrong try
  lever_ms int not null default 3000 check (lever_ms between 500 and 600000),      -- the two levers, a team
  solo_lever_ms int not null default 15000 check (solo_lever_ms between 500 and 600000), -- alone
  away_ms int not null default 45000 check (away_ms between 5000 and 3600000)      -- not heard from: their clues go to the others
);
insert into public.escape_settings (id) values (1) on conflict (id) do nothing;
alter table public.escape_settings enable row level security;
revoke all on public.escape_settings from anon, authenticated;

create table if not exists public.escape_runs (
  id uuid primary key default gen_random_uuid(),
  room text not null check (room ~ '^[a-z]{2,16}$'),
  leader uuid not null references auth.users (id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'clear', 'fail', 'void')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ends_at timestamptz,
  finished_at timestamptz,
  n smallint not null default 0,          -- members when it began
  done int not null default 0,            -- bit k: puzzle k is solved
  step smallint not null default 0,       -- the press: steps done in the manual's order
  found text[] not null default '{}',     -- things a piece of the torn order was found in
  puz jsonb,                              -- the answers: never sent whole
  hints smallint not null default 0,
  hint_lv smallint[] not null default array_fill(0::smallint, array[10]), -- hints taken, puzzle by puzzle (0 to 3)
  tries int not null default 0,
  wait_until timestamptz,
  lever_at timestamptz[] not null default array[null, null]::timestamptz[],
  lever_by uuid[] not null default array[null, null]::uuid[]
);
-- (the first version of this file had four stages: should it have been run)
alter table public.escape_runs add column if not exists done int not null default 0;
alter table public.escape_runs add column if not exists step smallint not null default 0;
alter table public.escape_runs add column if not exists found text[] not null default '{}';
alter table public.escape_runs add column if not exists hint_lv smallint[] not null default array_fill(0::smallint, array[10]);
alter table public.escape_settings alter column mins set default 25;
alter table public.escape_settings alter column hints set default 6;
update public.escape_settings set mins = 25, hints = 6 where mins = 20 and hints = 3;
create index if not exists escape_runs_live on public.escape_runs (room, status) where status in ('lobby', 'playing');
alter table public.escape_runs enable row level security;
revoke all on public.escape_runs from anon, authenticated;

create table if not exists public.escape_members (
  run_id uuid not null references public.escape_runs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  idx smallint,                 -- 0..n-1 from the start of the game: which clues are mine
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  paid_op uuid,                 -- the payment (coin_ledger op_id)
  quit boolean not null default false,
  primary key (run_id, user_id)
);
create index if not exists escape_members_user on public.escape_members (user_id);
alter table public.escape_members enable row level security;
revoke all on public.escape_members from anon, authenticated;

-- One line for each player who got out: the receipt of the keepsake.
create table if not exists public.escape_clears (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  room text not null,
  run_id uuid not null references public.escape_runs (id) on delete cascade,
  ms int not null,
  hints smallint not null,
  team smallint not null,
  stars smallint not null,
  at timestamptz not null default now(),
  unique (user_id, run_id)
);
create index if not exists escape_clears_user on public.escape_clears (user_id, room);
alter table public.escape_clears enable row level security;
revoke all on public.escape_clears from anon, authenticated;

create or replace function public.escape_is_open() returns boolean
language sql stable security definer set search_path = public as $$
  select open and (not ops_only or public.am_operator()) from public.escape_settings where id = 1;
$$;
revoke all on function public.escape_is_open() from public, anon, authenticated;

-- Old teams: one that waited at the desk for 15 minutes is gone, a game
-- past its clock is lost.
create or replace function public.escape_sweep() returns void
language sql security definer set search_path = public as $$
  update public.escape_runs set status = 'void', finished_at = now()
    where status = 'lobby' and created_at < now() - interval '15 minutes';
  update public.escape_runs set status = 'fail', finished_at = ends_at
    where status = 'playing' and ends_at < now();
$$;
revoke all on function public.escape_sweep() from public, anon, authenticated;

-- A new team's answers.
--   plate:  4 digits, cut mirrored into a printing plate
--   pagesN, rows: a sheet of N pages folds so that the two page numbers
--           side by side always add up to N + 1; 4 such pairs, two with a
--           number missing (0)
--   stamps: the digit on each of the four stamps (received, set, proofed, printed)
--   memo:   the thing in the office the key is behind
--   order, proof: six lines of the order and of the proof; two or three of
--           the proof's lines are wrong
--   tins, seq: four inks, each tin with a number; the inks in the press's order
--   word, tiles: the word to print, and its type in a heap
--   hide:   the six things in the workshop that hide a piece of the torn order
--   manual: the press's first three steps, in order
--   ledger: six lines (order number, copies, paper size, shelf); one fits
--   ans:    the answer of each puzzle, as the game sends it
create or replace function public.escape_make() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  plate int[];
  n int := (array[8, 12, 16])[1 + floor(random() * 3)::int];
  pg int[];
  br int[];
  j int;
  v_rows jsonb := '[]'::jsonb;
  a1 text := '';
  stamps int[];
  memo text := (array['calendar', 'apron', 'radio', 'phone', 'trash'])[1 + floor(random() * 5)::int];
  pools jsonb := '[["100","250","300","500","750"],["A4","A5","A6","B5"],["12.08","12.16","12.18","12.24"],["1","2","4"],["8","12","16"],["80","100","120"]]';
  wrong int[];
  ord text[] := '{}';
  prf text[] := '{}';
  v text;
  w text;
  inks text[];
  nums int[];
  seq text[];
  tins jsonb := '[]'::jsonb;
  word text := (array['SEOUL', 'EULJI', 'PRINT', 'HANOK', 'MODU'])[1 + floor(random() * 5)::int];
  tiles text[];
  hide text[];
  slipno int := 100 + floor(random() * 900)::int;
  no2 int;
  manual text[];
  stores int[];
  qty2 text;
  size2 text;
  ledger jsonb;
begin
  select array_agg(floor(random() * 10)::int) into plate from generate_series(1, 4);
  select array_agg(floor(random() * 10)::int) into stamps from generate_series(1, 4);
  select array_agg(x order by x) into br from (select x from generate_series(1, 4) x order by random() limit 2) s;
  pg := array[n, 1, 2, n - 1, n - 2, 3, 4, n - 3];
  for i in 1..4 loop
    if i = any (br) then
      j := floor(random() * 2)::int; -- (0: the left number is missing, 1: the right)
      a1 := a1 || pg[i * 2 - 1 + j];
      v_rows := v_rows || jsonb_build_array(case when j = 0 then jsonb_build_array(0, pg[i * 2]) else jsonb_build_array(pg[i * 2 - 1], 0) end);
    else
      v_rows := v_rows || jsonb_build_array(jsonb_build_array(pg[i * 2 - 1], pg[i * 2]));
    end if;
  end loop;
  j := 2 + floor(random() * 2)::int;
  select array_agg(x) into wrong from (select x from generate_series(1, 6) x order by random() limit j) s;
  for i in 1..6 loop
    if i = 5 then
      v := n::text;
    else
      select x into v from jsonb_array_elements_text(pools -> (i - 1)) x order by random() limit 1;
    end if;
    w := v;
    if i = any (wrong) then
      select x into w from jsonb_array_elements_text(pools -> (i - 1)) x where x <> v order by random() limit 1;
    end if;
    ord := ord || v;
    prf := prf || w;
  end loop;
  select array_agg(x order by random()) into inks from unnest(array['C', 'M', 'Y', 'K']) x;
  select array_agg(x) into nums from (select x from generate_series(1, 9) x order by random() limit 4) s;
  select array_agg(x order by random()) into seq from unnest(inks) x;
  for i in 1..4 loop
    tins := tins || jsonb_build_object('ink', inks[i], 'num', nums[i]);
  end loop;
  select array_agg(x order by random()) into tiles from regexp_split_to_table(word, '') x;
  select array_agg(x) into hide from (select x from unnest(array['machine', 'inks', 'fuse', 'rolls', 'cutter', 'workbench', 'cart', 'lunch']) x order by random() limit 6) s;
  select array_agg(x order by random()) into manual from unnest(array['power', 'paper', 'forme']) x;
  select array_agg(x) into stores from (select x from generate_series(100, 999) x order by random() limit 6) s;
  select x into qty2 from jsonb_array_elements_text(pools -> 0) x where x <> ord[1] order by random() limit 1;
  select x into size2 from jsonb_array_elements_text(pools -> 1) x where x <> ord[2] order by random() limit 1;
  no2 := case when slipno > 500 then slipno - 2 else slipno + 2 end;
  select jsonb_agg(x order by random()) into ledger from (values
    (jsonb_build_object('no', slipno, 'qty', ord[1], 'size', ord[2], 'store', stores[1])),
    (jsonb_build_object('no', no2, 'qty', ord[1], 'size', ord[2], 'store', stores[2])),
    (jsonb_build_object('no', slipno, 'qty', qty2, 'size', ord[2], 'store', stores[3])),
    (jsonb_build_object('no', slipno, 'qty', ord[1], 'size', size2, 'store', stores[4])),
    (jsonb_build_object('no', no2, 'qty', qty2, 'size', ord[2], 'store', stores[5])),
    (jsonb_build_object('no', slipno, 'qty', qty2, 'size', size2, 'store', stores[6]))) t (x);
  return jsonb_build_object('plate', to_jsonb(plate), 'pagesN', n, 'rows', v_rows, 'stamps', to_jsonb(stamps), 'memo', memo,
    'order', to_jsonb(ord), 'proof', to_jsonb(prf), 'tins', tins,
    'seq', (select jsonb_agg(nums[array_position(inks, s.x)] order by s.o) from unnest(seq) with ordinality s (x, o)),
    'word', word, 'tiles', to_jsonb(tiles), 'hide', to_jsonb(hide), 'manual', to_jsonb(manual), 'ledger', ledger)
    || jsonb_build_object('ans', jsonb_build_array(array_to_string(plate, ''), a1, memo,
      (select string_agg(x::text, '' order by x) from unnest(wrong) x), array_to_string(seq, ''), reverse(word),
      slipno::text, null, stores[1]::text, array_to_string(stamps, '')));
end $$;
revoke all on function public.escape_make() from public, anon, authenticated;

-- An array's pieces as one member sees them: piece i is the member's whose
-- number is (i mod n); the others are null. A member who gave up or has
-- not been heard from (away) has theirs shown to everyone.
create or replace function public.escape_deal(a jsonb, n int, me int, away int[]) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(case when ((o - 1) % n)::int = me or ((o - 1) % n)::int = any (away) then e else 'null'::jsonb end order by o), '[]'::jsonb)
  from jsonb_array_elements(a) with ordinality t (e, o);
$$;
revoke all on function public.escape_deal(jsonb, int, int, int[]) from public, anon, authenticated;

-- What each puzzle needs done first (bits).
create or replace function public.escape_need(k int) returns int
language sql immutable set search_path = public as $$
  select (array[0, 1, 2, 4, 4, 4, 4, 56, 64, 384])[k + 1];
$$;
revoke all on function public.escape_need(int) from public, anon, authenticated;

-- My pieces of the clues of every puzzle the team has reached.
create or replace function public.escape_clue(r public.escape_runs, p_me int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  away int[];
  v_ms int;
  n int := greatest(1, r.n);
  p jsonb := r.puz;
  d int := r.done;
  st jsonb := '{}'::jsonb;
  o jsonb;
begin
  if r.status <> 'playing' or p is null then return null; end if;
  select away_ms into v_ms from public.escape_settings where id = 1;
  select coalesce(array_agg(m.idx::int), '{}') into away from public.escape_members m
    where m.run_id = r.id and (m.quit or m.seen_at < now() - make_interval(secs => v_ms / 1000.0));
  o := jsonb_build_object('plate', public.escape_deal(p -> 'plate', n, p_me, away));
  if d & 1 > 0 then
    o := o || jsonb_build_object('pages', jsonb_build_object('n', p -> 'pagesN', 'rows', public.escape_deal(p -> 'rows', n, p_me, away)));
    st := st || jsonb_build_object('in', p -> 'stamps' -> 0);
  end if;
  if d & 2 > 0 then
    o := o || jsonb_build_object('memo', p -> 'memo');
    st := st || jsonb_build_object('set', p -> 'stamps' -> 1);
  end if;
  if d & 4 > 0 then
    o := o || jsonb_build_object(
      'order', case when p_me = 0 or 0 = any (away) then p -> 'order' end,
      'proof', case when p_me = 1 % n or (1 % n) = any (away) then p -> 'proof' end,
      'tins', public.escape_deal(p -> 'tins', n, p_me, away),
      'seq', case when p_me = n - 1 or (n - 1) = any (away) then p -> 'seq' end,
      'word', case when p_me = 0 or 0 = any (away) then p -> 'word' end,
      'tiles', p -> 'tiles',
      'found', to_jsonb(r.found),
      'slip', jsonb_build_object(
        'no', (select jsonb_agg(case when (p -> 'hide' ->> i) = any (r.found) then to_jsonb(substr(p -> 'ans' ->> 6, i + 1, 1)) else 'null'::jsonb end order by i) from generate_series(0, 2) i),
        'qty', case when (p -> 'hide' ->> 3) = any (r.found) then p -> 'order' -> 0 end,
        'size', case when (p -> 'hide' ->> 4) = any (r.found) then p -> 'order' -> 1 end));
  end if;
  if d & 8 > 0 then
    o := o || jsonb_build_object('manual', p -> 'manual');
    st := st || jsonb_build_object('proof', p -> 'stamps' -> 2);
  end if;
  if d & 64 > 0 then
    o := o || jsonb_build_object('ledger', public.escape_deal(p -> 'ledger', n, p_me, away));
  end if;
  if d & 128 > 0 then st := st || jsonb_build_object('print', p -> 'stamps' -> 3); end if;
  return o || jsonb_build_object('stamps', st);
end $$;
revoke all on function public.escape_clue(public.escape_runs, int) from public, anon, authenticated;

-- A team as its member sees it.
create or replace function public.escape_view(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  s public.escape_settings;
  c public.escape_clears;
  v_in boolean;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  select * into s from public.escape_settings where id = 1;
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing';
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', r.n, 'done', r.done, 'step', r.step, 'tries', r.tries,
    'hints', r.hints, 'hint_max', s.hints, 'hint_lv', to_jsonb(r.hint_lv),
    'ends_at', (extract(epoch from r.ends_at) * 1000)::bigint,
    'wait_ms', greatest(0, (extract(epoch from r.wait_until - now()) * 1000)::int),
    'levers', jsonb_build_array(
      r.lever_at[1] is not null and r.lever_at[1] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0),
      r.lever_at[2] is not null and r.lever_at[2] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0)),
    'clue', case when v_in then public.escape_clue(r, m.idx) else null end,
    -- (a puzzle's third hint is its answer)
    'reveal', case when v_in then (select coalesce(jsonb_object_agg(k::text, case when k = 7 then r.puz -> 'manual' else r.puz -> 'ans' -> k end), '{}'::jsonb)
                                   from generate_series(0, 9) k where r.hint_lv[k + 1] >= 3) else null end,
    'result', case when c.id is not null then jsonb_build_object('ms', c.ms, 'stars', c.stars, 'hints', c.hints, 'team', c.team, 'tries', r.tries,
      'first', not exists (select 1 from public.escape_clears o where o.user_id = uid and o.room = r.room and o.id < c.id)) else null end);
end $$;
revoke all on function public.escape_view(public.escape_runs, uuid) from public, anon, authenticated;

-- { status: 'ok', open, op, fee, mins, now, cleared, best_ms, lobbies: [{ id, leader, n }], run }
-- p_run: a team I was in (to read how it ended); null: the one I am in now.
create or replace function public.escape_state(p_room text, p_run uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.escape_settings;
  r public.escape_runs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  if p_run is not null then
    select x.* into r from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid where x.id = p_run;
  end if;
  if r.id is null then
    select x.* into r from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
      where x.status in ('lobby', 'playing') order by x.created_at desc limit 1;
  end if;
  if r.id is not null then
    update public.escape_members set seen_at = now() where run_id = r.id and user_id = uid;
  end if;
  return jsonb_build_object('status', 'ok',
    'open', s.open and (not s.ops_only or public.am_operator()),
    'op', public.am_operator(), 'fee', s.fee, 'mins', s.mins,
    'now', (extract(epoch from now()) * 1000)::bigint,
    'cleared', exists (select 1 from public.escape_clears c where c.user_id = uid and c.room = p_room),
    'best_ms', (select min(c.ms) from public.escape_clears c where c.user_id = uid and c.room = p_room),
    'lobbies', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'leader', coalesce(pn.name, '?'),
        'n', (select count(*) from public.escape_members m where m.run_id = x.id)) order by x.created_at), '[]'::jsonb)
      from public.escape_runs x left join public.player_names pn on pn.user_id = x.leader
      where x.room = p_room and x.status = 'lobby'),
    'run', case when r.id is not null then public.escape_view(r, uid) else null end);
end $$;
revoke all on function public.escape_state(text, uuid) from public, anon;
grant execute on function public.escape_state(text, uuid) to authenticated;

-- A new team at the desk. → { status: 'ok', run } or signin, closed, bad, busy (I am in a team already).
create or replace function public.escape_open(p_room text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_room is null or p_room !~ '^[a-z]{2,16}$' then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  if not public.escape_is_open() then return jsonb_build_object('status', 'closed'); end if;
  perform pg_advisory_xact_lock(hashtext('escape:' || uid::text));
  if exists (select 1 from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
             where x.status in ('lobby', 'playing')) then
    return jsonb_build_object('status', 'busy');
  end if;
  insert into public.escape_runs (room, leader) values (p_room, uid) returning id into v_id;
  insert into public.escape_members (run_id, user_id) values (v_id, uid);
  return jsonb_build_object('status', 'ok', 'run', v_id);
end $$;
revoke all on function public.escape_open(text) from public, anon;
grant execute on function public.escape_open(text) to authenticated;

-- Join a waiting team. → { status: 'ok', run } or signin, closed, gone, full, busy.
create or replace function public.escape_join(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  if not public.escape_is_open() then return jsonb_build_object('status', 'closed'); end if;
  perform pg_advisory_xact_lock(hashtext('escape:' || uid::text));
  select * into r from public.escape_runs where id = p_run for update;
  if not found or r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if exists (select 1 from public.escape_members where run_id = p_run and user_id = uid) then
    return jsonb_build_object('status', 'ok', 'run', p_run);
  end if;
  if exists (select 1 from public.escape_runs x join public.escape_members m on m.run_id = x.id and m.user_id = uid and not m.quit
             where x.status in ('lobby', 'playing')) then
    return jsonb_build_object('status', 'busy');
  end if;
  if (select count(*) from public.escape_members where run_id = p_run) >= 4 then return jsonb_build_object('status', 'full'); end if;
  insert into public.escape_members (run_id, user_id) values (p_run, uid);
  return jsonb_build_object('status', 'ok', 'run', p_run);
end $$;
revoke all on function public.escape_join(uuid) from public, anon;
grant execute on function public.escape_join(uuid) to authenticated;

-- Leave a waiting team, or give up a game. → { status: 'ok' } or signin.
create or replace function public.escape_leave(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into r from public.escape_runs where id = p_run for update;
  if not found or not exists (select 1 from public.escape_members where run_id = p_run and user_id = uid) then
    return jsonb_build_object('status', 'ok');
  end if;
  if r.status = 'lobby' then
    if r.leader = uid then
      update public.escape_runs set status = 'void', finished_at = now() where id = p_run;
    else
      delete from public.escape_members where run_id = p_run and user_id = uid;
    end if;
  elsif r.status = 'playing' then
    update public.escape_members set quit = true where run_id = p_run and user_id = uid;
    -- The last one out: the game is over.
    if not exists (select 1 from public.escape_members where run_id = p_run and not quit) then
      update public.escape_runs set status = 'fail', finished_at = now() where id = p_run;
    end if;
  end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.escape_leave(uuid) from public, anon;
grant execute on function public.escape_leave(uuid) to authenticated;

-- Take the price from my wallet for this game, once. → null when paid (or
-- paid before), else the status to answer: nosave, poor.
create or replace function public.escape_pay(uid uuid, p_op uuid, r public.escape_runs, out status text, out coins bigint, out ver bigint)
language plpgsql security definer set search_path = public as $$
declare
  w public.wallets;
  v_fee int;
begin
  select * into w from public.wallets where user_id = uid for update;
  if not found then status := 'nosave'; return; end if;
  coins := w.coins; ver := w.ver;
  if exists (select 1 from public.escape_members where run_id = r.id and user_id = uid and paid_op is not null) then return; end if;
  select fee into v_fee from public.escape_settings where id = 1;
  if w.coins < v_fee then status := 'poor'; return; end if;
  if exists (select 1 from public.coin_ledger where user_id = uid and op_id = p_op) then status := 'bad'; return; end if;
  update public.wallets set coins = w.coins - v_fee, ver = w.ver + 1, updated_at = now() where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_op, 'escape', -v_fee, -v_fee, 'ok', 'escape:' || r.room, w.coins);
  update public.escape_members set paid_op = p_op where run_id = r.id and user_id = uid;
  coins := w.coins; ver := w.ver;
end $$;
revoke all on function public.escape_pay(uuid, uuid, public.escape_runs) from public, anon, authenticated;

-- The leader starts the game and pays. → { status: 'ok', run, price, coins, ver }
-- or signin, bad, closed, gone, leader (not mine to start), poor (who: the
-- member short of the price), nosave.
create or replace function public.escape_begin(p_op uuid, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
  s public.escape_settings;
  v_poor text;
  pay record;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  select * into r from public.escape_runs where id = p_run for update;
  if not found then return jsonb_build_object('status', 'gone'); end if;
  if r.leader <> uid then return jsonb_build_object('status', 'leader'); end if;
  if r.status = 'playing' then -- (a retry)
    select * into pay from public.escape_pay(uid, p_op, r);
    return jsonb_build_object('status', 'ok', 'run', r.id, 'price', 0, 'coins', pay.coins, 'ver', pay.ver);
  end if;
  if r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if not public.escape_is_open() then return jsonb_build_object('status', 'closed'); end if;
  -- Everyone can pay, or nobody goes down.
  select coalesce(pn.name, '?') into v_poor from public.escape_members m
    left join public.wallets w on w.user_id = m.user_id left join public.player_names pn on pn.user_id = m.user_id
    where m.run_id = p_run and coalesce(w.coins, 0) < s.fee order by m.joined_at limit 1;
  if found then return jsonb_build_object('status', 'poor', 'who', v_poor); end if;
  select * into pay from public.escape_pay(uid, p_op, r);
  if pay.status is not null then return jsonb_build_object('status', pay.status); end if;
  update public.escape_members m set idx = o.i - 1, seen_at = now()
    from (select user_id, row_number() over (order by joined_at, user_id) i from public.escape_members where run_id = p_run) o
    where m.run_id = p_run and m.user_id = o.user_id;
  update public.escape_runs set status = 'playing', started_at = now(), ends_at = now() + make_interval(mins => s.mins),
    n = (select count(*) from public.escape_members where run_id = p_run), puz = public.escape_make(), done = 0, step = 0, found = '{}'
    where id = p_run;
  return jsonb_build_object('status', 'ok', 'run', p_run, 'price', s.fee, 'coins', pay.coins, 'ver', pay.ver);
end $$;
revoke all on function public.escape_begin(uuid, uuid) from public, anon;
grant execute on function public.escape_begin(uuid, uuid) to authenticated;

-- A member pays on the way down. → { status: 'ok', price, coins, ver } or
-- signin, bad, gone (not playing, or not in it), poor, nosave.
create or replace function public.escape_enter(p_op uuid, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
  m public.escape_members;
  pay record;
  v_fee int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  select * into r from public.escape_runs where id = p_run;
  select * into m from public.escape_members where run_id = p_run and user_id = uid;
  if r.id is null or m.user_id is null or r.status <> 'playing' or m.quit then return jsonb_build_object('status', 'gone'); end if;
  select fee into v_fee from public.escape_settings where id = 1;
  select * into pay from public.escape_pay(uid, p_op, r);
  if pay.status is not null then return jsonb_build_object('status', pay.status, 'coins', pay.coins, 'ver', pay.ver); end if;
  return jsonb_build_object('status', 'ok', 'price', case when m.paid_op is null then v_fee else 0 end, 'coins', pay.coins, 'ver', pay.ver);
end $$;
revoke all on function public.escape_enter(uuid, uuid) from public, anon;
grant execute on function public.escape_enter(uuid, uuid) to authenticated;

-- The team is out: a line for every member still in it who paid.
create or replace function public.escape_finish(p_run uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.escape_runs;
begin
  update public.escape_runs set status = 'clear', finished_at = now() where id = p_run returning * into r;
  insert into public.escape_clears (user_id, room, run_id, ms, hints, team, stars)
    select m.user_id, r.room, r.id, (extract(epoch from r.finished_at - r.started_at) * 1000)::int, r.hints, r.n,
      case when r.hints = 0 then 3 when r.hints <= 3 then 2 else 1 end
    from public.escape_members m where m.run_id = r.id and m.paid_op is not null and not m.quit
    on conflict (user_id, run_id) do nothing;
end $$;
revoke all on function public.escape_finish(uuid) from public, anon, authenticated;

-- My playing game, locked for a move. → the run, or null with p_status.
create or replace function public.escape_mine(p_run uuid, out r public.escape_runs, out status text)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then status := 'signin'; return; end if;
  perform public.escape_sweep();
  select * into r from public.escape_runs where id = p_run for update;
  if r.id is null or r.status <> 'playing'
     or not exists (select 1 from public.escape_members where run_id = p_run and user_id = uid and paid_op is not null and not quit) then
    status := 'gone';
  end if;
end $$;
revoke all on function public.escape_mine(uuid) from public, anon, authenticated;

-- (the first version's moves, should it have been run)
drop function if exists public.escape_try(uuid, text);
drop function if exists public.escape_hint(uuid);
drop function if exists public.escape_answer(jsonb, int);

-- Try a lock. → { status: 'ok', right, done, wait_ms } or signin, gone, bad,
-- stage (opened already, or not reached yet), wait (too soon after a wrong
-- try: wait_ms).
create or replace function public.escape_try(p_run uuid, p_k int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_wait int;
  v_need int;
begin
  if p_k is null or p_k not in (0, 1, 3, 4, 5, 6, 8, 9) then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  v_need := public.escape_need(p_k);
  if (r.done >> p_k) & 1 = 1 or r.done & v_need <> v_need then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  if r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  if p_answer is not null and length(p_answer) <= 16 and p_answer = (r.puz -> 'ans' ->> p_k) then
    update public.escape_runs set done = done | (1 << p_k), wait_until = null where id = p_run returning done into r.done;
    if p_k = 9 then perform public.escape_finish(p_run); end if;
    return jsonb_build_object('status', 'ok', 'right', true, 'done', r.done);
  end if;
  select case when (r.tries + 1) % 5 = 0 then greatest(wait_ms, 10000) else wait_ms end into v_wait from public.escape_settings where id = 1;
  update public.escape_runs set tries = tries + 1, wait_until = now() + make_interval(secs => v_wait / 1000.0) where id = p_run;
  return jsonb_build_object('status', 'ok', 'right', false, 'done', r.done, 'wait_ms', v_wait);
end $$;
revoke all on function public.escape_try(uuid, int, text) from public, anon;
grant execute on function public.escape_try(uuid, int, text) to authenticated;

-- Look into a thing in the room. → { status: 'ok', key, piece, found, done }
-- or signin, gone. key: the workshop key was behind it (puzzle 2); piece: a
-- piece of the torn order was in it (found: how many of the six now).
-- Looking in the wrong place costs nothing: that is what the room is for.
create or replace function public.escape_search(p_run uuid, p_prop text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_key boolean := false;
  v_piece boolean := false;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if p_prop is null or length(p_prop) > 24 then return jsonb_build_object('status', 'ok', 'key', false, 'piece', false, 'done', r.done); end if;
  if r.done & 6 = 2 and p_prop = (r.puz ->> 'memo') then
    v_key := true;
    r.done := r.done | 4;
  elsif r.done & 4 > 0 and not p_prop = any (r.found) and (r.puz -> 'hide') ? p_prop then
    v_piece := true;
    r.found := r.found || p_prop;
  end if;
  if v_key or v_piece then update public.escape_runs set done = r.done, found = r.found where id = p_run; end if;
  return jsonb_build_object('status', 'ok', 'key', v_key, 'piece', v_piece, 'found', coalesce(array_length(r.found, 1), 0), 'done', r.done);
end $$;
revoke all on function public.escape_search(uuid, text) from public, anon;
grant execute on function public.escape_search(uuid, text) to authenticated;

-- A step of running the press (power, paper, forme). → { status: 'ok',
-- right, step } or signin, gone, stage (not ready: the toolbox, the inks
-- and the type come first; or printed already). A step out of the manual's
-- order stops the press: back to the first.
create or replace function public.escape_step(p_run uuid, p_what text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.done & 56 <> 56 or r.done & 128 > 0 then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  if r.step >= 3 then return jsonb_build_object('status', 'ok', 'right', true, 'step', 3); end if;
  if p_what is not null and p_what = (r.puz -> 'manual' ->> r.step) then
    update public.escape_runs set step = step + 1 where id = p_run;
    return jsonb_build_object('status', 'ok', 'right', true, 'step', r.step + 1);
  end if;
  update public.escape_runs set step = 0 where id = p_run;
  return jsonb_build_object('status', 'ok', 'right', false, 'step', 0);
end $$;
revoke all on function public.escape_step(uuid, text) from public, anon;
grant execute on function public.escape_step(uuid, text) to authenticated;

-- Pull a lever (0 or 1). → { status: 'ok', open, done } or signin, gone,
-- stage (the press is not ready), bad. The press runs when both were pulled
-- inside the time, by two people when two or more are still playing.
create or replace function public.escape_lever(p_run uuid, p_i int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g record;
  r public.escape_runs;
  s public.escape_settings;
  v_here int;
  v_ms int;
  v_open boolean;
begin
  if p_i is null or p_i not in (0, 1) then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.step < 3 or r.done & 128 > 0 then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  select * into s from public.escape_settings where id = 1;
  r.lever_at[p_i + 1] := now();
  r.lever_by[p_i + 1] := uid;
  select count(*) into v_here from public.escape_members m
    where m.run_id = p_run and not m.quit and m.paid_op is not null and m.seen_at > now() - make_interval(secs => s.away_ms / 1000.0);
  v_ms := case when v_here >= 2 then s.lever_ms else s.solo_lever_ms end;
  v_open := r.lever_at[1] is not null and r.lever_at[2] is not null
    and abs(extract(epoch from r.lever_at[1] - r.lever_at[2])) * 1000 <= v_ms
    and (v_here < 2 or r.lever_by[1] <> r.lever_by[2]);
  if v_open then r.done := r.done | 128; end if;
  update public.escape_runs set lever_at = r.lever_at, lever_by = r.lever_by, done = r.done where id = p_run;
  return jsonb_build_object('status', 'ok', 'open', v_open, 'done', r.done, 'ms', v_ms, 'two', v_here >= 2);
end $$;
revoke all on function public.escape_lever(uuid, int) from public, anon;
grant execute on function public.escape_lever(uuid, int) to authenticated;

-- The next hint of a puzzle the team is on. → { status: 'ok', k, level,
-- hints } or signin, gone, bad, stage (done, or not reached), none (no
-- hints left). Level 3 is the answer (escape_state's reveal). A level
-- taken is free to read again.
create or replace function public.escape_hint(p_run uuid, p_k int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_max int;
  v_need int;
  v_lv int;
begin
  if p_k is null or p_k not between 0 and 9 then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  v_need := public.escape_need(p_k);
  if (r.done >> p_k) & 1 = 1 or r.done & v_need <> v_need then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  v_lv := r.hint_lv[p_k + 1];
  if v_lv >= 3 then return jsonb_build_object('status', 'ok', 'k', p_k, 'level', 3, 'hints', r.hints); end if;
  select hints into v_max from public.escape_settings where id = 1;
  if r.hints >= v_max then return jsonb_build_object('status', 'none', 'hints', r.hints, 'level', v_lv); end if;
  r.hint_lv[p_k + 1] := v_lv + 1;
  update public.escape_runs set hints = hints + 1, hint_lv = r.hint_lv where id = p_run;
  return jsonb_build_object('status', 'ok', 'k', p_k, 'level', v_lv + 1, 'hints', r.hints + 1);
end $$;
revoke all on function public.escape_hint(uuid, int) from public, anon;
grant execute on function public.escape_hint(uuid, int) to authenticated;

notify pgrst, 'reload schema';
