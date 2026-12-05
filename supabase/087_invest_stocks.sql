-- 087: investing: companies instead of themes (개별 종목).
-- Run once, after 084_invest_home_fee.sql and 085_invest_inverse.sql:
-- Supabase → SQL Editor → New query → paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: "테마 아니고 개별 상품으로 구매하는 건 어때?", "테마를 없애면?",
-- "그 안에서 고르는 것도 나름 재미가 있을 것 같아서". The 13 themes are no longer
-- bought: each theme's two made-up companies are, 26 in all, beside 모두
-- 종합지수 and 모두 인버스 (28 things to buy).
--   * A theme stays as its companies' sector (업종): a tag, and what the
--     operators' /흐름 sets. It still gets a price at each price time, kept
--     as the sector's own line, but it is not listed and can't be ordered.
--   * A company's move at a price time = its sector's move then + its own
--     stir (invest_themes.own: the first company of a sector half its
--     sector's usual size, the second nine tenths: steadier and livelier).
--     About once in 250 price times a company has news of its own and jumps
--     8 to 18% either way. Same price steps, same ±invest_cap a day.
--   * 모두 종합지수 moves by the average of the 26 companies' moves.
--   * Whoever holds a theme gets its two companies instead, half the
--     holding's worth each at the prices now, what was paid split in half:
--     worth and cost are unchanged. A waiting order is split in two the same
--     way. Each change is a line in invest_converted (the receipt). No won
--     moves, so coin_ledger has nothing to add. Orders already filled or
--     cancelled keep the theme they were for.
--
--   invest_market()  themes: the 28 listed, each with its sector (null for the two indexes)
--   invest_mine()    adds moved: true for 14 days after a holding or order of mine was changed over
--   invest_order()   only what is listed
--   invest_set_trend()  sectors only, as before
--
-- Who was changed over: select * from public.invest_converted order by at desc;

alter table public.invest_themes add column if not exists sector text references public.invest_themes (id);
alter table public.invest_themes add column if not exists listed boolean not null default true;
alter table public.invest_themes add column if not exists own numeric not null default 0 check (own >= 0);

create table if not exists public.invest_converted (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  kind text not null,            -- 'holding', 'buy' (a waiting buy), 'sell' (a waiting sell)
  ref uuid,                      -- the order, for a waiting order
  theme text not null,           -- the sector it was in
  units numeric not null default 0,
  price numeric,                 -- the sector's price then
  won bigint not null default 0, -- its worth (a holding, a sell) or the money waiting (a buy)
  cost bigint not null default 0,
  a text not null, a_units numeric not null default 0, a_price numeric, a_won bigint not null default 0,
  b text not null, b_units numeric not null default 0, b_price numeric, b_won bigint not null default 0,
  at timestamptz not null default now()
);
alter table public.invest_converted enable row level security;
revoke all on public.invest_converted from anon, authenticated;

-- The companies: a sector's two, listed after the indexes in sector order.
insert into public.invest_themes (id, ord, ko, en, vol, start, sector, own)
  select v.id, s.ord * 10 + v.k, v.ko, v.en, round(sqrt(s.vol * s.vol + (s.vol * v.f) * (s.vol * v.f)), 4), v.start, v.sector, round(s.vol * v.f, 4)
  from (values
  ('semi1', 'semi', 1, '한빛칩스', 'Hanbit Chips', 68400, 0.5),
  ('semi2', 'semi', 2, '새벽반도체', 'Saebyeok Semiconductor', 41250, 0.9),
  ('ai1', 'ai', 1, '모두브레인', 'Modu Brain', 135500, 0.5),
  ('ai2', 'ai', 2, 'DEEPSEOUL AI', 'DEEPSEOUL AI', 52300, 0.9),
  ('kpop1', 'kpop', 1, 'DM엔터테인먼트', 'DM Entertainment', 58700, 0.5),
  ('kpop2', 'kpop', 2, '온에어뮤직', 'On-Air Music', 17850, 0.9),
  ('game1', 'game', 1, '도깨비게임즈', 'Dokkaebi Games', 86400, 0.5),
  ('game2', 'game', 2, '픽셀마루', 'Pixel Maru', 23150, 0.9),
  ('auto1', 'auto', 1, '가람모터스', 'Garam Motors', 112000, 0.5),
  ('auto2', 'auto', 2, '달리자동차', 'Dalli Auto', 34900, 0.9),
  ('battery1', 'battery', 1, '번개셀', 'Beongae Cell', 214500, 0.5),
  ('battery2', 'battery', 2, '온누리에너지', 'Onnuri Energy', 61800, 0.9),
  ('beauty1', 'beauty', 1, '코스모스뷰티', 'Cosmos Beauty', 47600, 0.5),
  ('beauty2', 'beauty', 2, '써니코스메틱', 'Sunny Cosmetic', 12340, 0.9),
  ('bio1', 'bio', 1, '새싹바이오', 'Saessak Bio', 93200, 0.5),
  ('bio2', 'bio', 2, '온유제약', 'Onyu Pharm', 28450, 0.9),
  ('bank1', 'bank', 1, '서울은행', 'Seoul Bank', 19580, 0.5),
  ('bank2', 'bank', 2, '한가람금융', 'Hangaram Financial', 9870, 0.9),
  ('build1', 'build', 1, '든든건설', 'Deundeun Construction', 14260, 0.5),
  ('build2', 'build', 2, '마루종합건설', 'Maru E&C', 6340, 0.9),
  ('steel1', 'steel', 1, '무쇠철강', 'Musoe Steel', 36150, 0.5),
  ('steel2', 'steel', 2, '한울스틸', 'Hanul Steel', 11720, 0.9),
  ('energy1', 'energy', 1, '햇살에너지', 'Haetsal Energy', 44800, 0.5),
  ('energy2', 'energy', 2, '다온화학', 'Daon Chemical', 25300, 0.9),
  ('ship1', 'ship', 1, '거북선중공업', 'Geobukseon Heavy Industries', 127500, 0.5),
  ('ship2', 'ship', 2, '방패산업', 'Bangpae Industries', 43650, 0.9)
  ) v(id, sector, k, ko, en, start, f)
  join public.invest_themes s on s.id = v.sector
on conflict (id) do nothing;

-- The sectors themselves are no longer listed.
update public.invest_themes set listed = false where sector is null and not composite and listed;

-- Each company starts where the market is now.
insert into public.invest_prices (theme, day, at, price)
  select t.id, d.day, d.at, t.start
  from public.invest_themes t, (select day, at from public.invest_days order by at desc limit 1) d
  where t.sector is not null
on conflict do nothing;

-- Change holdings and waiting orders of a sector over to its two companies.
do $$
declare
  h record;
  o public.invest_orders;
  ps numeric; pa numeric; pb numeric;
  ia text; ib text;
  v numeric; ua numeric; ub numeric;
  ca bigint; wa bigint; fa bigint;
begin
  perform 1 from public.invest_state where id = 1 for update;
  for h in select x.* from public.invest_holdings x join public.invest_themes t on t.id = x.theme
           where t.sector is null and not t.composite for update of x loop
    ia := h.theme || '1'; ib := h.theme || '2';
    select price into ps from public.invest_prices where theme = h.theme order by at desc limit 1;
    select price into pa from public.invest_prices where theme = ia order by at desc limit 1;
    select price into pb from public.invest_prices where theme = ib order by at desc limit 1;
    continue when ps is null or pa is null or pb is null;
    v := h.units * ps;
    ua := round(v / 2 / pa, 8); ub := round(v / 2 / pb, 8);
    ca := floor(h.cost / 2.0)::bigint;
    if h.units > 0 then
      insert into public.invest_holdings (user_id, theme, units, cost) values (h.user_id, ia, ua, ca)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units, cost = invest_holdings.cost + excluded.cost;
      insert into public.invest_holdings (user_id, theme, units, cost) values (h.user_id, ib, ub, h.cost - ca)
        on conflict (user_id, theme) do update set units = invest_holdings.units + excluded.units, cost = invest_holdings.cost + excluded.cost;
      insert into public.invest_converted (user_id, kind, theme, units, price, won, cost, a, a_units, a_price, a_won, b, b_units, b_price, b_won)
        values (h.user_id, 'holding', h.theme, h.units, ps, floor(v)::bigint, h.cost, ia, ua, pa, floor(ua * pa)::bigint, ib, ub, pb, floor(ub * pb)::bigint);
    end if;
    delete from public.invest_holdings where user_id = h.user_id and theme = h.theme;
  end loop;

  for o in select x.* from public.invest_orders x join public.invest_themes t on t.id = x.theme
           where x.status = 'pending' and t.sector is null and not t.composite for update of x loop
    ia := o.theme || '1'; ib := o.theme || '2';
    select price into ps from public.invest_prices where theme = o.theme order by at desc limit 1;
    select price into pa from public.invest_prices where theme = ia order by at desc limit 1;
    select price into pb from public.invest_prices where theme = ib order by at desc limit 1;
    continue when ps is null or pa is null or pb is null;
    if o.side = 'buy' then
      -- The money waiting, and the fee already paid on it, in two halves.
      wa := floor(o.won / 2.0)::bigint; fa := floor(o.fee / 2.0)::bigint;
      insert into public.invest_orders (id, user_id, theme, side, won, fee, fee_rate, fill_day, fill_at, placed_at)
        values (md5(o.id::text || ':b')::uuid, o.user_id, ib, 'buy', o.won - wa, o.fee - fa, o.fee_rate, o.fill_day, o.fill_at, o.placed_at)
        on conflict (id) do nothing;
      update public.invest_orders set theme = ia, won = wa, fee = fa where id = o.id;
      insert into public.invest_converted (user_id, kind, ref, theme, price, won, a, a_price, a_won, b, b_price, b_won)
        values (o.user_id, 'buy', o.id, o.theme, ps, o.won, ia, pa, wa, ib, pb, o.won - wa);
    else
      v := o.units * ps;
      ua := round(v / 2 / pa, 8); ub := round(v / 2 / pb, 8);
      ca := floor(o.cost / 2.0)::bigint;
      insert into public.invest_orders (id, user_id, theme, side, units, cost, fee_rate, fill_day, fill_at, placed_at)
        values (md5(o.id::text || ':b')::uuid, o.user_id, ib, 'sell', ub, o.cost - ca, o.fee_rate, o.fill_day, o.fill_at, o.placed_at)
        on conflict (id) do nothing;
      update public.invest_orders set theme = ia, units = ua, cost = ca where id = o.id;
      insert into public.invest_converted (user_id, kind, ref, theme, units, price, won, cost, a, a_units, a_price, a_won, b, b_units, b_price, b_won)
        values (o.user_id, 'sell', o.id, o.theme, o.units, ps, floor(v)::bigint, o.cost, ia, ua, pa, floor(ua * pa)::bigint, ib, ub, pb, floor(ub * pb)::bigint);
    end if;
  end loop;
end $$;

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
  smove jsonb;        -- each sector's move at this price time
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
    moved := 0; movers := 0; idx := 0; smove := '{}'::jsonb;
    -- the sectors, then their companies, then the index and its inverse
    for t in select * from public.invest_themes where active order by composite, (sector is not null), ord loop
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
        elsif t.sector is not null then
          -- A company: its sector's move just made, its own stir on top,
          -- and once in a long while news of its own (a jump of 8 to 18%,
          -- either way).
          r := coalesce((smove ->> t.sector)::numeric, 0) + t.own * public.invest_normal() / 2;
          if random() < 0.004 then r := r + (case when random() < 0.5 then -1 else 1 end) * (0.08 + random() * 0.10); end if;
        else
          -- A sector: a quarter of a day's drift and trend, half of its
          -- spread: four of these make a day like 079's one.
          r := s.invest_drift / 4 + t.vol * (0.25 * t.trend / 4 + (0.6 * m + 0.8 * public.invest_normal()) / 2);
        end if;
        p := prev * (1 + r);
        p := greatest(base * (1 - s.invest_cap), least(base * (1 + s.invest_cap), p));
        -- On the price steps real Korean boards use; the indexes to two places.
        if t.composite then p := greatest(round(p, 2), 0.01);
        else p := greatest(round(p / public.invest_tick(p)) * public.invest_tick(p), 1);
        end if;
        chg := round(p / base - 1, 6);
        if t.sector is not null then moved := moved + (p / prev - 1); movers := movers + 1; end if;   -- the index: the companies
        if not t.composite and t.sector is null then smove := smove || jsonb_build_object(t.id, p / prev - 1); end if;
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

create or replace function public.invest_market() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  d timestamp;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  d := public.invest_catch_up();
  return jsonb_build_object('status', 'ok', 'open', public.invest_can(uid), 'day', d::date,
    'at', to_char(d, 'YYYY-MM-DD HH24:MI'),
    'next', to_char(public.invest_next_at(now()), 'YYYY-MM-DD HH24:MI'),
    'times', (select jsonb_agg(to_char(x, 'HH24:MI') order by x) from unnest(public.invest_times()) x),
    'fee', greatest(0, least(0.2, coalesce((select invest_home_fee from public.wallet_settings where id = 1), 0.01))),
    'desk', public.invest_at_desk(uid),
    'themes', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ko', t.ko, 'en', t.en, 'sector', t.sector,
        'price', p.price, 'change', p.change, 'news', p.news) order by t.ord)
      from public.invest_themes t
      left join lateral (select price, change, news from public.invest_prices x where x.theme = t.id
                         order by at desc limit 1) p on true
      where t.active and t.listed), '[]'::jsonb));
