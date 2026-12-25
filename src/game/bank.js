// Seoul Bank (서울은행): talk to the teller to send won to another player.
// The server moves the money (supabase/028_bank.sql) and decides who may:
// operators only for now, so everyone else hears "coming soon". Once open,
// 077_bank_rules.sql holds side accounts back (7 days + 35 missions,
// 1,000,000 kept, 250,000 a day, friends only). Savings are open to
// everyone (082_bank_deposits.sql): a savings account paid every Monday on
// the week's lowest amount, and term deposits of 2, 4, 12 or 24 weeks or a year.
import { checkSend, parseAmount, sendCap } from '../core/bank.js';
import { localName, getLanguage } from '../core/i18n.js';
import { newOpId } from '../core/wallet.js';
import { won } from '../core/money.js';
import { did } from '../core/did.js';

// The teller's name and the walk-up button: shown before the window's code
// (ui/bank-ui.js, with every message) is loaded on first use.
export const BANK_LABEL = {
  teller: { en: 'Teller', ko: '창구 직원', ja: '窓口係', zh: '柜员', es: 'Cajero', ar: 'موظف الشباك', vi: 'Giao dịch viên', fr: 'Guichetier', pt: "Caixa", th: 'พนักงานเคาน์เตอร์', id: 'Teller' },
  open: { en: 'Talk to the teller', ko: '창구 직원과 이야기하기', ja: '窓口係と話す', zh: '和柜员说话', es: 'Hablar con el cajero', ar: 'تحدث إلى موظف الشباك', vi: 'Nói chuyện với giao dịch viên', fr: 'Parler au guichetier', pt: "Falar com o caixa", th: 'คุยกับพนักงานเคาน์เตอร์', id: 'Bicara dengan teller' },
};

