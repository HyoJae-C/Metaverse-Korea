// The dalgona handcart beside Seongsu Square (core/dalgona-cart.js): an old
// man selling dalgona ppopgi, two kids already scratching at theirs (a place
// is never empty: Yozi). Walk up to it to play. The cart is downloaded when
// you come near, the game (ui/dalgona-ui.js) when you first play.
//
// No money can be won (Yozi: the browser decides who wins, so a win may not
// be worth coins): a whole shape is one more round and a candy to carry, and
// all five shapes are a hairpin, kept with the receipt of the rounds paid.
//
// game: { scene, collision, makeNpc(name, look), randomLook(), signLang(),
// night(), greet(npcs, p, lines), say(npc, line), local(names), wallet,
// inventory, receipts, sfx, lowSpec, handReady(), hold(item), wearPin(),
// won(), refreshItems(), toast(msg) }
import { CART_SPOT, CART_KIDS, CART_STAND, CART_SELLER_NAME, CART_PLAY, CART_HI, CART_BRAVO, cartPoint, cartFootprints } from '../core/dalgona-cart.js';
import { lazyPanel } from '../core/lazy-panel.js';
import { did } from '../core/did.js';
import { PEOPLE_K } from '../core/world-scale.js';

const BUILD_NEAR = 70, SHOW_NEAR = 110, STAFF_NEAR = 40; // metres
const PLAY_NEAR = PEOPLE_K === 1 ? 1.9 : 1.2;

export function createDalgonaCart(game) {
  let built = null, loading = false, shown = false, lang;
  for (const p of cartFootprints()) game.collision.add([{ p, low: true }]);
  const stand = cartPoint(CART_STAND.x, CART_STAND.z);

  const ui = lazyPanel(async () => {
    const [{ DalgonaUI }, { DALGONA_TEXT }, { createTab, PRICE, PIN }] = await Promise.all([import('../ui/dalgona-ui.js'), import('../ui/dalgona-text.js'), import('../core/dalgona.js')]);
    const root = document.createElement('div');
    root.hidden = true;
    document.body.append(root);
    const tab = createTab();
    const note = { name: CART_SELLER_NAME };
    return new DalgonaUI({
      root, tab, sfx: game.sfx, lowSpec: game.lowSpec,
      pay: (n) => {
        if (game.wallet.spend(n, note)) { tab.paid(game.wallet.lastOp); return true; }
        if (!game.wallet.justDeclined) made().tell(game.local(DALGONA_TEXT.poor).replace('{n}', n.toLocaleString('en-US')), true);
        return false;
      },
      onWin: () => {
        game.won();
        did('folk');
        if (built) game.say(built.seller, CART_BRAVO);
        if (!tab.all || game.inventory.has(PIN)) return false;
        game.inventory.add(PIN);
        game.receipts.record(PIN, PRICE, tab.op, note);
        game.refreshItems();
        return true;
      },
      onTake: (shape) => {
        if (!game.handReady()) return false;
        game.hold({ kind: 'food', sips: 3, snack: 'dalgona-' + shape, name: `Dalgona (${DALGONA_TEXT[shape].en})` });
        return true;
      },
      onWear: () => game.wearPin(PIN),
    });
  });
  const made = () => ui;

  function build(m) {
    const b = m.buildDalgonaCart();
    b.group.scale.setScalar(PEOPLE_K);
    b.group.position.set(CART_SPOT.x, 0, CART_SPOT.z);
    b.group.rotation.y = CART_SPOT.ry;
    game.scene.add(b.group);
    const person = (name, look, at, ry, y = 0) => {
      const n = game.makeNpc(name, look), q = cartPoint(at.x, at.z);
      n.ch.root.position.set(q.x, y, q.z);
      n.ch.root.rotation.y = CART_SPOT.ry + ry;
      n.ch.root.visible = false;
      n.tag.style.display = 'none';
      if (!name) n.tag.style.visibility = 'hidden';
      game.scene.add(n.ch.root);
      return n;
    };
    const seller = person('🍯 ' + game.local(CART_SELLER_NAME), { ...game.randomLook(), model: 'basic', skirt: null, hair: 'ash', dye: 'silver', hairStyle: 'short', head: 'bucket-cream' }, b.seller, 0);
    const kids = CART_KIDS.map((k, i) => {
      const n = person('', { ...game.randomLook(), head: i ? 'cap-red' : null, hair: 'black' }, k, k.ry, 0.1 * PEOPLE_K);
      n.ch.root.takeSize?.(); n.ch.root.scale.multiplyScalar(0.8); // (children: after the street has given its size)
      n.ch.activity?.('matsit');
      return n;
    });
    built = { b, seller, kids };
  }

  // Each frame on the street.
  function update(dt, p) {
    const d = Math.hypot(p.x - CART_SPOT.x, p.z - CART_SPOT.z);
    if (!built) {
      if (d < BUILD_NEAR && !loading) {
        loading = true;
        import('../core/dalgona-cart-model.js').then(build).catch(() => { loading = false; }); // (offline: try again later)
      }
      return;
    }
    shown = d < SHOW_NEAR;
    built.b.group.visible = shown;
    const people = shown && d < STAFF_NEAR;
    for (const n of [built.seller, ...built.kids]) {
      n.ch.root.visible = people;
      if (people) n.ch.animate(dt, 0, n !== built.seller); else n.tag.style.display = 'none';
    }
    if (!shown) return;
    if (game.signLang() !== lang) { lang = game.signLang(); built.b.setSignLang(lang); }
    built.b.setNight(game.night());
    if (people) game.greet([built.seller], p, CART_HI);
  }

  const near = (p) => !!built && shown && Math.hypot(p.x - stand.x, p.z - stand.z) < PLAY_NEAR;
  const act = (p) => (near(p) ? { key: 'dalgona', label: '🍯 ' + game.local(CART_PLAY), run: () => ui.show() } : null);
  // Name tags and bubbles (main.js placeLabels).
  const staffNear = () => (built?.seller.ch.root.visible ? [built.seller, ...built.kids] : []);
  const state = () => ({ built: !!built, shown, open: ui.open, stand }); // (for the tests and ?debug)
  return { update, act, staffNear, state, ui };
}
