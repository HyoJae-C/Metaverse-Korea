-- 088: investing: the AI sector's second company is DEEPSEOUL AI (was 생각공장).
-- Run once, after 087_invest_stocks.sql: Supabase → SQL Editor → New query →
-- paste → Run. Safe to run again.
--
-- Yozi 2026-12-02: "생각공장은 AI 서비스 느낌이 없어서", "DEEPSEOUL AI 이걸로 해".
-- Only the name on the server's row changes (the game shows the name from
-- its own list, data/invest-companies.js): prices, holdings and orders of
-- 'ai2' are untouched.

update public.invest_themes set ko = 'DEEPSEOUL AI', en = 'DEEPSEOUL AI' where id = 'ai2';

-- Check: select id, ko, en from public.invest_themes where id = 'ai2';
