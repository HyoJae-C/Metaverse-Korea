// Riding the train with others (Yozi 2026-12-01: "can I see my friend in the
// train?"): everyone who boards the same train (same station, track and stop)
// shares one car room; alone in the hall, the ride stays off the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const el = () => new Proxy({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, firstElementChild: { setAttribute() {} } }, {
  get: (o, k) => (k in o ? o[k] : typeof k === 'string' && /^(replaceChildren|setAttribute|append|querySelectorAll)$/.test(k) ? () => [] : undefined),
  set: (o, k, v) => { o[k] = v; return true; },
});
const els = {};
globalThis.document = { getElementById: (id) => (els[id] ||= el()), createElement: el };
globalThis.ResizeObserver = class { observe() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createSubway } = await import('../src/game/subway.js');
const { HEADWAY } = await import('../src/core/subway.js');

function ride(othersInHall) {
  const st = (id) => ({ id, name: { en: id }, exits: [{ n: 1, at: [0, 0], ry: 0 }] });
  const stations = [st('a'), st('b'), st('c')];
  let interior = null, solo = 0;
  const game = {
    get interior() { return interior; }, mode: 'store', me: { root: { position: { x: 0 } } },
    others: { players: new Map(othersInHall ? [['x', {}]] : []) },
    sfx: {}, shop: { toast() {} },
    enterStore(front) { interior = { store: front.store, scene: front.store.id }; },
    goSolo: () => solo++,
    moveMeTo() {},
  };
  const sub = createSubway(stations, game);
  interior = { store: sub.stationStores[1], scene: 'hall' };
  sub.boardTrain(0, 4);
  return { store: interior.store, solo, sub };
}

test('others in the hall: board into this train\'s car, not alone', () => {
  const r = ride(true);
  assert.equal(r.solo, 0);
  assert.match(r.store.netRoom, /^subway-train-1-0-\d+$/);
  assert.equal(r.store.id, 'subway-train'); // the same car model (room cache key)
});

test('alone in the hall: no car room, stay solo', () => {
  const r = ride(false);
  assert.equal(r.solo, 1);
  assert.equal(r.store.netRoom, undefined);
});

test('the same train on every device, the next train is another car', () => {
  const { sub } = ride(true);
  const t0 = 1_000_000 * HEADWAY * 1000 + 3000; // doors open (2.5–7.5 s into the cycle)
  assert.equal(sub.trainRoom(1, 0, t0), sub.trainRoom(1, 0, t0 + 1500)); // a clock 1.5 s off
  assert.notEqual(sub.trainRoom(1, 0, t0), sub.trainRoom(1, 0, t0 + HEADWAY * 1000));
  assert.notEqual(sub.trainRoom(1, 0, t0), sub.trainRoom(1, 1, t0));
  assert.notEqual(sub.trainRoom(1, 0, t0), sub.trainRoom(2, 0, t0));
});

test('a subway villain on about one train in 8, the same one for everyone on it', async () => {
  const { villainFor, VILLAINS, VILLAIN_ONE_IN } = await import('../src/core/subway.js');
  const seen = {};
  let n = 0, with_ = 0;
  for (let from = 0; from < 30; from++) for (let t = 0; t < 2; t++) for (let c = 5e6; c < 5e6 + 400; c++) {
    n++;
    const v = villainFor(from, t, c);
    assert.equal(v, villainFor(from, t, c));
    if (v) { with_++; seen[v] = (seen[v] || 0) + 1; }
  }
  assert.ok(Math.abs(with_ / n - 1 / VILLAIN_ONE_IN) < 0.01, `${with_}/${n}`);
  for (const k of VILLAINS) assert.ok(seen[k] > with_ / VILLAINS.length * 0.8, k);
});

test('the seats\' colour changes from train to train, the same for everyone on it', async () => {
  const { seatLookFor, SEAT_LOOKS } = await import('../src/core/subway.js');
  const seen = new Set();
  for (let c = 5e6; c < 5e6 + 8; c++) { assert.equal(seatLookFor(3, 1, c), seatLookFor(3, 1, c)); seen.add(seatLookFor(3, 1, c)); }
  assert.equal(seen.size, SEAT_LOOKS);
  assert.notEqual(seatLookFor(3, 1, 5e6), seatLookFor(3, 1, 5e6 + 1));
});
