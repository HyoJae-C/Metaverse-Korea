-- 125: the record board in an escape room's lobby (Yozi 2026-12-11: "write
-- the 1st to 3rd records on the lobby board and show one's own rank").
-- The three fastest teams of a room, and where my own best stands.
--   - One row per team: each player counts once, by their fastest clear.
--   - Solo and team games share one list (the board shows how many played).
--   - Games with an operator in the team are left out (they test the rooms).
-- Read only; nothing is given by it. Works for every room (press and the
-- rooms of 120). Run once, after 116: Supabase → SQL Editor → paste → Run.
-- Safe to run again.

-- → { status: 'ok', teams, top: [{ rank, ms, team, hints, names: [..], at, mine }],
--     mine: { rank, ms } | null, ops: true when I am an operator (not ranked) }
-- or signin.
create or replace function public.escape_board(p_room text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  j jsonb;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  with fair as ( -- clears of games no operator played in
    select c.* from public.escape_clears c
    where c.room = p_room
      and not exists (select 1 from public.escape_clears o join public.operators op on op.user_id = o.user_id where o.run_id = c.run_id)
  ), best as ( -- each player's fastest game
    select distinct on (c.user_id) c.user_id, c.run_id, c.ms from fair c order by c.user_id, c.ms, c.at
  ), teams as ( -- those games, fastest first
    select b.run_id, min(b.ms) as ms, rank() over (order by min(b.ms)) as rk from best b group by b.run_id
  )
  select jsonb_build_object('status', 'ok',
    'teams', (select count(*) from teams),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('rank', x.rk, 'ms', x.ms, 'team', x.team, 'hints', x.hints, 'names', x.names,
                'at', (extract(epoch from x.at) * 1000)::bigint, 'mine', x.mine) order by x.rk, x.at), '[]'::jsonb)
            from (select t.rk, t.ms, max(c.team) as team, max(c.hints) as hints, min(c.at) as at, bool_or(c.user_id = uid) as mine,
                         coalesce(jsonb_agg(pn.name order by pn.name) filter (where pn.name is not null), '[]'::jsonb) as names
                  from teams t join public.escape_clears c on c.run_id = t.run_id
                  left join public.player_names pn on pn.user_id = c.user_id
                  where t.rk <= 3 group by t.run_id, t.rk, t.ms order by t.rk, min(c.at) limit 3) x),
    'mine', (select jsonb_build_object('rank', t.rk, 'ms', t.ms) from best b join teams t on t.run_id = b.run_id where b.user_id = uid),
    'ops', public.am_operator()) into j;
  return j;
end $$;
revoke all on function public.escape_board(text) from public, anon;
grant execute on function public.escape_board(text) to authenticated;

notify pgrst, 'reload schema';
