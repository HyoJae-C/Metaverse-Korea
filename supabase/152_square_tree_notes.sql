-- 152: a message of your own on a Seongsu Square tree ornament (Yozi
-- 2026-12-17: "now that there's 🚩 Report"). Until now each ornament carried
-- one of six fixed wishes; now a player can write up to 30 characters
-- instead. The picked wish stays as it was when there is no message.
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again. Needs 107 (square tree), 142 (report_content),
-- 009 (ops_check) and 043 (chat_bans).
--
-- Safety, like status messages (112):
--   - The game masks rude words, links, emails and long numbers when it
--     shows a message (src/core/safety.js filterText).
--   - Anyone can 🚩 report an ornament; the report keeps the message, and the
--     operator's Hide takes the ornament down (142).
--   - Operators can read every written message: operator page → Chat tab →
--     Show → Tree messages, each with Hide and Ban chat.
--   - A player banned from chat can still hang an ornament, but only with a
--     picked wish ('chat').
-- Before this is run the game simply doesn't offer "Write my own".

begin;

alter table public.square_tree_ornaments add column if not exists note text;
alter table public.square_tree_ornaments drop constraint if exists square_tree_ornaments_note_len;
alter table public.square_tree_ornaments add constraint square_tree_ornaments_note_len
  check (note is null or char_length(note) between 1 and 30); -- src/core/square-tree.js TREE.maxNote
grant select (note) on public.square_tree_ornaments to anon, authenticated;
create index if not exists square_tree_ornaments_note_idx on public.square_tree_ornaments (created_at) where note is not null;

-- 107's hang_square_ornament with p_note (optional: the game sends it only
-- with a message, so calls without one work as before). Returns
-- { status: 'ok', ornament } or { status: <why not> }: signin, shape, color,
-- wish, long (message over 30 characters), chat (banned from chat), limit.
drop function if exists public.hang_square_ornament(uuid, int, int, int, text);
create or replace function public.hang_square_ornament(
  p_request_id uuid, p_shape int, p_color int, p_wish int, p_name text, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cfg public.square_tree_settings;
  v_who text;
  v_note text := nullif(btrim(regexp_replace(coalesce(p_note, ''), '[[:cntrl:]]', ' ', 'g')), '');
  v_o public.square_tree_ornaments;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_shape is null or p_shape not between 0 and 5 then return jsonb_build_object('status', 'shape'); end if;
  if p_color is null or p_color not between 0 and 5 then return jsonb_build_object('status', 'color'); end if;
  if p_wish is null or p_wish not between 0 and 5 then return jsonb_build_object('status', 'wish'); end if;
  if char_length(v_note) > 30 then return jsonb_build_object('status', 'long'); end if;

  -- One player at a time: two taps at once run one after the other.
  perform pg_advisory_xact_lock(hashtext('square_tree:' || uid::text));

  -- Sent before? Hand back the same ornament.
  select * into v_o from public.square_tree_ornaments where user_id = uid and request_id = p_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'ornament', jsonb_build_object('id', v_o.id, 'shape', v_o.shape, 'color', v_o.color, 'wish', v_o.wish, 'name', v_o.name, 'note', v_o.note, 'created_at', v_o.created_at));
  end if;

  if v_note is not null and exists (select 1 from public.chat_bans where user_id = uid) then
    return jsonb_build_object('status', 'chat');
  end if;

  select * into cfg from public.square_tree_settings where id = 1;
  if (select count(*) from public.square_tree_ornaments where user_id = uid
      and created_at >= public.kst_day_start()) >= cfg.daily_limit then
    return jsonb_build_object('status', 'limit');
  end if;

  -- The name this account claimed (003_names.sql), else the one sent.
  v_who := coalesce(nullif(left((select name from public.player_names where user_id = uid), 16), ''), nullif(btrim(left(coalesce(p_name, ''), 16)), ''), '?');
  insert into public.square_tree_ornaments (user_id, request_id, shape, color, wish, name, note)
    values (uid, p_request_id, p_shape, p_color, p_wish, v_who, v_note)
    returning * into v_o;
  return jsonb_build_object('status', 'ok', 'ornament', jsonb_build_object('id', v_o.id, 'shape', v_o.shape, 'color', v_o.color, 'wish', v_o.wish, 'name', v_o.name, 'note', v_o.note, 'created_at', v_o.created_at));
end $$;
revoke all on function public.hang_square_ornament(uuid, int, int, int, text, text) from public, anon;
grant execute on function public.hang_square_ornament(uuid, int, int, int, text, text) to authenticated;

-- 142's report_content again: a reported ornament keeps its own message.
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
             'body', case when o.note is not null then '🎄 ornament (own message): ' || o.note
                          else '🎄 ornament: ' || coalesce(wishes[o.wish + 1], '?') end))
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

-- The operator page's list of written messages (newest first), in the shape
-- of ops_all_chat; state 'hidden' when taken down.
create or replace function public.ops_tree_notes(before_at timestamptz default null, lim int default 200)
returns table (kind text, ref bigint, at timestamptz, place text, uid uuid, name text, msg text,
               to_uid uuid, to_name text, guest boolean, banned boolean, state text)
language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(lim, 200), 1), 500);
begin
  perform public.ops_check();
  return query
    select 'tree'::text, o.id, o.created_at, 'tree'::text, o.user_id, coalesce(pn.name, o.name),
           o.note, null::uuid, null::text,
           coalesce(u.is_anonymous, true), b.user_id is not null,
           case when o.hidden then 'hidden' else '' end
    from public.square_tree_ornaments o
    left join public.player_names pn on pn.user_id = o.user_id
    left join auth.users u on u.id = o.user_id
    left join public.chat_bans b on b.user_id = o.user_id
    where o.note is not null and (before_at is null or o.created_at < before_at)
    order by o.created_at desc
    limit n;
end $$;
revoke all on function public.ops_tree_notes(timestamptz, int) from public, anon;
grant execute on function public.ops_tree_notes(timestamptz, int) to authenticated;

-- Hide (or show again) one ornament (the operator page's Hide button).
create or replace function public.ops_set_tree_hidden(ornament_id bigint, on_off boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.ops_check();
  update public.square_tree_ornaments set hidden = coalesce(on_off, false) where id = ornament_id;
end $$;
revoke all on function public.ops_set_tree_hidden(bigint, boolean) from public, anon;
grant execute on function public.ops_set_tree_hidden(bigint, boolean) to authenticated;

commit;

notify pgrst, 'reload schema';
