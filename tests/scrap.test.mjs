import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCRAP, SCRAP_ITEMS, SCRAP_DISTRICTS, bagCount, bagWorth, rollScrap, scrapAverage, scrapCap, scrapSpots, spotId, spotOf, spotOut, windowNo } from '../src/core/scrap.js';
import { LocalScrap } from '../src/core/scrap-till.js';
import { STRINGS } from '../src/i18n/strings.js';

const sql = readFileSync(new URL('../supabase/114_scrap.sql', import.meta.url), 'utf8');
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const wallet = (coins = 0) => ({ coins, log: [], spend(n, note) { if (this.coins < n) return false; this.coins -= n; this.log.push([-n, note]); return true; }, add(n, note) { this.coins += n; this.log.push([n, note]); } });

test('the server sells the same items at the same prices and odds', () => {
  for (const i of SCRAP_ITEMS) assert.ok(sql.includes(`('${i.id}', ${i.price}, ${i.w})`), i.id);
  assert.equal((sql.match(/^\s+\('\w+', \d+, \d+\)/gm) || []).length, SCRAP_ITEMS.length);
  assert.ok(sql.includes(`hand int not null default ${SCRAP.hand} `));
  assert.ok(sql.includes(`cart int not null default ${SCRAP.cart} `));
  assert.ok(sql.includes(`cart_price int not null default ${SCRAP.cartPrice} `));
  assert.ok(sql.includes(`window_min int not null default ${SCRAP.windowMin} `));
  assert.ok(sql.includes(`share int not null default ${SCRAP.share} `));
  assert.ok(sql.includes(`gap_ms int not null default ${SCRAP.gapMs} `));
  for (const n of ['73856093', '19349663', '83492791', '1000003']) assert.ok(sql.includes(n), 'the same sum: ' + n);
});

test('every item has a name; heritage places and parks have no scrap', () => {
  for (const i of SCRAP_ITEMS) assert.ok(STRINGS.en['scrap.i.' + i.id] && STRINGS.ko['scrap.i.' + i.id], i.id);
  for (const d of ['gyeongbokgung', 'changdeokgung', 'jongmyo', 'bukchon', 'seonjeongneung', 'hyeonchungwon', 'bukhansan', 'nanji', 'olympic-park']) assert.ok(!SCRAP_DISTRICTS.includes(d), d);
});

test('a pick is worth about ₩420: an hour of it stays under an hour of fishing', () => {
  const avg = scrapAverage();
  assert.ok(avg > 380 && avg < 460, String(avg));
  assert.equal(rollScrap(0).id, 'bottle');
  assert.equal(rollScrap(0.9999).id, 'fan');
  const n = {};
  for (let i = 0; i < 1000; i++) { const id = rollScrap((i + 0.5) / 1000).id; n[id] = (n[id] || 0) + 1; }
  for (const i of SCRAP_ITEMS) assert.equal(n[i.id], i.w, i.id);
});

test('about three spots in ten have a pile, and which ones changes with the half hour', () => {
  const ids = [];
  for (let x = -300; x < 300; x += 17) for (let z = -300; z < 300; z += 23) ids.push(spotId(x + 0.3, z - 0.2));
  const w = windowNo(Date.UTC(2026, 11, 9, 3, 10));
  const out = ids.filter((id) => spotOut(id, w)), next = ids.filter((id) => spotOut(id, w + 1));
  assert.ok(Math.abs(out.length / ids.length - SCRAP.share / 100) < 0.06, `${out.length}/${ids.length}`);
  const same = out.filter((id) => next.includes(id)).length;
  assert.ok(same < out.length * 0.5, `${same} of ${out.length} stay`);
  assert.equal(windowNo(Date.UTC(2026, 11, 9, 3, 29, 59)), w);
  assert.equal(windowNo(Date.UTC(2026, 11, 9, 3, 30)), w + 1);
  assert.deepEqual(spotOf('-1778_-1670'), [-1778, -1670]);
  assert.equal(spotOf('1_2;drop'), null);
  assert.equal(spotOut('nope', w), false);
});

test('one spot beside each building, outside it, not where it may not lie', () => {
  const sq = (x, z, s = 10) => ({ p: [[x, z], [x + s, z], [x + s, z + s], [x, z + s]] });
  const b = [sq(0, 0), sq(40, 0), sq(80, 0), { ...sq(120, 0), m: 1 }];
  const spots = scrapSpots(b);
  assert.equal(spots.length, 3, 'not the raised one');
  for (const s of spots) {
    const i = Math.round(s.x / 40);
    const inside = s.x > i * 40 && s.x < i * 40 + 10 && s.z > 0 && s.z < 10;
    assert.ok(!inside, JSON.stringify(s));
    assert.ok(s.x > i * 40 - 1.5 && s.x < i * 40 + 11.5 && s.z > -1.5 && s.z < 11.5, 'a step from the wall');
    assert.deepEqual(spotOf(s.id), [s.x * 2, s.z * 2]);
  }
  assert.equal(scrapSpots(b, (x) => x > 30).length, 2);
  const row = scrapSpots(Array.from({ length: 30 }, (_, i) => sq(i * 10.5, 0)));
  assert.ok(row.length >= 8 && row.length < 30, String(row.length));
  for (const a of row) for (const c of row) assert.ok(a === c || Math.hypot(a.x - c.x, a.z - c.z) >= 13.5, 'two piles are never side by side');
});

