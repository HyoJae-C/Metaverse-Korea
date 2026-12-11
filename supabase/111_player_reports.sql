-- 111: reporting a friend from their chat (🚩 Report, next to Remove friend).
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 006 (friends), 009 (ops_check) and 043 (chat_bans).
--
-- A report keeps a copy of the last lines of that chat, as they were when
-- reported (friend chat itself is deleted after 90 days), so an operator can
-- check it in the operator page: Chat tab → Show → Reports. Each report row
-- has the usual "Ban chat" button for the reported player.

begin;

create table if not exists public.player_reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references auth.users (id) on delete cascade,
  reported uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'friend',
  lines jsonb not null default '[]'::jsonb, -- [{ at, name, body }] oldest first
  created_at timestamptz not null default now()
);
create index if not exists player_reports_created_idx on public.player_reports (created_at);
alter table public.player_reports enable row level security; -- only through the functions below

-- Report someone: 'ok', 'invalid', 'rate' or 'signin'. The same person
-- again within an hour is taken as already reported ('ok', no new row).
create or replace function public.report_player(p_who uuid, p_kind text default 'friend') returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  snap jsonb;
begin
  if me is null then return 'signin'; end if;
  if p_who is null or p_who = me or coalesce(p_kind, '') <> 'friend' then return 'invalid'; end if;
  if not exists (select 1 from auth.users where id = p_who) then return 'invalid'; end if;
  if exists (select 1 from public.player_reports where reporter = me and reported = p_who and created_at > now() - interval '1 hour') then
    return 'ok';
  end if;
  if (select count(*) from public.player_reports where reporter = me and created_at > now() - interval '1 day') >= 20 then
    return 'rate';
  end if;
  -- The last 30 lines between us, plus what they wrote to "All friends".
  select coalesce(jsonb_agg(jsonb_build_object('at', x.created_at, 'name', coalesce(n.name, '?'), 'body', x.body) order by x.created_at), '[]'::jsonb)
  into snap
  from (
    select m.sender, m.body, m.created_at from public.friend_messages m
    where (m.sender = me and m.recipient = p_who) or (m.sender = p_who and (m.recipient = me or m.recipient is null))
    order by m.created_at desc limit 30
  ) x
  left join public.player_names n on n.user_id = x.sender;
  insert into public.player_reports (reporter, reported, kind, lines) values (me, p_who, p_kind, snap);
  return 'ok';
end $$;
revoke all on function public.report_player(uuid, text) from public, anon;
grant execute on function public.report_player(uuid, text) to authenticated;

-- The operator page's list (newest first), in the shape of ops_all_chat:
-- uid/name = the reported player, msg = who reported and the saved lines.
create or replace function public.ops_reports(before_at timestamptz default null, lim int default 200)
returns table (kind text, ref bigint, at timestamptz, place text, uid uuid, name text, msg text,
               to_uid uuid, to_name text, guest boolean, banned boolean, state text)
language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(lim, 200), 1), 500);
begin
  perform public.ops_check();
  return query
    select 'report'::text, r.id, r.created_at, r.kind, r.reported, coalesce(pr.name, '?'),
           'Reported by ' || coalesce(pb.name, '?') || ':' || coalesce((
             select string_agg(E'\n' || to_char((l.value ->> 'at')::timestamptz at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
                               || ' ' || (l.value ->> 'name') || ': ' || (l.value ->> 'body'), '' order by l.ord)
             from jsonb_array_elements(r.lines) with ordinality l(value, ord)), E'\n(no lines)'),
           r.reporter, coalesce(pb.name, '?'),
           coalesce(u.is_anonymous, true), b.user_id is not null, ''::text
    from public.player_reports r
    left join public.player_names pr on pr.user_id = r.reported
    left join public.player_names pb on pb.user_id = r.reporter
    left join auth.users u on u.id = r.reported
    left join public.chat_bans b on b.user_id = r.reported
    where before_at is null or r.created_at < before_at
    order by r.created_at desc
    limit n;
end $$;
revoke all on function public.ops_reports(timestamptz, int) from public, anon;
grant execute on function public.ops_reports(timestamptz, int) to authenticated;

commit;
