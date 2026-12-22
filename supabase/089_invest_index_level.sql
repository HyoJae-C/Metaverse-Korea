-- 089: investing: 모두 종합지수 at 2,500 and 모두 인버스 at 5,000 (were 1,000).
-- Run once, after 087_invest_stocks.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: "1000원은 너무 작은 거 같아서". The two indexes are
-- re-based, not reset (as 083 did the themes): every price of theirs is
-- multiplied and everyone's units divided by the same number, so what a
-- holding is worth, what was paid for it and every order stay as they were.
-- The index is now about the size of the real one; its inverse sits at a
-- different level so the two aren't mistaken for each other. How they move
-- is unchanged.

do $$
declare
  w record;
  k numeric;
begin
  for w in select t.id, t.start as old, v.start as new
           from public.invest_themes t
           join (values ('all', 2500), ('inv', 5000)) v(id, start) on v.id = t.id
           where t.start = 1000 loop
    k := w.new / w.old;
    perform 1 from public.invest_state where id = 1 for update;
    update public.invest_prices set price = round(price * k, 2) where theme = w.id;
    update public.invest_holdings set units = trunc(units / k, 8) where theme = w.id;
    update public.invest_orders set units = trunc(units / k, 8), price = round(price * k, 2) where theme = w.id;
    update public.invest_themes set start = w.new where id = w.id;
  end loop;
end $$;

-- Check: select id, start from public.invest_themes where composite;
--        select theme, price, at from public.invest_prices where theme in ('all', 'inv') order by at desc limit 4;
