// A hoodie's own hood: down by hand, or by itself under a hat that covers
// the head (core/model-pack.js), and the choice travels in the look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hoodOf, modelIdOf, coversCrown } from '../src/core/model-pack.js';
import { ACCESSORIES, sanitizeLook, shapeOf } from '../src/data/appearance.js';
import { PACK } from '../src/data/characters/index.js';

const HOODED = Object.keys(PACK.models).filter((id) => PACK.models[id].url.endsWith('rogue_hooded.glb'));

test('every hooded model can put its hood down', () => {
  assert.ok(HOODED.length >= 10);
  for (const model of HOODED) {
    assert.equal(hoodOf({ model }), 'up', model);
    assert.equal(hoodOf({ model, hoodDown: true }), 'down', model);
    assert.equal(hoodOf({ model, head: 'cap-red' }), 'down', model);
    assert.equal(hoodOf({ model, head: 'antlers' }), 'up', model); // (a headband goes over the hood)
  }
  assert.equal(hoodOf({ model: 'basic', hoodDown: true }), null);
  assert.equal(modelIdOf({ model: 'basic', head: 'cap-red', hoodDown: true }), 'basic');
});

test('every hat tucks the hair in; only headbands, ribbons and pins do not', () => {
  const open = new Set(['ribbon', 'ears', 'antlers', 'hiband', 'pin']);
  for (const a of ACCESSORIES.head) assert.equal(coversCrown(a.id), !open.has(shapeOf(a)), a.id);
});

test('hoodDown is kept in a saved or received look, and nothing else is', () => {
  assert.equal(sanitizeLook({ model: 'hooded', hoodDown: true }).hoodDown, true);
  for (const bad of [1, 'yes', {}, undefined]) assert.equal(sanitizeLook({ model: 'hooded', hoodDown: bad }).hoodDown, null);
});
