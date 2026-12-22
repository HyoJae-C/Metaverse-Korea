-- 144 (run on the server 2026-12-16 as "142", before 142_report_posts.sql took that number):
-- Seoul's First Steps pay outside the day's 1,000,000 total (Yozi 2026-12-16).
-- Run once, after 141_first_steps_pay.sql. Safe to run again.
--
-- 141 gave the first steps their own rule, but every earning still shared
-- wallet_settings.earn_day_max (1,000,000 a Korean day): two players who did
-- over twenty first steps in a day were paid 16,350 of 230,000 for the last
-- seven. A first step pays once per account, so what the cap cut was lost.
--
-- reward_rules.over_day: a reward that is neither counted in the day's total
-- nor cut by it (its own op_max, day_max and day_n still hold). Only 'first'
-- has it. wallet_apply is 086's with those three lines changed.

alter table public.reward_rules add column if not exists over_day boolean not null default false;
update public.reward_rules set over_day = true where r = 'first';

create or replace function public.wallet_apply(p_ops jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  w public.wallets;
  v_free boolean;
  v_today bigint;
  op jsonb;
  v_id uuid;
  v_ref uuid;
  v_k text;
  v_asked bigint; -- 086: bigint (an operator's code can be over 2.1 billion)
  v_n bigint;
  v_st text;
  v_orig int;
  v_back int;
  v_sold boolean;
  v_row public.coin_ledger;
  v_r text;
  v_rule public.reward_rules;
  v_rsum bigint;
  v_rcnt int;
  v_changed boolean := false;
  v_out jsonb := '[]'::jsonb;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if jsonb_typeof(p_ops) is distinct from 'array' or jsonb_array_length(p_ops) > 50 then
    return jsonb_build_object('status', 'bad');
  end if;
  select * into s from public.wallet_settings where id = 1;
  select * into w from public.wallets where user_id = uid for update;
  if not found then return jsonb_build_object('status', 'open'); end if;
  v_free := exists (select 1 from public.operators o where o.user_id = uid);
  select coalesce(sum(l.n), 0) into v_today from public.coin_ledger l
    where l.user_id = uid and l.kind = 'earn' and l.at >= public.kst_day_start()
      -- 142: a reward outside the day's total (over_day) isn't counted in it
      and not exists (select 1 from public.reward_rules x where x.over_day and x.r = l.r);

  for op in select value from jsonb_array_elements(p_ops) loop
    begin
      v_id := (op ->> 'id')::uuid;
    exception when others then
      v_out := v_out || jsonb_build_array(jsonb_build_object('id', op ->> 'id', 'n', 0, 'status', 'bad'));
      continue;
    end;
    if v_id is null then continue; end if;

    -- Sent before (a retry): report what happened then, move nothing.
    select * into v_row from public.coin_ledger where user_id = uid and op_id = v_id;
    if found then
      v_out := v_out || jsonb_build_array(jsonb_build_object('id', v_id, 'n', v_row.n, 'status', v_row.status));
      continue;
    end if;

    v_k := coalesce(op ->> 'k', '');
    v_asked := 0;
    v_ref := null;
    begin
      -- 086: an operator's earning has no 1,000,000 top (up to 100 billion),
      -- and a payment over 1,000,000 is charged in full (it was cut to
      -- 1,000,000: a ₩1,800,000 parrot cost ₩1,000,000).
      v_asked := least(greatest(round((op ->> 'n')::numeric), -100000000000),
                       case when v_free and v_k = 'earn' then 100000000000 else 1000000 end)::bigint;
    exception when others then
      v_asked := 0;
    end;
    v_n := 0;
    v_st := 'ok';
    v_r := null;

    if v_k = 'spend' and v_asked < 0 then
      if w.coins >= -v_asked then v_n := v_asked; else v_st := 'poor'; end if;
    elsif v_k = 'take' and v_asked < 0 then
      v_n := -least(-v_asked, w.coins)::int;
    elsif v_k = 'refund' and v_asked > 0 then
      begin v_ref := (op ->> 'ref')::uuid; exception when others then v_ref := null; end;
      v_orig := null;
      select l.n into v_orig from public.coin_ledger l
        where l.user_id = uid and l.op_id = v_ref and l.n < 0 and l.at > now() - interval '1 day'
          and not exists (select 1 from public.gift_binds g where g.op = v_ref and g.giver = uid);
      if v_orig is null then
        v_st := 'noref';
      else
        select coalesce(sum(l.n), 0) into v_back from public.coin_ledger l
          where l.user_id = uid and l.ref = v_ref and l.kind in ('refund', 'resell');
        v_n := greatest(0, least(v_asked, -v_orig - v_back));
        if v_n < v_asked then v_st := 'cap'; end if;
      end if;
    elsif v_k = 'resell' and v_asked > 0 then
      -- Selling something back: the purchase it comes from is on the ledger.
      begin v_ref := (op ->> 'ref')::uuid; exception when others then v_ref := null; end;
      if v_ref is null and coalesce(op ->> 'bn', '') <> '' then
        -- Bought before receipts kept the purchase's id: the oldest purchase
        -- with that note and price that hasn't been sold back yet.
        begin
          select l.op_id into v_ref from public.coin_ledger l
            where l.user_id = uid and l.kind = 'spend' and l.status = 'ok'
              and l.note = left(op ->> 'bn', 80) and l.n = -abs(round((op ->> 'paid')::numeric))::int
              and not exists (select 1 from public.coin_ledger r
                              where r.user_id = uid and r.ref = l.op_id and r.kind = 'resell')
            order by l.at limit 1;
        exception when others then v_ref := null;
        end;
      end if;
      v_orig := null;
      if v_ref is not null then v_orig := public.buy_line(uid, v_ref); end if;
      if v_orig is null then
        v_st := 'noref';
      else
        select exists (select 1 from public.coin_ledger r
                       where r.user_id = uid and r.ref = v_ref and r.kind = 'resell') into v_sold;
        if v_sold then
          v_st := 'sold';
        else
          v_back := public.buy_back(uid, v_ref);
          v_n := greatest(0, least(v_asked, floor((-v_orig - v_back) * s.resell_pct / 100.0)))::int;
          if v_n < v_asked then v_st := 'cap'; end if;
        end if;
      end if;
    elsif v_k = 'earn' and v_asked > 0 then
      -- Which reward it is: each pays up to its own limits (reward_rules).
      -- A game that names none: 'old'. A name the server doesn't know: 'bad'.
      v_r := left(coalesce(nullif(op ->> 'r', ''), 'old'), 16);
      if v_free then
        v_n := v_asked;
      else
        select * into v_rule from public.reward_rules where r = v_r;
        if not found then
          v_st := 'bad';
        elsif exists (select 1 from public.reward_once_ids o where o.r = v_r)
              and not exists (select 1 from public.reward_once_ids o where o.r = v_r and o.op_id = v_id) then
          -- A reward paid once per real thing (a stamp, a course): only the
          -- op ids the game really sends (075). A made-up id gets nothing.
          v_st := 'bad';
        else
          select coalesce(sum(l.n), 0), count(*) into v_rsum, v_rcnt from public.coin_ledger l
            where l.user_id = uid and l.kind = 'earn' and l.r = v_r and l.n > 0
              and l.at >= public.kst_day_start();
          if v_rcnt >= v_rule.day_n then
            v_st := 'cap';
          else
            v_n := greatest(0, least(v_asked, v_rule.op_max, s.earn_op_max,
                                     v_rule.day_max - v_rsum,
                                     case when v_rule.over_day then v_rule.day_max else s.earn_day_max - v_today end))::int;
            if v_n < v_asked then v_st := 'cap'; end if;
            if not v_rule.over_day then v_today := v_today + v_n; end if;
          end if;
        end if;
      end if;
    else
      v_st := 'bad';
    end if;

    w.coins := w.coins + v_n;
    if v_n <> 0 then v_changed := true; end if;
    insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, ref, bal, r)
      values (uid, v_id, left(v_k, 12), v_asked, v_n, v_st, left(op ->> 'note', 80), v_ref, w.coins, v_r);
    v_out := v_out || jsonb_build_array(jsonb_build_object('id', v_id, 'n', v_n, 'status', v_st));
  end loop;

  if v_changed then
    update public.wallets set coins = w.coins, ver = ver + 1, updated_at = now()
      where user_id = uid returning * into w;
  end if;
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'results', v_out);
end $$;
revoke all on function public.wallet_apply(jsonb) from public, anon;
grant execute on function public.wallet_apply(jsonb) to authenticated;
