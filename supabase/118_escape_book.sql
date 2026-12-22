-- 118: the escape room page of the notebook (Yozi 2026-12-10).
-- My own record of each room: how many times out, the best time, the most
-- stars, the first day. Read only; nothing is given by it.
-- Run once, after 116: Supabase → SQL Editor → paste → Run. Safe to run again.

-- → { status: 'ok', open, rooms: [{ room, clears, best_ms, stars, first_at }] }
-- or signin. open: whether escape rooms are open to me (operators first).
create or replace function public.escape_book() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  return jsonb_build_object('status', 'ok', 'open', coalesce(public.escape_is_open(), false),
    'rooms', (select coalesce(jsonb_agg(jsonb_build_object('room', x.room, 'clears', x.n, 'best_ms', x.best, 'stars', x.stars,
                'first_at', (extract(epoch from x.first_at) * 1000)::bigint)), '[]'::jsonb)
              from (select c.room, count(*) as n, min(c.ms) as best, max(c.stars) as stars, min(c.at) as first_at
                    from public.escape_clears c where c.user_id = uid group by c.room) x));
end $$;
revoke all on function public.escape_book() from public, anon;
grant execute on function public.escape_book() to authenticated;
