// Scrap collecting (고물 줍기; core/scrap.js has the rules, core/
// scrap-till.js the keeper): the piles put out beside buildings, picking
// one up, the handcart behind you while you carry a load, and the scrap
// yard's panel. Loaded by game/scrap-near.js once you are out on a street.
//
// Drawn with two draw calls for every pile in sight (one instanced mesh of
// boxes) and two for the cart.
import * as THREE from 'three';
import { mergeStatic } from '../core/merge-static.js';
import { lazyPanel } from '../core/lazy-panel.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { districtAt } from '../core/districts.js';
import { SCRAP, SCRAP_DISTRICTS, SCRAP_ITEMS, bagCount, bagWorth, scrapById, scrapCap, scrapSpots, spotOut, windowNo } from '../core/scrap.js';
import { LocalScrap, SupabaseScrap, newRequestId } from '../core/scrap-till.js';

const MAX_PILES = 28; // drawn at once (the nearest)
const PER = 4; // boxes in a pile
const ASK_EVERY = 300e3; // ms: ask the keeper again (another device may have collected)
const DOOR_CLEAR = 4.5; // m kept free round a shop's door
// A pile's boxes: [x, y, z, sx, sy, sz, colour] in its own metres (the wall
// behind it at -z). Three looks; the spot picks one.
const LOOKS = [
  [[0, 0.14, 0, 0.62, 0.28, 0.46, '#b98d5e'], [0.04, 0.4, 0.02, 0.5, 0.24, 0.4, '#c79c6c'], [-0.42, 0.2, 0.05, 0.26, 0.4, 0.26, '#5f8f6a'], [0.44, 0.1, 0.12, 0.3, 0.2, 0.3, '#8b8f96']], // flattened boxes, a crate of bottles
  [[0, 0.19, 0, 0.5, 0.38, 0.5, '#4f6f9a'], [0.02, 0.44, 0, 0.42, 0.12, 0.42, '#9aa3ad'], [-0.44, 0.13, 0.08, 0.34, 0.26, 0.3, '#b98d5e'], [0.42, 0.16, 0.06, 0.24, 0.32, 0.24, '#7a5a40']], // a tub of iron, a box
  [[0, 0.2, 0, 0.56, 0.4, 0.44, '#d9d2c4'], [0, 0.46, 0, 0.36, 0.14, 0.3, '#c7bfae'], [0.46, 0.12, 0.1, 0.32, 0.24, 0.3, '#b98d5e'], [-0.44, 0.1, 0.1, 0.3, 0.2, 0.26, '#6f9a8a']], // a tied bundle of clothes, tins
];
const RARE = new Set(['wire', 'radio', 'fan']);

// The handcart (리어카), in its own metres: you stand at +z, pulling.
function makeCart() {
  const g = new THREE.Group();
  const mats = {};
  const m = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const box = (sx, sy, sz, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m(c)); b.position.set(x, y, z); g.add(b); return b; };
  const STEEL = '#59616b', WOOD = '#9a7450';
  box(0.9, 0.05, 1.3, 0, 0.42, 0, WOOD); // the bed
  for (const s of [-1, 1]) box(0.04, 0.26, 1.3, s * 0.45, 0.56, 0, STEEL); // its sides
  box(0.9, 0.26, 0.04, 0, 0.56, -0.65, STEEL);
  for (const s of [-1, 1]) { // the wheels and the shafts you hold
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 14), m('#2b2d31'));
    w.rotation.z = Math.PI / 2; w.position.set(s * 0.52, 0.3, -0.1); g.add(w);
    box(0.04, 0.04, 0.95, s * 0.4, 0.62, 1.1, STEEL);
  }
  box(0.84, 0.04, 0.04, 0, 0.62, 1.56, STEEL); // the bar across
  box(0.05, 0.4, 0.05, 0, 0.2, 0.55, STEEL); // the leg it rests on
  mergeStatic(g);
  return g;
}