test('picking, a full load, the cart and the sale, without a server', async () => {
  const w = wallet(SCRAP.cartPrice + 500), till = new LocalScrap(w, memory(), () => 0);
  const t0 = Date.UTC(2026, 11, 9, 3, 0, 1), win = windowNo(t0);
  const live = [];
  for (let i = 0; live.length < 60; i++) { const id = `${i * 31}_${i * 17}`; if (spotOut(id, win)) live.push(id); }
  let at = t0;
  assert.equal((await till.pick('bad')).error, 'point');
  assert.equal((await till.pick(live[0], at)).item, 'bottle');
  assert.equal((await till.pick(live[1], at + 1000)).error, 'fast', 'not two in three seconds');
  assert.equal((await till.pick(live[0], at += 4000)).error, 'gone', 'a spot gives once in a half hour');
  for (let i = 1; i < SCRAP.hand; i++) assert.equal((await till.pick(live[i], at += 4000)).n, i + 1);
  const full = await till.pick(live[10], at += 4000);
  assert.equal(full.error, 'full');
  assert.equal(full.cap, SCRAP.hand);
  // The cart: its price, once.
  assert.equal((await till.buyCart({ requestId: 'a', price: 1 }, {})).error, 'price');
  assert.deepEqual(await till.buyCart({ requestId: 'a', price: SCRAP.cartPrice }, {}), { cart: true });
  assert.deepEqual(await till.buyCart({ requestId: 'a', price: SCRAP.cartPrice }, {}), { cart: true }, 'the same request again');
  assert.equal((await till.buyCart({ requestId: 'b', price: SCRAP.cartPrice }, {})).error, 'have');
  assert.equal(w.coins, 500);
  assert.equal((await till.pick(live[10], at += 4000)).cap, SCRAP.cart);
  const info = await till.info(at);
  assert.equal(info.cart, true);
  assert.equal(bagCount(info.bag), SCRAP.hand + 1);
  assert.equal(info.picked.length, SCRAP.hand + 1);
  assert.equal(scrapCap(true), SCRAP.cart);
  // The sale: the whole load, once.
  const worth = bagWorth(info.bag);
  assert.equal(worth, (SCRAP.hand + 1) * 100);
  assert.deepEqual(await till.sell({ requestId: 's' }, {}), { paid: worth, sold: SCRAP.hand + 1 });
  assert.deepEqual(await till.sell({ requestId: 's' }, {}), { paid: 0, sold: 0 });
  assert.equal((await till.sell({ requestId: 's2' }, {})).error, 'none');
  assert.equal(w.coins, 500 + worth);
  // The next half hour: the same spot may have a pile again.
  const later = t0 + SCRAP.windowMin * 60e3 * 2;
  assert.equal((await till.info(later)).picked.length, 0);
});

test('the scrap yard is a shop by Dongmyo', () => {
  const { stores } = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8'));
  const yard = stores.filter((s) => s.scrapYard);
  assert.equal(yard.length, 1);
  assert.equal(yard[0].district, 'dongmyo');
});

test("a friend's loaded handcart is drawn behind them on my screen (st.rc)", async () => {
  globalThis.localStorage ||= memory();
  const THREE = await import('three');
  const { createScrap } = await import('../src/game/scrap.js');
  const scene = new THREE.Scene();
  const s = createScrap({ scene, collision: { blocked: () => false }, buildings: [], boxes: [], doors: () => [], groundY: () => 0, root: null,
    cloud: { status: 'local' }, wallet: wallet(0), refreshWallet() {}, toast() {}, me: { root: new THREE.Object3D() }, mode: () => 'street', riding: () => false });
  // Nothing to send while I pull no cart.
  const st = {}; s.send(st); assert.equal(st.rc, undefined);
  const root = new THREE.Object3D(); root.position.set(10, 0, 5); root.rotation.y = 0;
  const friend = { ch: { root }, target: { rc: 4 } };
  s.peer(friend, 0.016);
  assert.equal(s.state().peerCarts, 1);
  const c = s.group.children.find((g) => g.visible && g !== s.group.children[0]);
  assert.ok(c, 'drawn');
  assert.ok(Math.abs(c.position.x - 10) < 0.01 && Math.abs(c.position.z - (5 - 1.75)) < 0.01, 'behind them');
  assert.equal(c.children.find((m) => m.isInstancedMesh).count, 4);
  // On a bike, or nonsense sent: not drawn.
  friend.target = { rc: 4, bk: 1 }; s.peer(friend, 0.016); assert.equal(s.state().peerCarts, 0);
  friend.target = { rc: 99 }; s.peer(friend, 0.016); assert.equal(s.state().peerCarts, 0);
});