end $$;
revoke all on function public.invest_market() from public, anon;
grant execute on function public.invest_market() to authenticated;

create or replace function public.invest_mine() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  perform public.invest_catch_up();
  return jsonb_build_object('status', 'ok',
    'coins', (select coins from public.wallets where user_id = uid),
    'ver', (select ver from public.wallets where user_id = uid),
    'moved', exists (select 1 from public.invest_converted c where c.user_id = uid and c.at > now() - interval '14 days'),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('theme', h.theme, 'units', h.units, 'cost', h.cost,
        'value', floor(h.units * coalesce(p.price, 0))) order by h.theme)
      from public.invest_holdings h
      left join lateral (select price from public.invest_prices x where x.theme = h.theme
                         order by at desc limit 1) p on true
      where h.user_id = uid and h.units > 0), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'theme', o.theme, 'side', o.side,
        'won', o.won, 'fee', o.fee, 'units', o.units, 'status', o.status, 'day', o.fill_at::date,
        'fill', to_char(o.fill_at, 'YYYY-MM-DD HH24:MI'), 'price', o.price,
        'at', o.placed_at) order by o.placed_at desc)
      from (select * from public.invest_orders where user_id = uid
            and (status = 'pending' or placed_at > now() - interval '14 days')
            order by placed_at desc limit 30) o), '[]'::jsonb));
