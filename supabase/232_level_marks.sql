-- 232: the level's mark in front of names, and money back for the emblems
-- it replaces. Run once in the Supabase dashboard: SQL Editor → New query →
-- paste → Run. Safe to run again (an account is paid back once).
--
-- Yozi 2026-12-24: level titles are now materials (동 Ⅰ … 홍금강석 Ⅲ) and
-- their mark goes in front of the nickname; "지금 있는 마크들은 바꾼 비용
-- 주고 비활성화해주고". The game no longer sells or shows the emblems.
--
-- 1. name_levels(names): the levels of up to 50 names, for the marks on
--    other players' name tags (game/name-levels.js). The level comes from
--    here, never from what a player sends.
-- 2. The refund: what each account paid for its emblems goes back to its
--    wallet, with a notice. The emblems a player owns are only in their
--    cloud save (saves.data 'mk.emblems', written by their own device), so a
--    save could claim more than was bought: each tier is paid at most as
--    many times as the account's ledger has a payment of exactly that price
--    (₩30,000 basic, ₩80,000 fancy, ₩200,000 dazzling: core/emblems.js
--    TIERS). Emblems bought before the account's server wallet have no such
--    line and are not paid.
--
-- To see what was paid:
--   select count(*), sum(n) from public.emblem_refunds;

-- ---------- 1. levels by name ----------
create or replace function public.name_levels(p_names text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(q.name, public.xp_level(n.user_id)), '{}'::jsonb)
  from (select distinct left(x, 16) as name from unnest(p_names[1:50]) as x where x is not null and x <> '') q
  join public.player_names n on n.name_key = public.name_key(q.name)
  where auth.uid() is not null;
$$;
revoke all on function public.name_levels(text[]) from public, anon;
grant execute on function public.name_levels(text[]) to authenticated;

-- ---------- 2. emblems paid back ----------
create table if not exists public.emblem_refunds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  emblems text[] not null, -- the ones paid for
  n bigint not null,       -- won paid back
  op uuid not null,        -- its coin_ledger line
  at timestamptz not null default now()
);
alter table public.emblem_refunds enable row level security; -- only this file touches it
revoke all on public.emblem_refunds from anon, authenticated;

do $$
declare
  r record;
  v_tier text;
  v_price bigint;
  v_have text[];
  v_paid int;
  v_take int;
  v_ids text[];
  v_sum bigint;
  v_op uuid;
  w public.wallets;
  -- core/emblems.js EMBLEMS (fish: retired before anyone had it)
  tiers jsonb := '{
    "basic":    {"price": 30000,  "ids": ["heart","star","leaf","note","coffee","paw","hangul","smile"]},
    "fancy":    {"price": 80000,  "ids": ["sakura","taegeuk","mic","tteok","moon","gem"]},
    "dazzling": {"price": 200000, "ids": ["crown","rainbow","fire","dragon","galaxy"]}
  }';
begin
  for r in
    select s.user_id, (s.data->>'mk.emblems')::jsonb->'emblems' as owned
    from public.saves s
    join public.wallets wl on wl.user_id = s.user_id
    where s.data ? 'mk.emblems'
      and jsonb_typeof((s.data->>'mk.emblems')::jsonb->'emblems') = 'array'
      and not exists (select 1 from public.emblem_refunds e where e.user_id = s.user_id)
  loop
    v_ids := '{}';
    v_sum := 0;
    for v_tier in select jsonb_object_keys(tiers) loop
      v_price := (tiers->v_tier->>'price')::bigint;
      select coalesce(array_agg(distinct x), '{}') into v_have
        from jsonb_array_elements_text(r.owned) as x
        where x in (select jsonb_array_elements_text(tiers->v_tier->'ids'));
      if cardinality(v_have) = 0 then continue; end if;
      select count(*) into v_paid from public.coin_ledger l
        where l.user_id = r.user_id and l.kind = 'spend' and l.status = 'ok' and l.n = -v_price;
      v_take := least(cardinality(v_have), v_paid);
      if v_take <= 0 then continue; end if;
      v_ids := v_ids || v_have[1:v_take];
      v_sum := v_sum + v_take * v_price;
    end loop;
    if v_sum <= 0 then continue; end if;

    v_op := gen_random_uuid();
    update public.wallets set coins = coins + v_sum, ver = ver + 1, updated_at = now()
      where user_id = r.user_id returning * into w;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal)
      values (r.user_id, v_op, 'refund', v_sum, v_sum, 'ok', 'ledger.emblems', null, w.coins);
    insert into public.emblem_refunds (user_id, emblems, n, op) values (r.user_id, v_ids, v_sum, v_op);
    insert into public.player_notices (user_id, body, won) values (r.user_id, jsonb_build_object(
      'ko', '이름표 엠블럼이 레벨 마크로 바뀌었어요' || chr(10) || chr(10) ||
            '이제 이름 앞에는 레벨에 따라 동·은·금·백금·취옥·금강석·홍금강석 마크가 붙어요. 엠블럼은 더 팔지 않고 이름표에도 보이지 않아요.' || chr(10) || chr(10) ||
            '산 엠블럼 값 ₩' || to_char(v_sum, 'FM999,999,999') || '을 여행 지갑에 돌려 드렸어요.',
      'en', 'Name tag emblems are now level marks' || chr(10) || chr(10) ||
            'The mark in front of your name now comes with your level: bronze, silver, gold, platinum, jade, diamond and red diamond. Emblems are no longer sold or shown.' || chr(10) || chr(10) ||
            'What you paid for your emblems, ₩' || to_char(v_sum, 'FM999,999,999') || ', is back in your travel wallet.',
      'ja', '名札のエンブレムがレベルのマークになりました' || chr(10) || chr(10) ||
            '名前の前には、レベルに合わせて銅・銀・金・プラチナ・翡翠・ダイヤモンド・レッドダイヤモンドのマークが付きます。エンブレムは販売・表示を終了しました。' || chr(10) || chr(10) ||
            'エンブレムの代金 ₩' || to_char(v_sum, 'FM999,999,999') || ' を旅の財布にお返ししました。',
      'zh', '名牌徽章换成了等级标志' || chr(10) || chr(10) ||
            '名字前面会按等级显示青铜、白银、黄金、铂金、翡翠、钻石、红钻石标志。徽章不再出售，也不再显示。' || chr(10) || chr(10) ||
            '你买徽章花的 ₩' || to_char(v_sum, 'FM999,999,999') || ' 已退回旅行钱包。'
    ), v_sum);
  end loop;
end $$;
