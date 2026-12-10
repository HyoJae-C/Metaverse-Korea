import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { sanitizeLook } from '../src/data/appearance.js';
import { skirtById } from '../src/data/skirts.js';
import { PACK } from '../src/data/characters/index.js';
import { topUnder, isSmall, furnitureById } from '../src/core/furniture.js';
import { BODY_PILLOWS, HUGS } from '../src/core/body-pillow.js';
import { createBodyPillow } from '../src/game/body-pillow.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8')).stores;
const shop = stores.find((s) => s.id === 'kkuljam-pajamas');

test('Kkuljam Pajamas (Gangnam): four fruit pajamas and the body pillow in two colours', () => {
  assert.ok(shop && shop.district === 'gangnam');
  assert.deepEqual(shop.products.filter((p) => p.item).map((p) => p.item), ['outfit-pajama-strawberry', 'outfit-pajama-watermelon', 'outfit-pajama-banana', 'outfit-pajama-apple']);
  assert.deepEqual(shop.products.filter((p) => p.furniture).map((p) => p.furniture), Object.keys(BODY_PILLOWS));
  for (const p of shop.products.filter((q) => q.item)) {
    const it = ITEMS[p.item];
    assert.equal(p.price, it.price, p.id);
    assert.equal(it.secs, undefined, 'kept for good, not limited-time');
    assert.equal(sanitizeLook({ model: p.tryOn.model }).model, p.tryOn.model, p.id);
    // printed top and trousers: both prints exist
    const o = PACK.models[p.tryOn.model].wear.outfit;
    assert.ok(skirtById(o.print) && skirtById(o.printLegs), p.id);
    assert.equal(o.cut, 'wide');
  }
  // the watermelon: red flesh on top, green rind below
  assert.notEqual(PACK.models['pajama-watermelon'].wear.outfit.printLegs, PACK.models['pajama-watermelon'].wear.outfit.print);
  for (const p of shop.products.filter((q) => q.furniture)) assert.ok(ITEMS[p.furniture]?.furniture && p.price > 0, p.id);
});

test('a body pillow lies on a bed (any bed), small things still only on tables', () => {
  const bed = { id: 'f-flower-bed', x: 0, z: 0, ry: 0 };
  const pillow = { id: 'f-bodypillow-cream', x: 0.2, z: 0.3, ry: 0 };
  assert.ok(isSmall(pillow.id));
  const on = topUnder(pillow, [bed, pillow]);
  assert.equal(on?.on, bed);
  assert.ok(on.y > 0.5 && on.y < 0.65);
  assert.equal(topUnder({ id: 'plush-bear', x: 0, z: 0, ry: 0 }, [bed]), null, 'a plush stays off the bed');
  assert.equal(topUnder({ ...pillow, x: 3 }, [bed]), null, 'off the bed: the floor');
  assert.ok(furnitureById('f-bodypillow-grey'));
});

test('lying on that bed you hug it, and it leaves the bed while hugged (yours or someone else\'s)', () => {
  const bed = { id: 'bed', x: 0, z: 0, ry: 0 };
  const pillow = { id: 'f-bodypillow-grey', x: 0.3, z: 0, ry: 0, y: 0.525, mesh: { visible: true } };
  let seated = null;
  const players = new Map();
  const bp = createBodyPillow({ decor: () => ({ items: [bed, pillow] }), get seated() { return seated; }, others: { players } });
  assert.equal(bp.hug({ x: 0.4, z: -0.4, lie: true, bed: true }), 'hugg');
  assert.ok(HUGS.hugg.id === 'f-bodypillow-grey');
  assert.equal(bp.hug({ x: 3, z: 0, lie: true, bed: true }), null, 'another bed');
  bp.tick(1);
  assert.equal(pillow.mesh.visible, true);
  seated = { x: 0.4, z: -0.4, lie: true, bed: true };
  bp.tick(1);
  assert.equal(pillow.mesh.visible, false, 'in my arms');
  seated = null;
  players.set('a', { target: { ac: 'hugg' }, ch: { root: { position: { x: -0.3, z: -0.4 } } } });
  bp.tick(1);
  assert.equal(pillow.mesh.visible, false, "in someone else's");
  players.clear();
  bp.tick(1);
  assert.equal(pillow.mesh.visible, true);
});
