-- 116: escape rooms (방탈출, Yozi 2026-12-10). The first room: the Euljiro
-- basement, a closed print shop (을지로 지하실). One to four players walk in
-- as a team and have 20 minutes for three rooms.
-- Run once: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 003_names.sql, 009_admin.sql, 015_wallet.sql and 018_won.sql.
-- Before this is run the game's front desk says the room is being set up.
--
-- The server makes every team its own answers, keeps them, and judges every
-- try; the browser only ever gets the pieces of the clues that this player
-- may see (a team's clues are dealt out between its members, so they have
-- to talk). The clock is the server's. src/core/escape-rules.js has the
-- same rules for a game with no server (alone, nothing kept).
--
--   escape_state(room, run)  everything the game shows: the price, my best
--                            time, the teams waiting at the desk, my team,
--                            and in a game the stage, the clock and my
--                            pieces of this stage's clue
--   escape_open(room)        a new team waiting at the desk (I lead it)
--   escape_join(run)         join a waiting team (4 at most)
--   escape_leave(run)        leave: a waiting team (the leader leaving ends
--                            it), or give up a game (the others play on)
--   escape_begin(op, run)    the leader starts: the answers are made, the
--                            clock runs, the leader pays the price
--   escape_enter(op, run)    every other member pays their own price as
--                            they go down the stairs; no clue before that
--   escape_try(run, answer)  a lock: the type case's 4 digits, the plates'
--                            cells, the safe's 5 arrows
--   escape_lever(run, i)     one of the two levers: both inside lever_ms,
--                            by two people (alone: one after the other
--                            inside solo_lever_ms)
--   escape_hint(run)         a hint for this stage (3 a game; each one
--                            takes a star off)
--
-- Stages: 0 the type case's code, 1 the colour plates, 2 the two levers,
-- 3 the safe's arrows, 4 out. Getting out writes one line for each member
-- in escape_clears: the receipt of the keepsake (the game gives the proof
-- sheet to whoever has a line here, once), the time and the stars. It
-- cannot be bought: the only way to a line is a team that got out.
-- Money: the price leaves the wallet with a coin_ledger line (kind
-- 'escape', note 'escape:<room>'); the same op sent twice pays once.
--
-- What the server cannot check: where a player stands (the levers, the
-- locks). Someone who edits the game could press a lock from the stairs,
-- but cannot know an answer: a wrong try costs wait_ms (and every fifth 10
-- seconds), so guessing the 4 digits takes far longer than the 20 minutes.
--
-- Operator:
--   Open to everyone (it starts operators-only):
--     update public.escape_settings set ops_only = false;
--   Close it, the price, the minutes, the hints:
--     update public.escape_settings set open = false;
--     update public.escape_settings set fee = 5000, mins = 20, hints = 3;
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
  mins int not null default 20 check (mins between 1 and 120),
  hints int not null default 3 check (hints between 0 and 10),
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
  stage smallint not null default 0,
  puz jsonb,                              -- the answers: never sent whole
  hints smallint not null default 0,
  hinted smallint[] not null default '{}', -- stages a hint was taken for
  tries int not null default 0,
  wait_until timestamptz,
  lever_at timestamptz[] not null default array[null, null]::timestamptz[],
  lever_by uuid[] not null default array[null, null]::uuid[]
);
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
--   types:  the type case, 4 pieces of type left to right, each a digit
--           with a dot of ink; order: the inks in the order to read them
--   plates: 3 colour plates over a 3 × 3 grid (bit i: cell i); the answer
--           is the cells all three cover
--   sheets: 5 proof sheets on the drying line, each an arrow (0 up, 1
--           right, 2 down, 3 left) and a page number; the answer is the
--           arrows in page order
create or replace function public.escape_make() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  inks text[];
  v_order text[];
  types jsonb := '[]'::jsonb;
  pl int[] := array[0, 0, 0];
  keep int[];
  r int;
  pages int[];
  sheets jsonb := '[]'::jsonb;
