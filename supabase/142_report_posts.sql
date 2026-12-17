-- 142: reporting a free-board post or a Christmas-tree ornament (🚩 Report,
-- Yozi 2026-12-16). Same reports list as 111 (friend chat) and 113 (group
-- rooms): operator page → Chat tab → Show → Reports, with a Hide button for
-- the reported post or ornament next to the usual "Ban chat".
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 002 (board), 107 (square tree), 111 (reports)
-- and 043 (chat_bans).
--
-- Rules: you can't report your own; each post or ornament counts once per
-- reporter (again = 'ok', no new row); at most 20 reports a day in all (the
-- same limit as 111). Reporting hides nothing by itself: the operator does.

begin;

-- Which post or ornament a report is about (null for chat reports).
alter table public.player_reports add column if not exists ref bigint;
create index if not exists player_reports_ref_idx on public.player_reports (kind, ref) where ref is not null;

-- Report a post ('board', a free-board post id) or an ornament ('tree', a
-- square_tree_ornaments id): 'ok', 'invalid', 'rate' or 'signin'.
create or replace function public.report_content(p_kind text, p_ref bigint) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  who uuid;
  snap jsonb;
  wishes text[] := array['메리 크리스마스!', '새해 복 많이 받으세요!', '진짜 서울에서 만나요!',
                         '따뜻하고 건강한 겨울 되기를', '친구들과 영원히', '화이트 크리스마스가 오기를']; -- src/core/square-tree.js WISHES
begin
  if me is null then return 'signin'; end if;
  if p_ref is null then return 'invalid'; end if;
  if p_kind = 'board' then
    select p.user_id, jsonb_build_array(jsonb_build_object('at', p.created_at, 'name', p.name, 'body', p.body))
      into who, snap
      from public.board_posts p where p.id = p_ref and p.board = 'free' and not p.deleted;
  elsif p_kind = 'tree' then
    select o.user_id, jsonb_build_array(jsonb_build_object('at', o.created_at, 'name', o.name,
             'body', '🎄 ornament: ' || coalesce(wishes[o.wish + 1], '?')))
      into who, snap
      from public.square_tree_ornaments o where o.id = p_ref;
  else
    return 'invalid';
  end if;
  if who is null or who = me then return 'invalid'; end if;
  if exists (select 1 from public.player_reports where reporter = me and kind = p_kind and ref = p_ref) then
    return 'ok';
  end if;
  if (select count(*) from public.player_reports where reporter = me and created_at > now() - interval '1 day') >= 20 then
    return 'rate';
  end if;
  insert into public.player_reports (reporter, reported, kind, ref, lines) values (me, who, p_kind, p_ref, snap);
  return 'ok';
end $$;
revoke all on function public.report_content(text, bigint) from public, anon;
grant execute on function public.report_content(text, bigint) to authenticated;

-- Hide (or show again) the post or ornament a report is about.
create or replace function public.ops_set_reported_hidden(report_id bigint, on_off boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.player_reports;
begin
  perform public.ops_check();
  select * into r from public.player_reports where id = report_id;
  if r.kind = 'board' then
    update public.board_posts set hidden = coalesce(on_off, false) where id = r.ref;
  elsif r.kind = 'tree' then
    update public.square_tree_ornaments set hidden = coalesce(on_off, false) where id = r.ref;
  end if;
end $$;
revoke all on function public.ops_set_reported_hidden(bigint, boolean) from public, anon;
grant execute on function public.ops_set_reported_hidden(bigint, boolean) to authenticated;

-- 111's list again, now with state = 'hidden' when the reported post or
-- ornament is hidden, and how many people reported the same one (in msg).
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
           'Reported by ' || coalesce(pb.name, '?')
             || case when r.ref is null then '' else
                  ' (' || (select count(*) from public.player_reports x where x.kind = r.kind and x.ref = r.ref) || ' report(s) in all)' end
             || ':' || coalesce((
             select string_agg(E'\n' || to_char((l.value ->> 'at')::timestamptz at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
                               || ' ' || (l.value ->> 'name') || ': ' || (l.value ->> 'body'), '' order by l.ord)
             from jsonb_array_elements(r.lines) with ordinality l(value, ord)), E'\n(no lines)'),
           r.reporter, coalesce(pb.name, '?'),
           coalesce(u.is_anonymous, true), b.user_id is not null,
           case when r.kind = 'board' and (select p.hidden from public.board_posts p where p.id = r.ref) then 'hidden'
                when r.kind = 'tree' and (select o.hidden from public.square_tree_ornaments o where o.id = r.ref) then 'hidden'
                else '' end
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

notify pgrst, 'reload schema';
