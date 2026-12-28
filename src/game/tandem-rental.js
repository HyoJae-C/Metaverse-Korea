// Seoul Forest's tandem bike rental (core/tandem-rental.js has the rules):
// renting at the booth in the forest's room, the meter on its chip, and the
// once-ever bonus for riding it with someone. The bike stays in the park: it
// goes back when you leave the room.
// Loaded by game/tandem-rental-near.js when you are in Seoul Forest.
import { won } from '../core/money.js';
import { t } from '../core/i18n.js';
import { BASE, BASE_MIN, PER_MIN, SEEN_EVERY, TOGETHER, owed, rentCost, saveRent } from '../core/tandem-rental.js';
import { did } from '../core/did.js';

const NEAR = 2.6; // m from in front of the booth's counter: the rent button
const BONUS_KEY = 'mk.tandemTogether'; // '1' once the bonus was paid (the wallet's op id makes it once on the server too)

// game: { booth() ({ x, z, ry } of the room I am in, or null), wallet,
// refreshWallet(), toast(m), sfx, chip (the meter's button), riding(),
// setRiding(kind), passengers() (how many ride with me), driverKind()
// (the vehicle I sit in: 2 a tandem) }.
export function createTandemRental(game) {
  let rent = null; // { start, seen } while I ride one
  const now = () => Date.now();
  let paidBonus = false;
  try { paidBonus = localStorage.getItem(BONUS_KEY) === '1'; } catch { /* storage blocked */ }

  function start() {
    if (game.riding()) return;
    if (!game.wallet.spend(BASE, { k: 'ledger.tandem' })) { game.toast(t('tandemRent.poor', { n: won(BASE) })); return; }
    const paid = game.wallet.lastOp;
    game.setRiding(2);
    if (game.riding() !== 2) { game.wallet.refund(BASE, paid, { k: 'ledger.tandem' }); game.refreshWallet(); return; } // (couldn't get on: money back)
    game.refreshWallet();
    game.sfx?.pop?.();
    rent = { start: now(), seen: now() };
    saveRent(rent);
    did('tandem');
    game.toast(t('tandemRent.rented', { min: BASE_MIN, n: won(PER_MIN) }));
  }
  // Back to the booth (wherever you are: it rides itself home): pay the rest.
  function finish(why) {
    if (!rent) return;
    const ms = now() - rent.start;
    const due = owed(ms);
    const k = Math.min(due, game.wallet.coins);
    if (k > 0) game.wallet.add(-k, { k: 'ledger.tandem' }, { kind: 'take', once: 'tandem:' + rent.start });
    rent = null;
    saveRent(null);
    if (game.riding() === 2) game.setRiding(0);
    game.refreshWallet();
    refreshChip();
    const total = rentCost(ms);
    const min = Math.max(1, Math.ceil(ms / 60000));
    game.toast(t(why === 'broke' ? 'tandemRent.broke' : 'tandemRent.returned', { min, n: won(total) }));
  }
  function refreshChip() {
    const chip = game.chip;
    if (!chip) return;
    chip.hidden = !rent;
    if (!rent) return;
    const ms = now() - rent.start, sec = Math.floor(ms / 1000);
    chip.textContent = `🚲🚲 ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${won(rentCost(ms))}`;
  }
  if (game.chip) game.chip.onclick = () => rent && game.toast(t('tandemRent.chip', { min: BASE_MIN, base: won(BASE), n: won(PER_MIN) }));

  function bonus() {
    if (paidBonus) return;
    paidBonus = true;
    try { localStorage.setItem(BONUS_KEY, '1'); } catch { /* storage blocked */ }
    game.wallet.add(TOGETHER, { k: 'ledger.together' }, { r: 'together', once: 'tandem:together' });
    game.refreshWallet();
    game.toast(t('tandemRent.together', { n: won(TOGETHER) }));
  }

  let chipT = 0;
  return {
    // Every frame, on the street too (leaving the forest gives the bike back).
    update(p, dt) {
      if (rent) {
        if (game.riding() !== 2 || !game.booth()) finish('off'); // got off: given back
        else if (owed(now() - rent.start) > game.wallet.coins) finish('broke'); // the meter reached what I have
        else if (now() - rent.seen >= SEEN_EVERY) { rent.seen = now(); saveRent(rent); }
        if (rent && game.passengers() > 0) bonus();
      } else if (!paidBonus && game.riding() === 3 && game.driverKind() === 2 && game.booth()) bonus(); // on the back seat
      if ((chipT -= dt) <= 0 || !rent !== game.chip?.hidden) { chipT = 0.5; refreshChip(); }
    },
    // The button at the counter.
    act(p) {
      const b = game.booth();
      if (!b || rent || game.riding() || Math.hypot(p.x - b.x - Math.sin(b.ry) * 2.2, p.z - b.z - Math.cos(b.ry) * 2.2) > NEAR) return null;
      return { key: 'tandem-rent', label: '🚲🚲 ' + t('tandemRent.rent', { n: won(BASE) }), run: start };
    },
    get renting() { return !!rent; },
  };
}