begin
  select array_agg(x order by random()) into inks from unnest(array['red', 'blue', 'yellow', 'green']) x;
  select array_agg(x order by random()) into v_order from unnest(inks) x;
  for i in 1..4 loop
    types := types || jsonb_build_object('ink', inks[i], 'digit', floor(random() * 10)::int);
  end loop;
  -- Three cells under all three plates; each other cell under none, one or two.
  select array_agg(x) into keep from (select x from generate_series(0, 8) x order by random() limit 3) s;
  for i in 0..8 loop
    if i = any (keep) then
      r := 7;
    else
      r := (array[0, 1, 2, 4, 3, 5, 6])[1 + floor(random() * 7)::int];
    end if;
    for j in 1..3 loop
      if (r >> (j - 1)) & 1 = 1 then pl[j] := pl[j] | (1 << i); end if;
    end loop;
  end loop;
  select array_agg(x order by random()) into pages from generate_series(1, 5) x;
  for i in 1..5 loop
    sheets := sheets || jsonb_build_object('page', pages[i], 'dir', floor(random() * 4)::int);
  end loop;
  return jsonb_build_object('types', types, 'order', to_jsonb(v_order), 'plates', to_jsonb(pl), 'sheets', sheets);
end $$;
revoke all on function public.escape_make() from public, anon, authenticated;

-- The right answer of a stage (0, 1 or 3), as the game sends it.
create or replace function public.escape_answer(p jsonb, p_stage int) returns text
language sql immutable set search_path = public as $$
  select case p_stage
    when 0 then (select string_agg((select t ->> 'digit' from jsonb_array_elements(p -> 'types') t where t ->> 'ink' = o.ink), '' order by o.ord)
                 from jsonb_array_elements_text(p -> 'order') with ordinality o (ink, ord))
    when 1 then (((p -> 'plates' ->> 0)::int & (p -> 'plates' ->> 1)::int & (p -> 'plates' ->> 2)::int))::text
    when 3 then (select string_agg(s ->> 'dir', '' order by (s ->> 'page')::int) from jsonb_array_elements(p -> 'sheets') s)
  end;
$$;
revoke all on function public.escape_answer(jsonb, int) from public, anon, authenticated;

