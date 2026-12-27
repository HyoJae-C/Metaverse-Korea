// Level rewards Lv 1-60 (core/level-rewards.js, game/level-prize.js, supabase/167).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LEVEL_PRIZES, REWARD_PIECES, TOY_LOOKS, fanning, makeHiBand, nextPrize, prizesDue, prizesKept } from '../src/core/level-rewards.js';
import { ITEMS, canHaveMany, isWorn } from '../src/core/inventory.js';
import { ACCESSORIES, DEFAULT_LOOK, accessory, sanitizeLook } from '../src/data/appearance.js';
import { GIFT_LOOKS, makeHeld } from '../src/core/held.js';
import { closetKind } from '../src/core/closet.js';
import { listable } from '../src/core/market.js';
import { offerLevelPrizes, take } from '../src/game/level-prize.js';

const things = LEVEL_PRIZES.filter((p) => p.item).flatMap((p) => (p.choices || [0]).map((c) => p.item(c)));

test('the server and the game agree on every reward, its level and its choices', () => {
  const sql = readFileSync(new URL('../supabase/167_level_prizes_1_60.sql', import.meta.url), 'utf8');
  const rows = [...sql.matchAll(/\('(\w+)',\s*(\d+), '\{([\d,]+)\}'\)/g)].map(([, kind, lv, c]) => [kind, +lv, c.split(',').map(Number)]);
  assert.deepEqual(rows, LEVEL_PRIZES.map((p) => [p.kind, p.at, p.choices || [0]]));
});

test('every reward is a real item, in no shop, worth nothing to sell', () => {
  const shops = readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8');
  for (const id of things) {
    const it = ITEMS[id];
    assert.ok(it?.reward && !it.price && it.name.ko && it.desc.ko, id);
    assert.ok(!canHaveMany(id), `${id}: one per account`);
    assert.ok(!shops.includes(`"${id}"`), `${id} is in no shop`);
    if (it.wear) {
      const look = sanitizeLook({ ...DEFAULT_LOOK, ...it.wear });
      assert.ok(isWorn(it, look) && !isWorn(it, { ...look, ...it.off }), `${id} goes on and off, also over the network`);
      assert.ok(closetKind(it), `${id} hangs in the wardrobe`);
    } else assert.ok(REWARD_PIECES.some((p) => p.item === id), `${id} is a home piece`);
  }
  assert.deepEqual(listable(things, ITEMS, { paid: () => 0, get: () => null }), [], 'not on a market mat');
});

test('what is due: everything reached and not taken, lowest first; lost things come back', () => {
  assert.deepEqual(prizesDue(35, { lv1: { c: 0 }, lv20: { c: 0 } }).map((p) => p.kind), ['lv10', 'lv30']);
  assert.equal(nextPrize(35).at, 40);
  assert.equal(nextPrize(60), null);
  const DAY = 86400, picked = (age) => ({ lv10: { c: 3, age }, lv20: { c: 0, age }, mat50: { c: 4, age } });
  assert.deepEqual(prizesKept(picked(2 * DAY), ITEMS), [{ id: 'acc-hiband-sky', left: 5 * DAY }, { id: 'toy-fan', left: null }]);
  assert.deepEqual(prizesKept(picked(7 * DAY), ITEMS).map((k) => k.id), ['toy-fan'], 'the headband is not given back after its 7 days');
});

test('the models build: one or two draws in the hand, a few on the head', () => {
  const meshes = (g) => { let n = 0; g.traverse((o) => { n += o.isMesh ? 1 : 0; }); return n; };
  for (const a of ACCESSORIES.toy) {
    assert.ok(TOY_LOOKS[a.id] && GIFT_LOOKS.includes(a.id));
    const g = makeHeld('gift:' + a.id);
    assert.ok(meshes(g) <= 2, a.id);
    assert.ok(g.userData.pose, `${a.id} moves the arm`);
  }
  assert.ok(meshes(makeHiBand(accessory('head', 'hiband-pink'))) <= 3);
  for (const p of REWARD_PIECES) {
    const g = new THREE.Group();
    p.build(g);
    const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    assert.ok(meshes(g) <= 2 && s.x <= p.size[0] + 0.05 && s.z <= p.size[1] + 0.05, `${p.id} ${s.toArray()}`);
  }
});

test('you fan yourself now and then, and rest between', () => {
  assert.equal(fanning(1.5), 1);
  assert.equal(fanning(5), 0);
  assert.equal(fanning(7 + 1.5), 1);
});

test('at Lv 1 nothing pops up in the first minutes, and an rpc is only a thenable', async () => {
  const calls = [];
  const client = { rpc: (fn) => { calls.push(fn); return { then: (f, r) => Promise.resolve({ data: {} }).then(f, r) }; } };
  const said = [];
  await offerLevelPrizes({ wallet: { client }, inventory: { add() {}, has: () => false }, items: ITEMS, t: (k) => k, toast: (s) => said.push(s), lv: 1, calm: () => true });
  assert.deepEqual([calls, said], [['level_prize_list'], []]);
});

test('every reward can be taken, one after another, with the game\'s own way of putting it on', async () => {
  const have = [], worn = [], bagged = [];
  const client = { rpc: (fn, a) => ({ then: (f, r) => Promise.resolve({ data: fn === 'level_prize_list' ? {} : { c: a.p_c, op: 'op', age: 0 }, error: null }).then(f, r) }) };
  const game = { wallet: { client }, items: ITEMS, t: (k) => k, toast() {}, lv: 1, calm: () => false, inventory: { add: (id) => have.push(id), has: () => false }, bag: { add: (e) => bagged.push(e) }, timed() {},
    wear: (id) => { if (Object.keys(ITEMS[id].wear).length) worn.push(id); } }; // (as in main.js: throws for a thing that isn't worn)
  await offerLevelPrizes(game); // (reads the list)
  for (const p of LEVEL_PRIZES) assert.equal(await take(game, p, p.choices?.[0] || 0), 'ok', p.kind);
  assert.deepEqual(have, ['f-lv-postcard', 'acc-hiband-pink', 'toy-fan', 'toy-pinwheel', 'f-lv-moonjar', 'toy-haechi']);
  assert.deepEqual(worn, ['acc-hiband-pink', 'toy-fan', 'toy-pinwheel', 'toy-haechi']);
  assert.equal(bagged.length, 1);
});
