// The claw shops' two machines (ui/claw3d-ui.js, ui/count-ui.js) in the game:
// paying from the wallet and keeping what you win.
//
// Every prize keeps a receipt with the round's ledger id (Yozi 2026-11-11:
// every way to get items leaves a record). The browser decides who won, so a
// plushie can't be sold or traded for money (core/used-furniture.js takes
// furniture and lamps only): cheating gets nothing but a plushie.
import { Claw3dUI, CLAW_TEXT } from '../ui/claw3d-ui.js';
import { CountUI } from '../ui/count-ui.js';
import { CLAW_KINDS } from '../core/claw-kinds.js';
import { giantOf } from '../core/plushies.js';
import { dayKey } from '../core/daily.js';
import { getLanguage, localName } from '../core/i18n.js';

const RARE_SHOP = 'gotcha-claw'; // the haechi is only in this shop's machines
const GIANT = 'mk.giantDay'; // the day the last giant was won: one a day (a phone's stopwatch would win every round)

export function createClawRoom({ wallet, inventory, receipts, sfx, lowSpec, store, onWin, now = () => new Date() }) {
  let ui = null;
  const root = document.createElement('div');
  root.hidden = true;
  document.body.append(root);
  const read = () => { try { return localStorage.getItem(GIANT); } catch { return null; } };
  const machine = (count) => {
    let op = null;
    const keep = (kind) => {
      const id = count ? giantOf(kind) : kind;
      if (count) try { localStorage.setItem(GIANT, dayKey(now())); } catch { /* storage blocked */ }
      if (inventory.addCopy(id)) receipts.recordCopy(id, made.cost, op, { name: store()?.name });
      onWin?.(id);
    };
    const made = new (count ? CountUI : Claw3dUI)({
      root, sfx, lowSpec, onWin: keep,
      rare: store()?.id === RARE_SHOP,
      sold: () => read() === dayKey(now()),
      have: () => Object.fromEntries(Object.keys(CLAW_KINDS).map((k) => [k, inventory.count(count ? giantOf(k) : k)]).filter(([, n]) => n)),
      onClose: () => { ui = null; },
      pay: (n) => {
        if (wallet.spend(n)) { op = wallet.lastOp; return true; }
        if (!wallet.justDeclined) made.tell(localName(CLAW_TEXT.poor, getLanguage()).replace('{n}', n.toLocaleString('en-US')));
        return false;
      },
    });
    made.pocket = true;
    return made;
  };
  return {
    get open() { return !!ui; },
    get ui() { return ui; },
    show(count = false) { if (ui) return; document.activeElement?.blur?.(); ui = machine(count); ui.show(); },
    close() { ui?.close(); },
  };
}
