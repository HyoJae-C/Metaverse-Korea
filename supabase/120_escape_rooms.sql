-- 120: escape rooms, more than one (Yozi 2026-12-11: Hongdae, Gangnam,
-- Seongsu and the shaman's house are being designed).
-- The first room (press, the Euljiro basement) plays exactly as before: its
-- own functions are untouched or only told which room they are asked about.
-- A new room adds, in its own file:
--   a line in escape_room_defs (how many puzzles, what each needs, which are
--     answered with escape_try, minutes, hints, price; operators only at first)
--   escape_make_<room>()                          → jsonb: a team's answers ({ ans: [...] , ... })
--   escape_clue_<room>(run, me int, away int[])   → jsonb: what member `me` may see now
--   escape_check_<room>(run, k int, answer text)  → jsonb { right, penalty_ms?, lock_ms?, extra? }  (optional: without it puz.ans[k] is compared)
--   escape_act_<room>(run, me int, what text, arg jsonb) → jsonb { status, set_done?, extra?, wrong?, penalty_ms?, lock_ms?, ... }  (optional: any move that is not a lock)
-- Those functions write nothing themselves: they answer, and the functions
-- here keep the game's row (done, extra, the clock, the tries) and end the
-- game when every puzzle is done. extra is the room's own state (things
-- found, who holds what, when a button was pressed); it never leaves the
-- server unless the room's clue function shows part of it.
-- Run once, after 116 to 119: Supabase → SQL Editor → paste → Run. Safe to
-- run again. (Running 116 or 117 again puts their old functions back: run
-- this file after them again.)

create table if not exists public.escape_room_defs (
  room text primary key check (room ~ '^[a-z]{2,16}$'),
  puzzles int not null check (puzzles between 1 and 16),
  need int[] not null,                      -- bits each puzzle needs done first
  locks int[] not null default '{}',        -- the puzzles answered with escape_try
  mins int not null default 25 check (mins between 1 and 120),
  mins_solo int check (mins_solo between 1 and 120),   -- alone, if different
  hints int not null default 6 check (hints between 0 and 10),
  fee int not null default 5000 check (fee between 0 and 10000000),
  open boolean not null default true,
  ops_only boolean not null default true,   -- operators only until it has been played through
  check (array_length(need, 1) = puzzles)
);
alter table public.escape_room_defs enable row level security;
revoke all on public.escape_room_defs from anon, authenticated;
alter table public.escape_runs add column if not exists extra jsonb not null default '{}'::jsonb;

-- A room's numbers. The first room's are where they always were.
create or replace function public.escape_def(p_room text) returns public.escape_room_defs
language plpgsql stable security definer set search_path = public as $$
declare
  d public.escape_room_defs;
  s public.escape_settings;
begin
  if p_room = 'press' then
    select * into s from public.escape_settings where id = 1;
    d.room := 'press'; d.puzzles := 10; d.need := array[0, 1, 2, 4, 4, 4, 4, 56, 64, 384]; d.locks := array[0, 1, 3, 4, 5, 6, 8, 9];
    d.mins := s.mins; d.hints := s.hints; d.fee := s.fee; d.open := s.open; d.ops_only := s.ops_only;
    return d;
  end if;
  select * into d from public.escape_room_defs where room = p_room;
  return d;
end $$;
revoke all on function public.escape_def(text) from public, anon, authenticated;