export function createBank(game) {
  const { cloud, shop, refreshWallet } = game;
  // The window and its words load the first time they're needed (the bank is
  // indoors, so it stays out of the first download).
  let ui = null;
  let K = null; // ui/bank-ui.js
  const kit = () => import('../ui/bank-ui.js').then((m) => { K = m; ui ||= new m.BankUI(); return m; });
  const L = (o) => localName(o, getLanguage());
  let asking = 0;
  const bankName = () => localName(game.interior?.store?.name, getLanguage()) || '🏦';
  const inBank = () => game.interior?.store?.workshop === 'bank';

  async function openBank() {
    const my = ++asking;
    await kit();
    if (my !== asking) return;
    ui.asking(bankName());
    const [st, sv] = await Promise.all([cloud.bankStatus(), cloud.savingsStatus?.() ?? null]);
    if (my !== asking || !ui.open || !inBank()) return;
    await game.wallet.flush?.(); // so the balance shown is the server's
    if (my !== asking || !ui.open) return;
    // Savings offered (078): choose send or savings. Otherwise straight to sending.
    if (!sv) { sendWindow(st); return; }
    if (sv.got) shop.toast(K.fmt(L(K.BANK_TEXT.interest), { n: won(sv.got) })); // interest since I last asked
    menu(sv, st);
  }

  function menu(sv, st) {
    ui.menu(bankName(), {
      coins: game.wallet.coins, saved: sv.amount, locked: sv.deposits.reduce((a, d) => a + d.n, 0),
      onSend: () => sendWindow(st), onSave: () => saveWindow(sv, st),
      onDeposit: sv.rates.length ? () => depositWindow(sv, st) : null, // (082 run on the server)
    });
  }

  // After a move inside the bank: ask again (what's locked, what it pays).
  async function refresh(sv) {
    const now = await cloud.savingsStatus();
    if (now) Object.assign(sv, now, { got: 0 });
    return sv;
  }

  // Term deposits (082_bank_deposits.sql): money moves between the savings
  // account and a deposit, never the wallet.
  function depositWindow(sv, st) {
    ui.deposits(bankName(), {
      sv,
      onBack: () => menu(sv, st),
      onOpen: async (weeks, amountText) => {
        const n = parseAmount(amountText);
        if (!(n > 0)) return K.whyText('typeAmount');
        if (n < sv.min) return K.whyText('depMin', { min: sv.min });
        if (n > sv.amount) return K.whyText('short');
        const r = await cloud.depositOpen({ op: newOpId(), weeks, n });
        if (r.status === 'amount') return K.whyText('depMin', { min: r.min ?? sv.min });
        if (r.status !== 'ok') return K.whyText(r.status);
        const rate = sv.rates.find(([w]) => w === weeks)?.[1] || 0;
        game.sfx?.pop?.();
        did('deposit');
        shop.toast(K.fmt(L(K.BANK_TEXT.depOk), { n: won(n), term: K.termText(weeks), i: won(K.depositInterest(n, rate, weeks)) }));
        depositWindow(await refresh(sv), st);
        return '';
      },
      onBreak: async (id) => {
        const d = sv.deposits.find((x) => x.id === id);
        const r = await cloud.depositBreak(id);
        if (r.status !== 'ok') return K.whyText(r.status);
        if (d) shop.toast(K.fmt(L(K.BANK_TEXT.depBack), { n: won(d.n) }));
        depositWindow(await refresh(sv), st);
        return '';
      },
    });
  }

  // Savings: put in / take out (078_savings.sql). Not a payment, so no
  // "spend?" question: the money stays the player's.
  function saveWindow(sv, st) {
    ui.savings(bankName(), {
      coins: game.wallet.coins, sv,
      onBack: () => menu(sv, st),
      onMove: async (sign, amountText) => {
        const n = parseAmount(amountText);
        if (!(n > 0)) return K.whyText('typeAmount');
        if (sign > 0 && n > game.wallet.coins) return K.whyText('poor');
        if (sign > 0 && sv.cap > 0 && sv.amount + n > sv.cap) return K.whyText('full', { cap: sv.cap }); // (cap 0: none, 082)
        if (sign < 0 && n > sv.amount) return K.whyText('short');
        const r = await cloud.savingsMove({ op: newOpId(), n: sign * n });
        if (r.status !== 'ok') return K.whyText(r.status, { cap: sv.cap });
        if (sign > 0) { game.wallet.charged(n, r, { k: 'ledger.saveIn' }); did('deposit'); } // ("put money in the bank" favours: the account counts, not only a term deposit)
        else game.wallet.credited(n, r, { k: 'ledger.saveOut' });
        sv.amount = Math.max(0, Math.round(Number(r.amount) || 0));
        await refresh(sv); // (next Monday's interest: on the week's lowest amount, the server's)
        refreshWallet();
        game.sfx?.pop?.();
        shop.toast(K.fmt(L(K.BANK_TEXT.savedOk), { n: won(sv.amount) }));
        saveWindow(sv, st);
        return '';
      },
    });
  }

  function sendWindow(st) {
    if (!st.open) { ui.soon(bankName()); return; }
    if (st.ready === false) { ui.notYet(bankName(), st); return; } // 077: 7 days + 35 missions
    ui.form({
      bank: bankName(), coins: game.wallet.coins, min: st.min, max: st.max,
      keep: st.keep, left: st.left, friendsOnly: st.friendsOnly, op: st.op,
      people: game.peopleHere(),
      onSend: async ({ to, amountText, memo }) => {
        const n = parseAmount(amountText);
        const name = String(to).trim();
        const balance = game.wallet.coins;
        const why = checkSend({ to: name, n, balance, min: st.min, max: st.max, me: game.nickname, keep: st.keep, left: st.left });
        const ctx = { ...st, cap: sendCap({ balance, max: st.max, keep: st.keep, left: st.left }) };
        if (why) return K.whyText(why, ctx);
        // Asked like any payment (it goes to the server, not wallet.spend()).
        // A no keeps the form open (a blank, non-empty answer).
        if (game.wallet.askSpend && !game.wallet.askSpend(n, { k: 'ledger.bankOut', v: { name } })) return ' ';
        const r = await cloud.bankSend({ op: newOpId(), to: name, n, memo });
        if (r.status !== 'ok') return K.whyText(r.status, ctx);
        if (st.left != null) st.left = Math.max(0, st.left - n);
        const shown = r.name || name;
        game.wallet.charged(n, r, { k: 'ledger.bankOut', v: { name: shown } });
        refreshWallet();
        game.sfx?.pop?.();
        shop.toast(K.fmt(L(K.BANK_TEXT.sent), { name: shown, n: won(n) }));
        return '';
      },
    });
  }

  // Money other players sent me: on start, every few minutes, and whenever
  // I walk into a bank.
  async function checkNews() {
    if (!game.wallet.server || document.hidden) return;
    const r = await cloud.bankNews();
    if (!r?.items.length) return;
    await kit();
    r.items.forEach((it, i) => {
      game.wallet.credited(it.n, r, { k: 'ledger.bankIn', v: { name: it.name || '?' } });
      setTimeout(() => shop.toast(K.fmt(L(K.BANK_TEXT.got), { name: it.name || '?', n: won(it.n), memo: K.memoText(it.memo) })), 800 + i * 3500);
    });
    refreshWallet();
  }

  // Leaving the bank closes the window.
  setInterval(() => { if (ui?.open && !inBank()) ui.close(); }, 1000);

  return {
    openBank, checkNews,
    get bankUi() { return ui || { open: false }; },
    tellerLabel: () => '🏦 ' + L(BANK_LABEL.teller), actionLabel: () => '🏦 ' + L(BANK_LABEL.open),
  };
}