end $$;
revoke all on function public.invest_mine() from public, anon;
grant execute on function public.invest_mine() to authenticated;

-- Buy or sell (as in 084): only what is listed.
create or replace function public.invest_order(p_op uuid, p_theme text, p_side text, p_n numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w public.wallets;
  h public.invest_holdings;
  v_at timestamp := public.invest_next_at(now());
  v_price numeric;
  v_cost bigint;
  v_won bigint;
  v_fee bigint := 0;
  v_rate numeric;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null or p_side not in ('buy', 'sell') then return jsonb_build_object('status', 'bad'); end if;
  if not public.invest_can(uid) then return jsonb_build_object('status', 'closed'); end if;
  if not exists (select 1 from public.invest_themes where id = p_theme and active and listed) then
    return jsonb_build_object('status', 'theme');
  end if;
  perform public.invest_catch_up();

  -- Done before (a retry): report it again, move nothing.
  if exists (select 1 from public.invest_orders where id = p_op) then
    select * into w from public.wallets where user_id = uid;
    select fill_at, fee into v_at, v_fee from public.invest_orders where id = p_op and user_id = uid;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', coalesce(v_fee, 0),
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
  end if;

  v_rate := public.invest_fee_rate(uid);

  if p_side = 'buy' then
    if p_n is null or p_n <= 0 or p_n <> trunc(p_n) then return jsonb_build_object('status', 'amount'); end if;
    if p_n > 1000000000 then return jsonb_build_object('status', 'big'); end if;
    v_fee := case when v_rate > 0 then ceil(p_n * v_rate)::bigint else 0 end;
    v_won := p_n::bigint - v_fee;
    if v_won <= 0 then return jsonb_build_object('status', 'amount'); end if;
    select * into w from public.wallets where user_id = uid for update;
    if not found then return jsonb_build_object('status', 'open'); end if;
    if w.coins < p_n then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver); end if;
    update public.wallets set coins = coins - v_won, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
    insert into public.invest_orders (id, user_id, theme, side, won, fee, fee_rate, fill_day, fill_at)
      values (p_op, uid, p_theme, 'buy', v_won, v_fee, v_rate, v_at::date, v_at);
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
      values (uid, p_op, 'invest_buy', -v_won, -v_won, 'ok', 'invest ' || p_theme, w.coins, 'invest');
    if v_fee > 0 then
      update public.wallets set coins = coins - v_fee, ver = ver + 1, updated_at = now()
        where user_id = uid returning * into w;
      insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
        values (uid, md5(p_op::text || ':fee')::uuid, 'invest_fee', -v_fee, -v_fee, 'ok',
                'invest ' || p_theme || ' home fee', p_op, w.coins, 'invest');
    end if;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', v_fee,
      'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
  end if;

  -- Sell: the units leave the holding now and pay at the next price, less
  -- the fee at v_rate then.
  if p_n is null or p_n <= 0 then return jsonb_build_object('status', 'amount'); end if;
  select * into h from public.invest_holdings where user_id = uid and theme = p_theme for update;
  if not found or h.units < p_n then return jsonb_build_object('status', 'short'); end if;
  select price into v_price from public.invest_prices where theme = p_theme order by at desc limit 1;
  if p_n * coalesce(v_price, 10000) > 1000000000 then return jsonb_build_object('status', 'big'); end if;
  v_cost := case when p_n = h.units then h.cost else floor(h.cost * p_n / h.units)::bigint end;
  update public.invest_holdings set units = units - p_n, cost = cost - v_cost where user_id = uid and theme = p_theme;
  insert into public.invest_orders (id, user_id, theme, side, units, cost, fee_rate, fill_day, fill_at)
    values (p_op, uid, p_theme, 'sell', p_n, v_cost, v_rate, v_at::date, v_at);
  select * into w from public.wallets where user_id = uid;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'fee', 0, 'rate', v_rate,
    'day', v_at::date, 'at', to_char(v_at, 'YYYY-MM-DD HH24:MI'));
end $$;
revoke all on function public.invest_order(uuid, text, text, numeric) from public, anon;
grant execute on function public.invest_order(uuid, text, text, numeric) to authenticated;

-- Operators set a sector's trend (-2 … 2): its companies follow it.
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
  update public.invest_themes set trend = p_trend where id = p_theme and not composite and sector is null;
  if not found then return jsonb_build_object('status', 'theme'); end if;
  return jsonb_build_object('status', 'ok');
end $$;
revoke all on function public.invest_set_trend(text, int) from public, anon;
grant execute on function public.invest_set_trend(text, int) to authenticated;

-- Check: select id, ord, sector, listed, start, vol, own from public.invest_themes order by composite desc, ord;
--        select * from public.invest_converted order by at desc;
--        select public.invest_market();