create or replace function public.escape_is_open(p_room text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(d.room is not null and d.open and (not d.ops_only or public.am_operator()), false) from public.escape_def(p_room) d;
$$;
revoke all on function public.escape_is_open(text) from public, anon, authenticated;

create or replace function public.escape_make_room(p_room text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  j jsonb;
begin
  if p_room = 'press' then return public.escape_make(); end if;
  execute format('select public.%I()', 'escape_make_' || p_room) into j;
  return j;
end $$;
revoke all on function public.escape_make_room(text) from public, anon, authenticated;

-- The members whose clues everyone sees: gave up, or not heard from.
create or replace function public.escape_away(r public.escape_runs) returns int[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(m.idx::int), '{}') from public.escape_members m, public.escape_settings s
    where s.id = 1 and m.run_id = r.id and m.idx is not null and (m.quit or m.seen_at < now() - make_interval(secs => s.away_ms / 1000.0));
$$;
revoke all on function public.escape_away(public.escape_runs) from public, anon, authenticated;

create or replace function public.escape_state(p_room text, p_run uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.escape_settings;
  r public.escape_runs;
  d public.escape_room_defs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  d := public.escape_def(p_room);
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
    'open', public.escape_is_open(p_room),
    'op', public.am_operator(), 'fee', d.fee, 'mins', d.mins, 'mins_solo', d.mins_solo,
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

create or replace function public.escape_open(p_room text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_room is null or p_room !~ '^[a-z]{2,16}$' then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  if not public.escape_is_open(p_room) then return jsonb_build_object('status', 'closed'); end if;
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

create or replace function public.escape_join(p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.escape_sweep();
  perform pg_advisory_xact_lock(hashtext('escape:' || uid::text));
  select * into r from public.escape_runs where id = p_run for update;
  if not found or r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if not public.escape_is_open(r.room) then return jsonb_build_object('status', 'closed'); end if;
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
  v_fee := (public.escape_def(r.room)).fee;
  if w.coins < v_fee then status := 'poor'; return; end if;
  if exists (select 1 from public.coin_ledger where user_id = uid and op_id = p_op) then status := 'bad'; return; end if;
  update public.wallets set coins = w.coins - v_fee, ver = w.ver + 1, updated_at = now() where user_id = uid returning * into w;
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal)
    values (uid, p_op, 'escape', -v_fee, -v_fee, 'ok', 'escape:' || r.room, w.coins);
  update public.escape_members set paid_op = p_op where run_id = r.id and user_id = uid;
  coins := w.coins; ver := w.ver;
end $$;
revoke all on function public.escape_pay(uuid, uuid, public.escape_runs) from public, anon, authenticated;

create or replace function public.escape_begin(p_op uuid, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.escape_runs;
  s public.escape_settings;
  v_poor text;
  pay record;
  d public.escape_room_defs;
  v_n int;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  perform public.escape_sweep();
  select * into s from public.escape_settings where id = 1;
  select * into r from public.escape_runs where id = p_run for update;
  if not found then return jsonb_build_object('status', 'gone'); end if;
  d := public.escape_def(r.room);
  if d.room is null then return jsonb_build_object('status', 'closed'); end if;
  if r.leader <> uid then return jsonb_build_object('status', 'leader'); end if;
  if r.status = 'playing' then -- (a retry)
    select * into pay from public.escape_pay(uid, p_op, r);
    return jsonb_build_object('status', 'ok', 'run', r.id, 'price', 0, 'coins', pay.coins, 'ver', pay.ver);
  end if;
  if r.status <> 'lobby' then return jsonb_build_object('status', 'gone'); end if;
  if not public.escape_is_open(r.room) then return jsonb_build_object('status', 'closed'); end if;
  -- Everyone can pay, or nobody goes down.
  select coalesce(pn.name, '?') into v_poor from public.escape_members m
    left join public.wallets w on w.user_id = m.user_id left join public.player_names pn on pn.user_id = m.user_id
    where m.run_id = p_run and coalesce(w.coins, 0) < d.fee order by m.joined_at limit 1;
  if found then return jsonb_build_object('status', 'poor', 'who', v_poor); end if;
  select * into pay from public.escape_pay(uid, p_op, r);
  if pay.status is not null then return jsonb_build_object('status', pay.status); end if;
  update public.escape_members m set idx = o.i - 1, seen_at = now()
    from (select user_id, row_number() over (order by joined_at, user_id) i from public.escape_members where run_id = p_run) o
    where m.run_id = p_run and m.user_id = o.user_id;
  v_n := (select count(*) from public.escape_members where run_id = p_run);
  update public.escape_runs set status = 'playing', started_at = now(),
    ends_at = now() + make_interval(mins => case when v_n = 1 then coalesce(d.mins_solo, d.mins) else d.mins end),
    n = v_n, puz = public.escape_make_room(r.room), done = 0, step = 0, found = '{}', extra = '{}'::jsonb,
    hint_lv = array_fill(0::smallint, array[greatest(10, d.puzzles)])
    where id = p_run;
  return jsonb_build_object('status', 'ok', 'run', p_run, 'price', d.fee, 'coins', pay.coins, 'ver', pay.ver);
end $$;
revoke all on function public.escape_begin(uuid, uuid) from public, anon;
grant execute on function public.escape_begin(uuid, uuid) to authenticated;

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
  v_fee := (public.escape_def(r.room)).fee;
  select * into pay from public.escape_pay(uid, p_op, r);
  if pay.status is not null then return jsonb_build_object('status', pay.status, 'coins', pay.coins, 'ver', pay.ver); end if;
  return jsonb_build_object('status', 'ok', 'price', case when m.paid_op is null then v_fee else 0 end, 'coins', pay.coins, 'ver', pay.ver);
end $$;
revoke all on function public.escape_enter(uuid, uuid) from public, anon;
grant execute on function public.escape_enter(uuid, uuid) to authenticated;

-- A lock of any room but the first. As escape_try; a wrong answer may also
-- take time off the clock (penalty_ms) or lock the tries longer (lock_ms),
-- if the room's check says so.
create or replace function public.escape_try_room(p_run uuid, p_k int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  j jsonb;
  v_right boolean;
  v_wait int;
  v_pen int := 0;
  v_need int;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  d := public.escape_def(r.room);
  if d.room is null or p_k is null or not (p_k = any (d.locks)) or p_answer is null or length(p_answer) > 64 then return jsonb_build_object('status', 'bad'); end if;
  v_need := d.need[p_k + 1];
  if (r.done >> p_k) & 1 = 1 or r.done & v_need <> v_need then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  if r.wait_until is not null and r.wait_until > now() then
    return jsonb_build_object('status', 'wait', 'wait_ms', (extract(epoch from r.wait_until - now()) * 1000)::int);
  end if;
  if to_regprocedure('public.escape_check_' || r.room || '(public.escape_runs,integer,text)') is not null then
    execute format('select public.%I($1, $2, $3)', 'escape_check_' || r.room) into j using r, p_k, p_answer;
    v_right := coalesce((j ->> 'right')::boolean, false);
  else
    v_right := p_answer = (r.puz -> 'ans' ->> p_k);
  end if;
  if v_right then
    update public.escape_runs set done = done | (1 << p_k), wait_until = null, extra = coalesce(j -> 'extra', extra) where id = p_run returning done into r.done;
    if r.done = (1 << d.puzzles) - 1 then perform public.escape_finish(p_run); end if;
    return jsonb_build_object('status', 'ok', 'right', true, 'done', r.done);
  end if;
  select case when (r.tries + 1) % 5 = 0 then greatest(wait_ms, 10000) else wait_ms end into v_wait from public.escape_settings where id = 1;
  v_wait := greatest(v_wait, least(coalesce((j ->> 'lock_ms')::int, 0), 600000));
  v_pen := greatest(0, least(coalesce((j ->> 'penalty_ms')::int, 0), 600000));
  update public.escape_runs set tries = tries + 1, wait_until = now() + make_interval(secs => v_wait / 1000.0),
    ends_at = ends_at - make_interval(secs => v_pen / 1000.0), extra = coalesce(j -> 'extra', extra) where id = p_run;
  return jsonb_build_object('status', 'ok', 'right', false, 'done', r.done, 'wait_ms', v_wait, 'penalty_ms', v_pen);
end $$;
revoke all on function public.escape_try_room(uuid, int, text) from public, anon, authenticated;

create or replace function public.escape_try(p_run uuid, p_k int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_wait int;
  v_need int;
begin
  if (select room from public.escape_runs where id = p_run) is distinct from 'press' then return public.escape_try_room(p_run, p_k, p_answer); end if;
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

-- A hint of any room but the first. As escape_hint.
create or replace function public.escape_hint_room(p_run uuid, p_k int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  v_need int;
  v_lv int;
begin
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  d := public.escape_def(r.room);
  if d.room is null or p_k is null or p_k < 0 or p_k >= d.puzzles then return jsonb_build_object('status', 'bad'); end if;
  v_need := d.need[p_k + 1];
  if (r.done >> p_k) & 1 = 1 or r.done & v_need <> v_need then return jsonb_build_object('status', 'stage', 'done', r.done); end if;
  v_lv := coalesce(r.hint_lv[p_k + 1], 0);
  if v_lv >= 3 then return jsonb_build_object('status', 'ok', 'k', p_k, 'level', 3, 'hints', r.hints); end if;
  if r.hints >= d.hints then return jsonb_build_object('status', 'none', 'hints', r.hints, 'level', v_lv); end if;
  r.hint_lv[p_k + 1] := v_lv + 1;
  update public.escape_runs set hints = hints + 1, hint_lv = r.hint_lv where id = p_run;
  return jsonb_build_object('status', 'ok', 'k', p_k, 'level', v_lv + 1, 'hints', r.hints + 1);
end $$;
revoke all on function public.escape_hint_room(uuid, int) from public, anon, authenticated;

create or replace function public.escape_hint(p_run uuid, p_k int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  v_max int;
  v_need int;
  v_lv int;
begin
  if (select room from public.escape_runs where id = p_run) is distinct from 'press' then return public.escape_hint_room(p_run, p_k); end if;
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

-- Any other move of a room but the first (look into a thing, use a thing,
-- press a button with someone, pick a thing up...). → what the room's own
-- function answers, with status 'ok' and done; or signin, gone, bad, and
-- whatever status the room gives (stage, wait...).
create or replace function public.escape_act(p_run uuid, p_what text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g record;
  r public.escape_runs;
  d public.escape_room_defs;
  j jsonb;
  v_me int;
  v_set int;
  v_pen int;
  v_lock int;
begin
  if p_what is null or length(p_what) > 32 or pg_column_size(coalesce(p_arg, '{}'::jsonb)) > 2000 then return jsonb_build_object('status', 'bad'); end if;
  select * into g from public.escape_mine(p_run);
  if g.status is not null then return jsonb_build_object('status', g.status); end if;
  r := g.r;
  d := public.escape_def(r.room);
  if d.room is null or r.room = 'press'
     or to_regprocedure('public.escape_act_' || r.room || '(public.escape_runs,integer,text,jsonb)') is null then
    return jsonb_build_object('status', 'bad');
  end if;
  select idx into v_me from public.escape_members where run_id = p_run and user_id = auth.uid();
  execute format('select public.%I($1, $2, $3, $4)', 'escape_act_' || r.room) into j using r, v_me, p_what, coalesce(p_arg, '{}'::jsonb);
  if j is null then return jsonb_build_object('status', 'bad'); end if;
  if coalesce(j ->> 'status', 'ok') <> 'ok' then return (j - 'extra' - 'set_done') || jsonb_build_object('done', r.done); end if;
  v_set := coalesce((j ->> 'set_done')::int, 0) & ((1 << d.puzzles) - 1);
  v_pen := greatest(0, least(coalesce((j ->> 'penalty_ms')::int, 0), 600000));
  v_lock := greatest(0, least(coalesce((j ->> 'lock_ms')::int, 0), 600000));
  update public.escape_runs set done = done | v_set, extra = coalesce(j -> 'extra', extra),
    tries = tries + case when coalesce((j ->> 'wrong')::boolean, false) then 1 else 0 end,
    ends_at = ends_at - make_interval(secs => v_pen / 1000.0),
    wait_until = case when v_lock > 0 then now() + make_interval(secs => v_lock / 1000.0) else wait_until end
    where id = p_run returning done into r.done;
  if r.done = (1 << d.puzzles) - 1 then perform public.escape_finish(p_run); end if;
  return (j - 'extra' - 'set_done') || jsonb_build_object('status', 'ok', 'done', r.done);
end $$;
revoke all on function public.escape_act(uuid, text, jsonb) from public, anon;
grant execute on function public.escape_act(uuid, text, jsonb) to authenticated;

-- A team of any room but the first, as its member sees it.
create or replace function public.escape_view_room(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  d public.escape_room_defs;
  c public.escape_clears;
  v_in boolean;
  v_clue jsonb;
begin
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  d := public.escape_def(r.room);
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing' and d.room is not null;
  if v_in then
    execute format('select public.%I($1, $2, $3)', 'escape_clue_' || r.room) into v_clue using r, m.idx::int, public.escape_away(r);
  end if;
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', r.n, 'done', r.done, 'tries', r.tries,
    'lens', case when v_in then (select jsonb_agg(case when k = any (d.locks) and jsonb_typeof(r.puz -> 'ans' -> k) = 'string' then length(r.puz -> 'ans' ->> k) else null end order by k)
                                 from generate_series(0, d.puzzles - 1) k) else null end,
    'hints', r.hints, 'hint_max', d.hints, 'hint_lv', to_jsonb(r.hint_lv),
    'ends_at', (extract(epoch from r.ends_at) * 1000)::bigint,
    'wait_ms', greatest(0, (extract(epoch from r.wait_until - now()) * 1000)::int),
    'clue', v_clue,
    -- (a puzzle's third hint is its answer: puz.reveal[k] if the room wrote one, else puz.ans[k])
    'reveal', case when v_in then (select coalesce(jsonb_object_agg(k::text, coalesce(nullif(r.puz -> 'reveal' -> k, 'null'::jsonb), r.puz -> 'ans' -> k)), '{}'::jsonb)
                                   from generate_series(0, d.puzzles - 1) k where coalesce(r.hint_lv[k + 1], 0) >= 3) else null end,
    'result', case when c.id is not null then jsonb_build_object('ms', c.ms, 'stars', c.stars, 'hints', c.hints, 'team', c.team, 'tries', r.tries,
      'first', not exists (select 1 from public.escape_clears o where o.user_id = uid and o.room = r.room and o.id < c.id)) else null end);
end $$;
revoke all on function public.escape_view_room(public.escape_runs, uuid) from public, anon, authenticated;

create or replace function public.escape_view(r public.escape_runs, uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m public.escape_members;
  s public.escape_settings;
  c public.escape_clears;
  v_in boolean;
begin
  if r.room <> 'press' then return public.escape_view_room(r, uid); end if;
  select * into m from public.escape_members where run_id = r.id and user_id = uid;
  if not found then return null; end if;
  select * into s from public.escape_settings where id = 1;
  select * into c from public.escape_clears where run_id = r.id and user_id = uid;
  v_in := m.paid_op is not null and not m.quit and r.status = 'playing';
  return jsonb_build_object(
    'id', r.id, 'room', r.room, 'state', r.status, 'leader', r.leader = uid, 'me', m.idx, 'quit', m.quit, 'paid', m.paid_op is not null,
    'names', (select coalesce(jsonb_agg(coalesce(pn.name, '?') order by x.idx nulls last, x.joined_at), '[]'::jsonb)
              from public.escape_members x left join public.player_names pn on pn.user_id = x.user_id where x.run_id = r.id and not x.quit),
    'n', r.n, 'done', r.done, 'unlocked', r.unlocked,
    'lens', case when v_in then (select jsonb_agg(case when k in (2, 7) then null else length(r.puz -> 'ans' ->> k) end order by k) from generate_series(0, 9) k) else null end, 'step', r.step, 'tries', r.tries,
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

create or replace function public.escape_book() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  return jsonb_build_object('status', 'ok', 'open', (public.escape_is_open('press') or exists (select 1 from public.escape_room_defs d where public.escape_is_open(d.room))),
    'rooms', (select coalesce(jsonb_agg(jsonb_build_object('room', x.room, 'clears', x.n, 'best_ms', x.best, 'stars', x.stars,
                'first_at', (extract(epoch from x.first_at) * 1000)::bigint)), '[]'::jsonb)
              from (select c.room, count(*) as n, min(c.ms) as best, max(c.stars) as stars, min(c.at) as first_at
                    from public.escape_clears c where c.user_id = uid group by c.room) x));
end $$;
revoke all on function public.escape_book() from public, anon;
grant execute on function public.escape_book() to authenticated;

create or replace function public.escape_solved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.done is distinct from old.done and new.started_at is not null then
    insert into public.escape_solves (run_id, k, ms, tries, hints, hint_lv, team)
      select new.id, k, (extract(epoch from now() - new.started_at) * 1000)::int, new.tries, new.hints, coalesce(new.hint_lv[k + 1], 0), new.n
      from generate_series(0, 15) k
      where (new.done >> k) & 1 = 1 and (coalesce(old.done, 0) >> k) & 1 = 0
      on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.escape_solved() from public, anon, authenticated;

-- Two (or more) presses that must come close together, for a room's own
-- escape_act: the levers of the first room, for any room. extra[key] keeps
-- when each spot was pressed and by whom. → { extra, open }: open when all
-- `spots` were pressed within team_ms of each other by different members,
-- or, alone (n = 1), within solo_ms.
create or replace function public.escape_together(p_extra jsonb, p_key text, p_spot int, p_me int, p_n int, p_spots int, p_team_ms int, p_solo_ms int) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  a jsonb := coalesce(p_extra -> p_key, '{}'::jsonb) || jsonb_build_object(p_spot::text, jsonb_build_object('at', v_now, 'by', p_me));
  v_ms int := case when p_n <= 1 then p_solo_ms else p_team_ms end;
  v_open boolean;
begin
  select count(*) = p_spots and (p_n <= 1 or count(distinct e.value ->> 'by') = least(p_spots, p_n)) into v_open
    from jsonb_each(a) e where (e.value ->> 'at')::bigint >= v_now - v_ms and e.key::int between 0 and p_spots - 1;
  return jsonb_build_object('extra', jsonb_set(coalesce(p_extra, '{}'::jsonb), array[p_key], a), 'open', v_open, 'ms', v_ms);
end $$;
revoke all on function public.escape_together(jsonb, text, int, int, int, int, int, int) from public, anon, authenticated;

notify pgrst, 'reload schema';
