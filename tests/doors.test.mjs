// What stands in for code that isn't in the first download.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createArcadeDoor } from '../src/game/arcade-door.js';
import { createFishingRig } from '../src/game/fishing-rig-door.js';

test('the arcade stands closed until there is a room, then passes everything on', () => {
  let kit = null, made = 0; const heard = [], opened = [];
  const d = createArcadeDoor({}, () => kit);
  assert.equal(d.dartsUi.open, false); d.dartsUi.close(); d.camera(0.1);
  assert.equal(d.camOn(), false); assert.equal(d.freshInvite(), null); assert.deepEqual(d.arcade, {});
  assert.equal(d.onMsg('a', 'darts:me:i:0:0'), true, 'a dart message is ours even before a room');
  assert.equal(d.onMsg('a', 'wave'), false); assert.equal(d.onMsg('a', 'bowlingshoes'), false); assert.equal(d.onMsg('a', null), false);
  kit = { createArcade: () => { made++; return { dartsUi: { open: true, close() {} }, ARCADE_OPEN: { darts: 1 }, openArcade: (k) => opened.push(k), onMsg: (id, e) => heard.push(e), camOn: () => true, freshInvite: () => 7 }; } };
  assert.equal(d.ARCADE_OPEN.darts, 1); d.openArcade('darts');
  for (const e of ['brawl:me:i:x:0', 'brawltv:1', 'bowl:x', 'dartsgo:me:f:a,b', 'dartpin:0:1:2:3']) assert.ok(d.onMsg('a', e), e);
  assert.equal(heard.length, 5); assert.deepEqual(opened, ['darts']); assert.equal(made, 1);
  assert.equal(d.dartsUi.open, true); assert.ok(d.camOn()); assert.equal(d.freshInvite(), 7);
});

test('the fishing line comes with the first cast and catches up; a failed download is asked for again', async () => {
  const seen = [], steps = []; let tries = 0;
  const get = async () => { if (++tries === 1) throw new Error('offline'); return { createFishingRig: (o) => ({ phase: (...p) => seen.push(p), update: () => steps.push(1), dispose: () => seen.push(['disposed', o]) }) }; };
  const tick = () => new Promise((r) => setTimeout(r, 5));
  const rig = createFishingRig({ remote: true }, get);
  rig.phase('off'); await tick(); assert.equal(tries, 0, 'putting the rod away downloads nothing');
  rig.phase('cast'); await tick(); rig.update(0.1); assert.equal(steps.length, 0);
  rig.phase('cast'); rig.phase('bite', { rarity: 2 }); await tick();
  assert.equal(tries, 2); assert.deepEqual(seen, [['cast', undefined], ['bite', { rarity: 2 }]]);
  rig.phase('land', 1); rig.update(0.1); rig.dispose();
  assert.equal(seen[2][0], 'land'); assert.equal(steps.length, 1); assert.deepEqual(seen[3], ['disposed', { remote: true }]);
});

test('every shop piece in the list has a drawing, and no drawing is left over', async () => {
  const { SHOP_FURNITURE } = await import('../src/core/furniture-list.js');
  const { addBuilds } = await import('../src/core/furniture.js');
  assert.equal(typeof addBuilds, 'function');
  const { SHOP_BUILDS } = await import('../src/core/furniture-shop.js');
  const bare = SHOP_FURNITURE.filter((r) => !r[5]).map((r) => r[0]).sort();
  assert.deepEqual(bare, Object.keys(SHOP_BUILDS).sort());
});