-- My pieces of this stage's clue. A piece is the member's whose number is
-- (its place mod n) (the order card: the last member's); a member who gave
-- up or has not been heard from for away_ms has theirs shown to everyone.
create or replace function public.escape_clue(r public.escape_runs, p_me int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  away int[];
  v_ms int;
  n int := greatest(1, r.n);
  out jsonb := '[]'::jsonb;
  el jsonb;
  i int := 0;
  mine boolean;
begin
  if r.status <> 'playing' or r.puz is null then return null; end if;
  select away_ms into v_ms from public.escape_settings where id = 1;
  select coalesce(array_agg(m.idx::int), '{}') into away from public.escape_members m
    where m.run_id = r.id and (m.quit or m.seen_at < now() - make_interval(secs => v_ms / 1000.0));
  if r.stage = 0 then
    for el in select * from jsonb_array_elements(r.puz -> 'types') loop
      mine := (i % n) = p_me or (i % n) = any (away);
      out := out || case when mine then jsonb_build_array(el) else '[null]'::jsonb end;
      i := i + 1;
    end loop;
    return jsonb_build_object('types', out,
      'order', case when (n - 1) = p_me or (n - 1) = any (away) then r.puz -> 'order' else null end);
  elsif r.stage = 1 then
    for el in select * from jsonb_array_elements(r.puz -> 'plates') loop
      mine := (i % n) = p_me or (i % n) = any (away);
      out := out || case when mine then jsonb_build_array(el) else '[null]'::jsonb end;
      i := i + 1;
    end loop;
    return jsonb_build_object('plates', out);
  elsif r.stage = 3 then
    for el in select * from jsonb_array_elements(r.puz -> 'sheets') loop
      mine := (i % n) = p_me or (i % n) = any (away);
      out := out || case when mine then jsonb_build_array(el) else '[null]'::jsonb end;
      i := i + 1;
    end loop;
    return jsonb_build_object('sheets', out);
  end if;
  return '{}'::jsonb;
end $$;
revoke all on function public.escape_clue(public.escape_runs, int) from public, anon, authenticated;

-- A team as its member sees it.
create or replace function public.escape_view(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  s public.escape_settings;
  c public.escape_clears;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  select * into s from public.escape_settings where id = 1;
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', r.n, 'stage', r.stage, 'hints', r.hints, 'hint_max', s.hints, 'hinted', to_jsonb(r.hinted),
    'ends_at', (extract(epoch from r.ends_at) * 1000)::bigint,
    'wait_ms', greatest(0, (extract(epoch from r.wait_until - now()) * 1000)::int),
    'levers', jsonb_build_array(
      r.lever_at[1] is not null and r.lever_at[1] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0),
      r.lever_at[2] is not null and r.lever_at[2] > now() - make_interval(secs => greatest(s.lever_ms, s.solo_lever_ms) / 1000.0)),
    'clue', case when m.paid_op is not null and not m.quit then public.escape_clue(r, m.idx) else null end,
    'result', case when c.id is not null then jsonb_build_object('ms', c.ms, 'stars', c.stars, 'hints', c.hints, 'team', c.team,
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
    n = (select count(*) from public.escape_members where run_id = p_run), puz = public.escape_make(), stage = 0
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
  update public.escape_runs set status = 'clear', stage = 4, finished_at = now() where id = p_run returning * into r;
  insert into public.escape_clears (user_id, room, run_id, ms, hints, team, stars)
    select m.user_id, r.room, r.id, (extract(epoch from r.finished_at - r.started_at) * 1000)::int, r.hints, r.n, greatest(1, 3 - r.hints)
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

-- Try a lock. → { status: 'ok', right, stage, wait_ms } or signin, gone,
-- stage (nothing to open now), wait (too soon after a wrong try: wait_ms).
create or replace function public.escape_try(p_run uuid, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_wait int;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.stage not in (0, 1, 3) then return jsonb_build_object('status', 'stage', 'stage', r.stage); end if;
  if r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  if p_answer is not null and length(p_answer) <= 16 and p_answer = public.escape_answer(r.puz, r.stage) then
    if r.stage = 3 then
      perform public.escape_finish(p_run);
      return jsonb_build_object('status', 'ok', 'right', true, 'stage', 4);
    end if;
    update public.escape_runs set stage = stage + 1, wait_until = null where id = p_run;
    return jsonb_build_object('status', 'ok', 'right', true, 'stage', r.stage + 1);
  end if;
  select case when (r.tries + 1) % 5 = 0 then greatest(wait_ms, 10000) else wait_ms end into v_wait from public.escape_settings where id = 1;
  update public.escape_runs set tries = tries + 1, wait_until = now() + make_interval(secs => v_wait / 1000.0) where id = p_run;
  return jsonb_build_object('status', 'ok', 'right', false, 'stage', r.stage, 'wait_ms', v_wait);
end $$;
revoke all on function public.escape_try(uuid, text) from public, anon;
grant execute on function public.escape_try(uuid, text) to authenticated;

-- Pull a lever (0 or 1). → { status: 'ok', open, stage } or signin, gone, stage, bad.
-- Open when both were pulled inside the time, by two people when two or
-- more are still playing.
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
  if r.stage <> 2 then return jsonb_build_object('status', 'stage', 'stage', r.stage); end if;
  select * into s from public.escape_settings where id = 1;
  r.lever_at[p_i + 1] := now();
  r.lever_by[p_i + 1] := uid;
  select count(*) into v_here from public.escape_members m
    where m.run_id = p_run and not m.quit and m.paid_op is not null and m.seen_at > now() - make_interval(secs => s.away_ms / 1000.0);
  v_ms := case when v_here >= 2 then s.lever_ms else s.solo_lever_ms end;
  v_open := r.lever_at[1] is not null and r.lever_at[2] is not null
    and abs(extract(epoch from r.lever_at[1] - r.lever_at[2])) * 1000 <= v_ms
    and (v_here < 2 or r.lever_by[1] <> r.lever_by[2]);
  update public.escape_runs set lever_at = r.lever_at, lever_by = r.lever_by, stage = case when v_open then 3 else 2 end where id = p_run;
  return jsonb_build_object('status', 'ok', 'open', v_open, 'stage', case when v_open then 3 else 2 end, 'ms', v_ms, 'two', v_here >= 2);
end $$;
revoke all on function public.escape_lever(uuid, int) from public, anon;
grant execute on function public.escape_lever(uuid, int) to authenticated;

-- A hint for this stage. → { status: 'ok', stage, hints } or signin, gone,
-- none (no hints left). A stage's hint, once taken, is free to read again.
create or replace function public.escape_hint(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_max int;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  if r.stage = any (r.hinted) then return jsonb_build_object('status', 'ok', 'stage', r.stage, 'hints', r.hints); end if;
  select hints into v_max from public.escape_settings where id = 1;
  if r.hints >= v_max then return jsonb_build_object('status', 'none', 'hints', r.hints); end if;
  update public.escape_runs set hints = hints + 1, hinted = hinted || r.stage where id = p_run;
  return jsonb_build_object('status', 'ok', 'stage', r.stage, 'hints', r.hints + 1);
end $$;
revoke all on function public.escape_hint(uuid) from public, anon;
grant execute on function public.escape_hint(uuid) to authenticated;

notify pgrst, 'reload schema';
