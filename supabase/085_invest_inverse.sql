-- 085: theme investing: an inverse of the composite index (모두 인버스), and
-- prices on real price steps.
-- Run once, after 083_invest_index.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: "종합지수 인버스 하나 넣자". Theme 'inv' moves, at every
-- price time, by the opposite of what 모두 종합지수 ('all') just moved: the
-- index +1% makes it -1%. Like a real inverse fund it mirrors each move, not
-- the whole stretch: over many ups and downs it drifts a little below the
-- mirror image. Bought and sold like any theme; no trend of its own.

--
-- Also (Yozi 2026-12-02, "원래 1원 단위까지 나오나?"): prices sit on the price
-- steps (호가 단위) of the real Korean market: under 2,000 by 1, to 5,000 by 5,
-- to 20,000 by 10, to 50,000 by 50, to 200,000 by 100, to 500,000 by 500 and
-- above by 1,000. The index and its inverse are kept to two decimal places
-- (2,512.37). Orders fill at these prices. Prices already made are put on
-- their steps too; orders already filled keep the price they filled at.

create or replace function public.invest_tick(p numeric) returns numeric
language sql immutable as $$
  select case when p < 2000 then 1 when p < 5000 then 5 when p < 20000 then 10 when p < 50000 then 50
              when p < 200000 then 100 when p < 500000 then 500 else 1000 end::numeric
$$;

alter table public.invest_themes add column if not exists inverse boolean not null default false;

-- The index first on the list, its inverse right after, then the themes.
update public.invest_themes set ord = -1 where id = 'all';
insert into public.invest_themes (id, ord, ko, en, vol, start, composite, inverse) values
  ('inv', 0, '모두 인버스', 'Modu Inverse', 0.025, 1000, true, true)
on conflict (id) do nothing;

-- It starts where the market is now.
insert into public.invest_prices (theme, day, at, price)
  select 'inv', d.day, d.at, 1000 from public.invest_days d order by d.at desc limit 1
on conflict do nothing;

update public.invest_prices p set price = case when t.composite then round(p.price, 2)
    else greatest(round(p.price / public.invest_tick(p.price)) * public.invest_tick(p.price), 1) end
  from public.invest_themes t where t.id = p.theme;

-- Make and settle every price whose time has passed and isn't in yet.
create or replace function public.invest_catch_up() returns timestamp
language plpgsql security definer set search_path = public as $$
declare
  s public.wallet_settings;
  last_at timestamp := public.invest_last_at(now());
  have timestamp;
  d timestamp;
  m double precision;
  t public.invest_themes;
  prev numeric;
  base numeric;
  r numeric;
  p numeric;
  chg numeric;
  told smallint;
  moved numeric;   -- the themes' moves at this price time, added up
  movers int;
  idx numeric := 0;   -- the index's own move at this price time
  steps int := 0;
begin
  select * into s from public.wallet_settings where id = 1;
  select max(at) into have from public.invest_days;
  if have is not null and have >= last_at then return have; end if;

  perform 1 from public.invest_state where id = 1 for update;
  select max(at) into have from public.invest_days;   -- again, now that it's ours
  if have is not null and have >= last_at then return have; end if;

  if have is null then
    -- The first price: every theme at its own start.
    insert into public.invest_prices (theme, day, at, price) select id, last_at::date, last_at, start from public.invest_themes
      on conflict do nothing;
    insert into public.invest_days (day, at) values (last_at::date, last_at);
    perform public.invest_fill(last_at);
    return last_at;
  end if;

  d := have;
  loop
    d := public.invest_next_at(d at time zone 'Asia/Seoul');
    exit when d > last_at or steps > 1600;
    steps := steps + 1;
    m := public.invest_normal();
    moved := 0; movers := 0; idx := 0;
    for t in select * from public.invest_themes where active order by composite, ord loop   -- the index after the themes, its inverse after it
      select price into prev from public.invest_prices where theme = t.id and at < d order by at desc limit 1;
      -- (the day before's last price; on a theme's first day, where it started)
      select price into base from public.invest_prices where theme = t.id and day < d::date order by at desc limit 1;
      if base is null then
        select price into base from public.invest_prices where theme = t.id order by at limit 1;
      end if;
      if prev is null then
        p := t.start; chg := 0;
      else
        if t.inverse then
          -- The opposite of the index's move just made.
          r := -idx;
        elsif t.composite then
          -- The average of the themes' moves just made.
          r := case when movers > 0 then moved / movers else 0 end;
        else
          -- A quarter of a day's drift and trend, half of its spread: four of
          -- these make a day like 079's one.
          r := s.invest_drift / 4 + t.vol * (0.25 * t.trend / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
        end if;
        p := prev * (1 + r);
        p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
        -- On the price steps real Korean boards use; the indexes to two places.
        if t.composite then p := greatest(round(p, 2), 0.01);
        else p := greatest(round(p / public.invest_tick(p)) * public.invest_tick(p), 1);
        end if;
        chg := round(p / base - 1, 6);
        if not t.composite then moved := moved + (p / prev - 1); movers := movers + 1; end if;
        if t.composite and not t.inverse then idx := p / prev - 1; end if;
      end if;
      -- News for a big day: the same line all that day.
      select news into told from public.invest_prices where theme = t.id and day = d::date and news > 0 limit 1;
      insert into public.invest_prices (theme, day, at, price, change, news)
        values (t.id, d::date, d, p, chg,
                case when abs(chg) > t.vol then coalesce(told, 1 + floor(random() * 3)::int) else 0 end)
        on conflict do nothing;
    end loop;
    insert into public.invest_days (day, at) values (d::date, d);
    perform public.invest_fill(d);
  end loop;
  update public.invest_state set updated_at = now() where id = 1;
  return last_at;
end $$;
revoke all on function public.invest_catch_up() from public, anon, authenticated;

-- Check: select id, ord, start, composite, inverse from public.invest_themes order by ord;
--        select public.invest_market();