// game: { scene, collision, buildings, boxes (districtBoxes), doors: () =>
// [{ x, z }], groundY(x, z), root (the panel's element), cloud, wallet,
// refreshWallet(), toast(m), sfx, me, mode(), riding() }.
export function createScrap(game) {
  // ---------- The spots (once: the map does not change) ----------
  const doors = game.doors();
  const allowed = new Set(SCRAP_DISTRICTS);
  const spots = scrapSpots(game.buildings, (x, z, nx, nz) => allowed.has(districtAt(game.boxes, x, z, 0))
    && !game.collision.blocked(x, z, 0.4) && !game.collision.blocked(x + nx * 1.4, z + nz * 1.4, 0.4)
    && !doors.some((d) => Math.hypot(d.x - x, d.z - z) < DOOR_CLEAR));
  spots.forEach((s, i) => { s.look = i % LOOKS.length; });

  // ---------- What is drawn ----------
  const group = new THREE.Group();
  group.name = 'scrap';
  const piles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), MAX_PILES * PER);
  piles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  piles.frustumCulled = false;
  piles.count = 0;
  group.add(piles);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
  // The cart's load: up to eight boxes, shown by how full it is. Mine and
  // everyone else's share the cart's and the boxes' geometry.
  const LOAD = [[-0.2, 0.58, -0.3, 0.42, 0.26, 0.5, '#b98d5e'], [0.22, 0.58, -0.32, 0.4, 0.26, 0.46, '#c79c6c'], [-0.2, 0.58, 0.28, 0.42, 0.26, 0.5, '#8b8f96'], [0.22, 0.6, 0.28, 0.4, 0.3, 0.46, '#5f8f6a'],
    [0, 0.86, -0.3, 0.6, 0.28, 0.5, '#d9d2c4'], [0, 0.88, 0.26, 0.56, 0.3, 0.48, '#b98d5e'], [-0.05, 1.14, 0, 0.5, 0.26, 0.7, '#4f6f9a'], [0.05, 1.38, 0, 0.36, 0.22, 0.5, '#c79c6c']];
  const cartBase = makeCart(), loadGeo = new THREE.BoxGeometry(1, 1, 1), loadMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  function buildCart() {
    const g = cartBase.clone();
    const load = new THREE.InstancedMesh(loadGeo, loadMat, LOAD.length);
    load.frustumCulled = false;
    LOAD.forEach(([x, y, z, sx, sy, sz, c], i) => { load.setMatrixAt(i, m4.compose(v3.set(x, y, z), q.identity(), sc.set(sx, sy, sz))); load.setColorAt(i, col.set(c)); });
    load.count = 0;
    g.add(load);
    g.visible = false;
    return { g, load, yaw: 0, on: false };
  }
  // Behind someone walking at (x, z) facing yaw, turning after them; boxes 1-8.
  function follow(c, x, z, yaw, boxes, dt) {
    if (!c.on) c.yaw = yaw;
    let d = yaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    c.yaw += d * Math.min(1, dt * 5);
    c.g.position.set(x - Math.sin(c.yaw) * 1.75, game.groundY?.(x, z) || 0, z - Math.cos(c.yaw) * 1.75);
    c.g.rotation.y = c.yaw;
    if (c.load.count !== boxes) { c.load.count = boxes; c.load.instanceMatrix.needsUpdate = true; if (c.load.instanceColor) c.load.instanceColor.needsUpdate = true; }
  }
  const mine = buildCart(), cart = mine.g;
  group.add(cart);
  // Other people's carts (Yozi 2026-12-09: friends should see it too). Their
  // load comes with their walking (st.rc = the boxes shown, 1-8); nothing
  // new is sent to the server.
  const peerCarts = new Map(); // a remote player → its cart
  let sweep = 0;
  game.scene.add(group);

  // ---------- My load as the keeper last said ----------
  let bag = {}, hasCart = false, cfg = { ...SCRAP }, prices = null, skew = 0, known = false, problem = null;
  let picked = new Set(), win = windowNo(Date.now()), busy = false, askedAt = -Infinity, shown = [], drawnKey = '';
  const now = () => Date.now() + skew;
  const cap = () => scrapCap(hasCart, cfg);
  const name = (id) => t('scrap.i.' + id);

  let till = null;
  const store = () => {
    const live = game.cloud.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(till instanceof SupabaseScrap)) till = new SupabaseScrap(game.cloud, game.wallet);
    if (!live && !till) till = new LocalScrap(game.wallet);
    return till;
  };
  async function ask() {
    askedAt = performance.now();
    const r = await store().info();
    if (r.error) { problem = r.error; if (ui.open) ui.refresh(); return; }
    problem = null; known = true;
    skew = r.now - Date.now();
    bag = r.bag; hasCart = r.cart; cfg = r.cfg; prices = r.prices;
    win = windowNo(now(), cfg);
    picked = new Set(r.picked);
    drawnKey = '';
    if (ui.open) ui.refresh();
  }
  ask();
  const whyNot = (e, v = {}) => t({ coins: 'scrap.poor', price: 'scrap.price', have: 'scrap.have', none: 'scrap.empty', missing: 'scrap.missing', gone: 'scrap.gone', fast: 'scrap.fast' }[e] || 'scrap.network', v);

  // ---------- The piles in sight ----------
  function look(p) {
    const w = windowNo(now(), cfg);
    if (w !== win) { win = w; picked = new Set(); }
    const near = [];
    for (const s of spots) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < cfg.show && !picked.has(s.id) && spotOut(s.id, win, cfg)) near.push([d, s]);
    }
    near.sort((a, b) => a[0] - b[0]);
    shown = near.slice(0, MAX_PILES).map(([, s]) => s);
    const key = shown.map((s) => s.id).join('|');
    if (key === drawnKey) return;
    drawnKey = key;
    shown.forEach((s, i) => {
      const y = game.groundY?.(s.x, s.z) || 0;
      q.setFromAxisAngle(UP, s.ry);
      LOOKS[s.look].forEach(([x, by, z, sx, sy, sz, c], k) => {
        v3.set(x, by, z).applyQuaternion(q);
        piles.setMatrixAt(i * PER + k, m4.compose(v3.set(s.x + v3.x, y + v3.y, s.z + v3.z), q, sc.set(sx, sy, sz)));
        piles.setColorAt(i * PER + k, col.set(c));
      });
    });
    piles.count = shown.length * PER;
    piles.instanceMatrix.needsUpdate = true;
    if (piles.instanceColor) piles.instanceColor.needsUpdate = true;
  }

  // ---------- What you do ----------
  async function pick(s) {
    if (busy) return;
    if (problem === 'missing') { game.toast(t('scrap.missing')); return; }
    if (known && bagCount(bag) >= cap()) { game.toast(t(hasCart ? 'scrap.full' : 'scrap.fullHand', { n: cap() })); return; }
    busy = true;
    const r = await store().pick(s.id);
    busy = false;
    if (r.error === 'gone') { picked.add(s.id); drawnKey = ''; game.toast(t('scrap.gone')); return; }
    if (r.error === 'full') { game.toast(t(hasCart ? 'scrap.full' : 'scrap.fullHand', { n: r.cap || cap() })); ask(); return; }
    if (r.error === 'fast') { game.toast(t('scrap.fast')); return; }
    if (r.error) { if (r.error === 'missing') problem = 'missing'; game.toast(whyNot(r.error)); return; }
    bag = r.bag; picked.add(s.id); drawnKey = ''; known = true;
    game.sfx?.pop?.();
    const it = scrapById(r.item), rare = RARE.has(r.item);
    if (rare) game.me?.play?.('clap');
    game.toast(t(rare ? 'scrap.gotRare' : 'scrap.got', { name: `${it?.emoji || '♻️'} ${name(r.item)}`, n: r.n, cap: r.cap }));
    if (r.n >= r.cap) setTimeout(() => game.toast(t(hasCart ? 'scrap.full' : 'scrap.fullHand', { n: r.cap })), 2400);
  }
  let sellId = null, cartId = null;
  async function sell() {
    if (busy || !bagCount(bag)) return;
    busy = true; ui.refresh();
    sellId ||= newRequestId();
    const r = await store().sell({ requestId: sellId }, { k: 'ledger.scrapSell' });
    busy = false;
    if (r.error) { game.toast(whyNot(r.error)); if (r.error === 'none') { sellId = null; bag = {}; } ui.refresh(); return; }
    sellId = null; bag = {};
    game.refreshWallet();
    game.sfx?.pop?.();
    if (r.sold) game.toast(t('scrap.sold', { n: r.sold, price: won(r.paid) }));
    ui.refresh();
  }
  function buyCart() {
    if (busy || hasCart) return;
    const price = cfg.cartPrice;
    if (game.wallet.coins < price) { game.toast(t('scrap.poor', { n: won(price) })); return; }
    game.wallet.confirm(price, { k: 'ledger.scrapCart' }, async () => {
      busy = true; ui.refresh();
      cartId ||= newRequestId();
      const r = await store().buyCart({ requestId: cartId, price }, { k: 'ledger.scrapCart' });
      busy = false;
      if (r.error && r.error !== 'have') { game.toast(whyNot(r.error, { n: won(r.price ?? price) })); if (r.error === 'price') await ask(); ui.refresh(); return; }
      cartId = null; hasCart = true;
      game.refreshWallet();
      game.sfx?.pop?.(); game.me?.play?.('clap');
      game.toast(t('scrap.cartBought', { n: cfg.cart }));
      ui.refresh();
    });
  }

  const view = {
    get busy() { return busy; }, get known() { return known; }, get problem() { return problem; }, get local() { return !store().shared; },
    get bag() { return bag; }, get cart() { return hasCart; }, get cfg() { return cfg; }, get coins() { return game.wallet.coins; },
    get count() { return bagCount(bag); }, get cap() { return cap(); },
    items: () => SCRAP_ITEMS.map((i) => ({ ...i, price: prices?.[i.id] ?? i.price })), name,
    worth: () => bagWorth(bag, prices), sell, buyCart,
  };
  const ui = lazyPanel(() => import('../ui/scrap-ui.js').then(({ ScrapUI }) => new ScrapUI({ root: game.root, view })), { refresh: () => {} });

  let tick = 0;
  const cartBoxes = () => Math.max(1, Math.min(LOAD.length, Math.round((bagCount(bag) / cap()) * LOAD.length)));
  return {
    group, ui,
    get spots() { return spots; },
    // (for tests: the nearest spot with a pile now, however far)
    nearest(p) { let best = null, bd = Infinity; for (const s of spots) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && !picked.has(s.id) && spotOut(s.id, win, cfg)) { bd = d; best = s; } } return best && { id: best.id, x: best.x, z: best.z, ry: best.ry }; },
    state: () => ({ spots: spots.length, shown: shown.map((s) => ({ id: s.id, x: s.x, z: s.z })), bag: { ...bag }, cart: hasCart, cap: cap(), known, problem, cartShown: cart.visible, peerCarts: [...peerCarts.values()].filter((c) => c.g.visible).length }),
    openYard() { if (!busy) ask(); ui.show(); },
    update(p, dt) {
      if ((sweep -= dt) <= 0) { // the carts of people gone (or not seen walking with one) for a moment
        sweep = 1;
        const old = performance.now() - 2000;
        for (const [who, c] of peerCarts) if (c.seen < old) { group.remove(c.g); c.load.dispose(); peerCarts.delete(who); }
      }
      const street = game.mode() === 'street';
      group.visible = street;
      if (!street) return;
      if (performance.now() - askedAt > ASK_EVERY && !busy) ask();
      if ((tick -= dt) <= 0) { tick = 0.25; look(p); }
      // The handcart: behind you while you carry a load on foot.
      const n = bagCount(bag), on = hasCart && n > 0 && !game.riding();
      if (on) follow(mine, p.x, p.z, game.me.root.rotation.y, cartBoxes(), dt);
      mine.on = on; cart.visible = on;
    },
    // What others need to draw my cart, sent with my walking (main.js).
    send(st) { if (mine.on && game.mode() === 'street') st.rc = cartBoxes(); },
    // Each other player, every frame: someone pulling a loaded cart.
    peer(who, dt) {
      const r = who.ch?.root, n = Number(who.target?.rc);
      const show = Number.isInteger(n) && n >= 1 && n <= LOAD.length && !!r?.visible && !who.hidden && !who.target.bk && !who.target.sit && game.mode() === 'street';
      let c = peerCarts.get(who);
      if (!show) { if (c) { c.g.visible = false; c.on = false; } return; }
      if (!c) { c = buildCart(); group.add(c.g); peerCarts.set(who, c); }
      c.seen = performance.now();
      follow(c, r.position.x, r.position.z, r.rotation.y, n, dt);
      c.on = true; c.g.visible = true;
    },
    // The button: at a pile.
    act(p) {
      if (game.mode() !== 'street' || game.riding()) return null;
      let best = null, bd = cfg.reach;
      for (const s of shown) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && !picked.has(s.id)) { bd = d; best = s; } }
      if (!best) return null;
      const n = bagCount(bag);
      return { key: 'scrap:' + best.id, label: `♻️ ${t('scrap.pick')}${known ? ` ${n}/${cap()}` : ''}`, run: () => pick(best) };
    },
  };
}
