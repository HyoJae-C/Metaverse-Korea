// Waits for you to go into Seoul Forest, then loads its tandem bike rental
// (game/tandem-rental.js: renting and the meter; the booth is the room's).
// A rental left behind when the page closed is settled here at the start,
// wherever you are: what the meter showed when you were last seen riding.
// Small on purpose: this is in the first download, the rental is not.
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { leftOwed, loadRent, saveRent } from '../core/tandem-rental.js';

// game: what createTandemRental needs (see game/tandem-rental.js), with
// `ready` a promise that resolves once the wallet has asked the server.
export function createTandemRentalNear(game) {
  let rental = null, loading = null;
  const load = () => (loading ||= import('./tandem-rental.js')
    .then(({ createTandemRental }) => (rental = createTandemRental(game)))
    .catch((e) => { loading = null; console.warn('tandem rental', e); return null; }));
  const left = loadRent();
  if (left) Promise.resolve(game.ready).then(() => {
    const due = leftOwed(left);
    const k = Math.min(due, game.wallet.coins);
    if (k > 0) game.wallet.add(-k, { k: 'ledger.tandem' }, { kind: 'take', once: 'tandem:' + left.start });
    saveRent(null);
    game.refreshWallet();
    game.toast(t('tandemRent.settled', { n: won(k) }));
  }).catch(() => {});
  return {
    // Every frame (on the street too: the bike goes back when you leave).
    update(p, dt) {
      if (rental) rental.update(p, dt);
      else if (!loading && game.booth()) load();
    },
    act: (p) => rental?.act(p) || null,
  };
}
