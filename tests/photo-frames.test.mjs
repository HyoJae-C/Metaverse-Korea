// Frames for album photos (core/photo-frames.js, Yozi 2026-12-24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAMES, FRAME_IDS, FramedStore, frameOf, framedId, isDeskFrame, parseFramed } from '../src/core/photo-frames.js';
import { FURNITURE, furnitureById, isSmall } from '../src/core/furniture.js';
import { ITEMS, canHaveMany } from '../src/core/inventory.js';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333';
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('six frames: three sizes, plain at Gangnam\'s camera shop and pretty at Sinchon\'s photo studio, at the agreed prices', () => {
  assert.deepEqual(FRAMES.map((f) => [f.id, f.price]), [['fr-desk', 10000], ['fr-desk-deco', 10000], ['fr-wall', 30000], ['fr-wall-deco', 30000], ['fr-big', 80000], ['fr-big-deco', 80000]]);
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  const sold = (id) => stores.find((s) => s.id === id).products.filter((p) => p.furniture?.startsWith('fr-')).map((p) => [p.furniture, p.price]);
  assert.deepEqual(sold('memodury-camera'), FRAMES.filter((f) => !f.deco).map((f) => [f.id, f.price]));
  assert.deepEqual(sold('snap-frame-photo'), FRAMES.filter((f) => f.deco).map((f) => [f.id, f.price]));
  assert.equal(stores.find((s) => s.id === 'snap-frame-photo').district, 'seodaemun'); // (Sinchon)
  for (const [id] of FRAME_IDS) {
    assert.ok(ITEMS[id]?.furniture && canHaveMany(id), id + ' is a home piece I can own more than one of');
    const f = FURNITURE.find((x) => x.id === id);
    assert.ok(f && f.item === id && f.name.ko && f.name.en, id);
    assert.equal(!!f.wall, !id.includes('desk'), id + ': on a wall, or standing');
  }
});

test('a framed photo is a piece of its own, named by its frame and where the picture is', () => {
  const id = framedId('fr-wall-deco', A, B);
  assert.deepEqual(parseFramed(id), { frame: 'fr-wall-deco', owner: A, file: B, key: A + '/' + B });
  assert.equal(frameOf(id), 'fr-wall-deco');
  assert.equal(frameOf('fr-desk'), 'fr-desk');
  assert.equal(frameOf('sofa'), null);
  for (const bad of ['cf:fr-nope:' + A + ':' + B, 'cf:fr-wall:' + A, 'cf:fr-wall:x:y', `cf:fr-wall:${A}:${B}/../x`, `cf:fr-wall:${A}:${B}?x`, null, 5]) assert.equal(parseFramed(bad), null, String(bad));
  const piece = furnitureById(id);
  assert.ok(piece && piece.wall && piece.photo === A + '/' + B && !piece.item); // (no item: one of each photo in a room)
  assert.equal(furnitureById(id), piece); // made once
  assert.equal(furnitureById('cf:fr-nope:' + A + ':' + B), null);
  assert.ok(isDeskFrame(framedId('fr-desk', A, B)) && isSmall(framedId('fr-desk', A, B)) && isSmall('fr-desk-deco') && !isSmall(id)); // a desk frame stands on a table
});

test('my framed photos: as many of a kind as frames I own, changed and taken out again', () => {
  const store = mem(), st = new FramedStore(store);
  assert.equal(st.add('fr-desk', A, B, 0), null); // no frame, no framed photo
  const one = st.add('fr-desk', A, B, 1);
  assert.equal(one, framedId('fr-desk', A, B));
  assert.equal(st.add('fr-desk', A, B, 2), null); // this photo is in one already
  assert.equal(st.add('fr-desk', A, C, 1), null); // the only desk frame is in use
  assert.equal(st.used('fr-desk'), 1);
  const two = st.swap(one, A, C); // another photo into the same frame
  assert.equal(two, framedId('fr-desk', A, C));
  assert.deepEqual(st.all(), [two]);
  assert.ok(st.add('fr-wall', A, C, 1)); // the same photo in another kind of frame
  assert.equal(st.of(A + '/' + C).length, 2);
  assert.deepEqual(new FramedStore(store).all(), st.all()); // kept
  st.trim((f) => (f === 'fr-wall' ? 1 : 0)); // the desk frame sold on
  assert.deepEqual(st.all(), [framedId('fr-wall', A, C)]);
  assert.ok(st.remove(st.all()[0]) && !st.all().length);
  store.setItem('mk.camFrames', JSON.stringify(['x', 'cf:fr-wall:bad', framedId('fr-big', A, B), framedId('fr-big', A, B)]));
  assert.deepEqual(new FramedStore(store).all(), [framedId('fr-big', A, B)]); // a broken save: only real ones, once
});
