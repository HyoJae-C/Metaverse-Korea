-- 086: no limits for operators on the coin code and on bank transfers
-- (Yozi 2026-12-02). Run once, after 077_bank_rules.sql and
-- 075_real_stamps_only.sql: Supabase -> SQL Editor -> New query -> paste ->
-- Run. Safe to run again.
--
--   * wallet_apply (075's): an operator's earning (the chat coin code) is no
--     longer cut to 1,000,000 per use; up to 100,000,000,000. Everyone else
--     is unchanged (1,000,000 per op, then reward_rules).
--   * wallet_apply, for everyone: a payment over 1,000,000 was charged only
--     1,000,000 (the same cut); now the full price. Still never more than
--     the balance ('poor').
--   * bank_send (077's): one transfer's top (bank_max, 250,000) doesn't apply
--     to operators. The other rules (7 days / 35 missions, keep 1,000,000,
--     250,000 a day, friends only) already skipped operators (077).
--   * bank_status (077's): 'max' for an operator is their balance.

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
    where l.user_id = uid and l.kind = 'earn' and l.at >= public.kst_day_start();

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
                                     v_rule.day_max - v_rsum, s.earn_day_max - v_today))::int;
            if v_n < v_asked then v_st := 'cap'; end if;
            v_today := v_today + v_n;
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

create or replace function public.bank_send(p_op uuid, p_to text, p_n bigint, p_memo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  k text := public.name_key(p_to);
  v_to uuid;
  v_name text;
  v_memo text := case when p_memo in ('thanks', 'food', 'coffee', 'birthday', 'payback', 'trip') then p_memo else 'thanks' end;
  v_op boolean;
  w public.wallets;
  w2 public.wallets;
  v_old public.bank_transfers;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  if p_op is null then return jsonb_build_object('status', 'bad'); end if;
  select * into s from public.wallet_settings where id = 1;
  v_op := exists (select 1 from public.operators o where o.user_id = uid);
  if not (coalesce(s.bank_open, false) or v_op) then
    return jsonb_build_object('status', 'closed');
  end if;

  -- Sent before (a retry): report it again, move nothing.
  select * into v_old from public.bank_transfers where id = p_op;
  if found then
    if v_old.from_user <> uid then return jsonb_build_object('status', 'bad'); end if;
    select * into w from public.wallets where user_id = uid;
    select p.name into v_name from public.player_names p where p.user_id = v_old.to_user;
    return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'name', coalesce(v_name, ''), 'n', v_old.n);
  end if;

  if p_n is null or p_n < s.bank_min or (p_n > s.bank_max and not v_op) then -- 086: no top for operators
    return jsonb_build_object('status', 'amount'); end if;
  if not v_op and not public.gift_ready(uid) then return jsonb_build_object('status', 'young'); end if; -- 077
  if k = '' or char_length(k) > 16 then return jsonb_build_object('status', 'nobody'); end if;
  select p.user_id, p.name into v_to, v_name from public.player_names p where p.name_key = k;
  if v_to is null then return jsonb_build_object('status', 'nobody'); end if;
  if v_to = uid then return jsonb_build_object('status', 'self'); end if;
  if not v_op and s.bank_friends_only and not public.are_friends(uid, v_to) then
    return jsonb_build_object('status', 'notfriend'); -- 077
  end if;

  -- Lock both wallets, always in the same order (two people sending to each
  -- other at once can't wait on each other forever). The sender's lock also
  -- keeps two sends at once from both fitting under today's limit.
  perform 1 from public.wallets where user_id in (uid, v_to) order by user_id for update;
  select * into w from public.wallets where user_id = uid;
  if not found then return jsonb_build_object('status', 'open'); end if;
  select * into w2 from public.wallets where user_id = v_to;
  if not found then return jsonb_build_object('status', 'nowallet'); end if;
  if w.coins < p_n then return jsonb_build_object('status', 'poor', 'coins', w.coins, 'ver', w.ver); end if;
  if not v_op then -- 077
    if s.bank_keep > 0 and w.coins - p_n < s.bank_keep then
      return jsonb_build_object('status', 'keep', 'coins', w.coins, 'ver', w.ver);
    end if;
    if s.bank_day_max > 0 and public.bank_sent_today(uid) + p_n > s.bank_day_max then
      return jsonb_build_object('status', 'daylimit', 'coins', w.coins, 'ver', w.ver);
    end if;
  end if;

  update public.wallets set coins = coins - p_n, ver = ver + 1, updated_at = now()
    where user_id = uid returning * into w;
  update public.wallets set coins = coins + p_n, ver = ver + 1, updated_at = now()
    where user_id = v_to returning * into w2;
  insert into public.bank_transfers (id, from_user, to_user, n, memo) values (p_op, uid, v_to, p_n, v_memo);
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
    values (uid, p_op, 'bank_out', -p_n, -p_n, 'ok', left('bank to ' || v_name, 80), w.coins, 'bank');
  insert into public.coin_ledger (user_id, op_id, kind, asked, n, status, note, bal, r)
    values (v_to, p_op, 'bank_in', p_n, p_n, 'ok', 'bank transfer', w2.coins, 'bank');
  return jsonb_build_object('status', 'ok', 'coins', w.coins, 'ver', w.ver, 'name', v_name, 'n', p_n);
exception when unique_violation then
  return jsonb_build_object('status', 'bad'); -- the same op id at the same moment
end $$;
revoke all on function public.bank_send(uuid, text, bigint, text) from public, anon;
grant execute on function public.bank_send(uuid, text, bigint, text) to authenticated;

create or replace function public.bank_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.wallet_settings;
  v_op boolean;
  v_created timestamptz;
begin
  if uid is null then return jsonb_build_object('status', 'signin'); end if;
  select * into s from public.wallet_settings where id = 1;
  v_op := exists (select 1 from public.operators o where o.user_id = uid);
  select u.created_at into v_created from auth.users u where u.id = uid;
  return jsonb_build_object('status', 'ok',
    'open', coalesce(s.bank_open, false) or v_op,
    'min', s.bank_min, 'op', v_op,
    -- 086: no top for operators (the form's top is then their balance).
    'max', case when v_op then greatest(s.bank_min, coalesce((select w.coins from public.wallets w where w.user_id = uid), 0)) else s.bank_max end,
    'ready', public.gift_ready(uid),
    'days', floor(extract(epoch from now() - v_created) / 86400)::int,
    'missions', public.mission_count(uid),
    'min_days', s.gift_min_days, 'min_missions', s.gift_min_missions,
    'keep', case when v_op then 0 else s.bank_keep end,
    'day_max', case when v_op then 0 else s.bank_day_max end,
    'left', case when v_op or s.bank_day_max <= 0 then null
                 else greatest(0, s.bank_day_max - public.bank_sent_today(uid)) end,
    'friends_only', s.bank_friends_only and not v_op);
end $$;
revoke all on function public.bank_status() from public, anon;
grant execute on function public.bank_status() to authenticated;

-- Check (as an operator): select public.bank_status();  -- max = your balance
