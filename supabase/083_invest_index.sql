-- 083: theme investing: every theme starts at its own price, and a composite
-- index (모두 종합지수) to invest in.
-- Run once, after 081_invest_slots.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02:
--   * "투자 가격이 다 똑같네": every theme opened at 10,000. Each now has its
--     own starting price (invest_themes.start). A theme already trading is
--     re-based, not reset: its prices are multiplied and everyone's units
--     divided by the same number, so what a holding is worth, what was paid
--     for it and every order stay exactly as they were.
--   * "종합지수 투자도 하나": theme 'all', 모두 종합지수. It has no dice of its
--     own: at each price time it moves by the average move of the other
--     themes. Bought and sold like any theme. Operators can't set its trend
--     (it follows the themes').

alter table public.invest_themes add column if not exists start numeric not null default 10000 check (start > 0);
alter table public.invest_themes add column if not exists composite boolean not null default false;

insert into public.invest_themes (id, ord, ko, en, vol, start, composite) values
  ('all', 0, '모두 종합지수', 'Modu Composite', 0.025, 1000, true)
on conflict (id) do nothing;

-- Re-base each theme to its own starting price (once: start remembers it).
do $$
declare
  w record;
  k numeric;
begin
  for w in select t.id, t.start as old, v.start as new
           from public.invest_themes t
           join (values ('semi', 72000), ('ai', 128000), ('kpop', 46500), ('game', 31000), ('auto', 98000),
                        ('battery', 185000), ('beauty', 27500), ('bio', 64000), ('bank', 15800), ('build', 8900),
                        ('steel', 22400), ('energy', 38700), ('ship', 54300)) v(id, start) on v.id = t.id
           where t.start = 10000 and v.start <> 10000 loop
    k := w.new / w.old;
    perform 1 from public.invest_state where id = 1 for update;
    update public.invest_prices set price = round(price * k, 4) where theme = w.id;
    update public.invest_holdings set units = trunc(units / k, 8) where theme = w.id;
    update public.invest_orders set units = trunc(units / k, 8), price = round(price * k, 4) where theme = w.id;
    update public.invest_themes set start = w.new where id = w.id;
  end loop;
end $$;

-- The index starts where the market is now.
insert into public.invest_prices (theme, day, at, price)
  select 'all', d.day, d.at, 1000 from public.invest_days d order by d.at desc limit 1
on conflict do nothing;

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
    moved := 0; movers := 0;
    for t in select * from public.invest_themes where active order by composite, ord loop   -- the index last
      select price into prev from public.invest_prices where theme = t.id and at < d order by at desc limit 1;
      -- (the day before's last price; on a theme's first day, where it started)
      select price into base from public.invest_prices where theme = t.id and day < d::date order by at desc limit 1;
      if base is null then
        select price into base from public.invest_prices where theme = t.id order by at limit 1;
      end if;
      if prev is null then
        p := t.start; chg := 0;
      else
        if t.composite then
          -- The average of the themes' moves just made.
          r := case when movers > 0 then moved / movers else 0 end;
        else
          -- A quarter of a day's drift and trend, half of its spread: four of
          -- these make a day like 079's one.
          r := s.invest_drift / 4 + t.vol * (0.25 * t.trend / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
        end if;
        p := prev * (1 + r);
        p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
        p := greatest(round(p, 4), 1);
        chg := round(p / base - 1, 6);
        if not t.composite then moved := moved + (p / prev - 1); movers := movers + 1; end if;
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

-- Operators set a theme's trend (-2 … 2). Returns { status }: ok, theme, bad,
-- denied. The index has none of its own.
create or replace function public.invest_set_trend(p_theme text, p_trend int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.operators o where o.user_id = uid) then
    return jsonb_build_object('status', 'denied');
  end if;
  if p_trend is null or p_trend not between -2 and 2 then return jsonb_build_object('status', 'bad'); end if;
  perform public.invest_catch_up();   -- prices already made keep the trend they had
  update public.invest_themes set trend = p_trend where id = p_theme and not composite;
  if not found then return jsonb_build_object('status', 'theme'); end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.invest_set_trend(text, int) from public, anon;
grant execute on function public.invest_set_trend(text, int) to authenticated;

-- Check: select id, start, composite from public.invest_themes order by ord;
--        select public.invest_market();
