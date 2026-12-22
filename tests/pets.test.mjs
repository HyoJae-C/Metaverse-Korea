import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PoopTimers, CLEAN_SECONDS, FINE, nextPoopAt, POOP_EVERY, Companion, keepOut } from '../src/core/companion.js';
import { RINK, RINK_FENCE } from '../src/core/bumper-cars.js';
import { ITEMS, isPet, redeemCode } from '../src/core/inventory.js';

test('poop cleaned in time is fine; left too long gets fined once', () => {
  const t = new PoopTimers();
  const a = t.add(), b = t.add();
  assert.equal(t.step(CLEAN_SECONDS - 1).length, 0);
  assert.equal(t.clean(a.id), true);
  const late = t.step(2);
  assert.deepEqual(late.map((p) => p.id), [b.id]);
  assert.equal(t.step(100).length, 0); // never fined twice
});

test('pets cost real pet-shop prices, the fine stings, and poops are spaced out', () => {
  const prices = Object.values(ITEMS).filter((i) => i.pet && i.price).map((i) => i.price);
  assert.ok(prices.length >= 5);
  assert.equal(ITEMS['pet-poodle'].price, 400000); // ~₩400,000
  assert.ok(ITEMS['pet-maltese'].price > 48000 * 5); // a puppy is far more than a perfume (₩48,000)
  assert.ok(FINE >= 30000 && FINE < Math.min(...prices));
  for (const r of [0, 0.5, 0.999]) {
    const d = nextPoopAt(() => r);
    assert.ok(d >= POOP_EVERY[0] && d <= POOP_EVERY[1]);
  }
});

test('pets have adoption fees (old ones too, for owners); the monkey comes from a code', async () => {
  for (const id of ['pet-maltese', 'pet-poodle', 'pet-shiba', 'pet-cheesecat', 'pet-bluecat', 'pet-blackcat', 'pet-chinchilla', 'pet-guineapig']) assert.ok(isPet(id) && ITEMS[id].price > 0, id);
  for (const id of ['pet-monkey', 'pet-golden']) assert.ok(isPet(id) && !ITEMS[id].price, id);
  assert.equal(ITEMS['pet-golden'].pet.earStyle, 'golden');
  assert.equal(await redeemCode('pets'), null);
  for (const it of Object.values(ITEMS)) if (it.pet) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(it.name[l] && it.desc[l]);
});

test('dogs and cats are adopted at animal cafés, not sold on shelves', async () => {
  const { readFileSync } = await import('node:fs');
  const { BREEDS } = await import('../src/core/pets.js');
  const { stores } = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url)));
  // No animal sits on a display table anywhere.
  for (const s of stores) for (const p of s.products || []) assert.ok(!String(p.model).startsWith('pet:'), `${s.id} ${p.id}`);
  const adopt = (id) => stores.find((s) => s.id === id).adopt.map((a) => a.pet);
  assert.deepEqual(adopt('mungnyang-petshop'), ['pet-maltese', 'pet-poodle']);
  assert.deepEqual(adopt('nyang-cat-cafe'), ['pet-cheesecat', 'pet-bluecat', 'pet-blackcat']); // (까망이 too, Yozi 2026-12-01)
  assert.ok(!BREEDS.cats.some((b) => b.name === ITEMS['pet-blackcat'].pet.name), 'not two of the same black cat in the café');
  for (const id of [...adopt('mungnyang-petshop'), ...adopt('nyang-cat-cafe')]) assert.ok(ITEMS[id].price > 0, id);
  assert.deepEqual(adopt('mungnyang-petshop').map((id) => ITEMS[id].pet.kind), ['dog', 'dog']);
  assert.deepEqual(adopt('nyang-cat-cafe').map((id) => ITEMS[id].pet.kind), ['cat', 'cat', 'cat']);
  // The old pet shop is now a retriever café: two retrievers a bit bigger than the small dogs.
  const shop = stores.find((s) => s.id === 'mungnyang-petshop');
  assert.equal(shop.category, 'cafe');
  assert.equal(shop.pets, 'retrievers');
  assert.equal(BREEDS.retrievers.length, 2);
  for (const r of BREEDS.retrievers) assert.ok(r.scale > ITEMS['pet-maltese'].pet.scale && r.scale < 1.6, r.name);
  // Taken off sale, but pets players already own (or get by code) still exist.
  for (const id of ['pet-shiba', 'pet-chinchilla', 'pet-guineapig']) assert.ok(isPet(id), id);
});

test('breed fields never overwrite the animal parts (a café spreads both into one object)', async () => {
  const { BREEDS, makeAnimal } = await import('../src/core/pets.js');
  const parts = Object.keys(makeAnimal('dog', '#e2a85a', '#c98a3e', 1, { earStyle: 'golden' }));
  assert.ok(parts.includes('ears'));
  const defs = [...Object.values(BREEDS).flat(), ...Object.values(ITEMS).filter((i) => i.pet).map((i) => i.pet)];
  for (const b of defs) for (const k of Object.keys(b)) assert.ok(!parts.includes(k), `${b.name}.${k}`);
});

test('pets keep out of the bumper car rink, even when their person drives in it', () => {
  const inside = (x, z) => Math.abs(x - RINK_FENCE.x) < RINK_FENCE.hx - 1e-9 && Math.abs(z - RINK_FENCE.z) < RINK_FENCE.hz - 1e-9;
  assert.ok(RINK_FENCE.hx > RINK.hx && RINK_FENCE.hz > RINK.hz, 'the fence takes in the rail');
  // A point inside goes out the nearest side; outside stays put.
  assert.deepEqual(keepOut(RINK.x - RINK.hx + 0.2, RINK.z, [RINK_FENCE]), [RINK_FENCE.x - RINK_FENCE.hx, RINK.z]);
  assert.deepEqual(keepOut(0, 0, [RINK_FENCE]), [0, 0]);
  assert.deepEqual(keepOut(RINK.x, RINK.z, null), [RINK.x, RINK.z]);
  const id = Object.keys(ITEMS).find((k) => isPet(k));
  const pet = new Companion(id, ITEMS[id].pet);
  pet.fences = [RINK_FENCE];
  pet.place(RINK.x - RINK.hx - 3, RINK.z, Math.PI / 2);
  // Their person gets in a car and drives round the floor for a while.
  for (let t = 0; t < 30; t += 1 / 30) {
    const owner = { x: RINK.x + Math.sin(t) * (RINK.hx - 1), z: RINK.z + Math.cos(t * 0.7) * (RINK.hz - 1), ry: t, y: 0 };
    pet.update(1 / 30, owner, false, false);
    const r = pet.root.position;
    assert.ok(!inside(r.x, r.z), `pet outside the rail at t=${t.toFixed(2)} (${r.x.toFixed(2)}, ${r.z.toFixed(2)})`);
  }
  // No fences (any other room): walks right up to its person as before.
  const free = new Companion(id, ITEMS[id].pet);
  free.place(RINK.x - RINK.hx - 3, RINK.z, Math.PI / 2);
  for (let t = 0; t < 10; t += 1 / 30) free.update(1 / 30, { x: RINK.x, z: RINK.z, ry: 0, y: 0 }, false, false);
  assert.ok(inside(free.root.position.x, free.root.position.z));
});

test('a pet poops about 3 times (2–4) per 3-hour game day of walking, never in bursts', () => {
  assert.ok(POOP_EVERY[0] >= 45 * 60 && POOP_EVERY[1] <= 90 * 60);
  const id = Object.keys(ITEMS).find((k) => isPet(k));
  for (const r of [0, 0.5, 0.999]) {
    const pet = new Companion(id, ITEMS[id].pet);
    pet.poopAt = nextPoopAt(() => r);
    pet.place(0, 0, 0);
    // Walk in a big circle for 3 hours (big steps: dt 0.5 s).
    let n = 0, last = -Infinity, gap = Infinity;
    for (let t = 0; t < 3 * 3600; t += 0.5) {
      if (pet.update(0.5, { x: Math.sin(t / 60) * 300, z: Math.cos(t / 60) * 300, ry: t / 60, y: 0 }, false, true)) {
        n++; gap = Math.min(gap, t - last); last = t;
      }
    }
    assert.ok(n >= 2 && n <= 4, `poops in 3 h: ${n}`);
    assert.ok(gap >= POOP_EVERY[0] - 1, `poops too close: ${gap}s`);
  }
});

test('the parrot shop: a grey parrot to adopt at real prices, a perch and a cage, birds on their stands', async () => {
  const { readFileSync } = await import('node:fs');
  const { ITEMS } = await import('../src/core/inventory.js');
  const { BREEDS, Pets, makeAnimal } = await import('../src/core/pets.js');
  const { perchPlaces } = await import('../src/game/bird-shop.js');
  const { PET_SPOTS } = await import('../src/core/furniture-pets.js');
  const THREE = await import('three');
  const shop = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores.find((s) => s.id === 'cheonggye-parrot-shop');
  assert.equal(shop.district, 'dongmyo');
  assert.deepEqual(shop.adopt.map((a) => a.pet), ['pet-greyparrot']);
  const prices = Object.values(ITEMS).filter((i) => i.pet).map((i) => i.price ?? i.coins ?? 0);
  assert.equal(ITEMS['pet-greyparrot'].pet.kind, 'bird');
  assert.deepEqual(shop.products.map((p) => [p.furniture, p.price]), [['f-bird-perch', 150000], ['f-bird-cage', 350000]]);
  assert.ok(prices.length > 3);
  const a = makeAnimal('bird', '#999', '#c33');
  assert.equal(a.wings.length, 2);
  assert.equal(a.legs.length, 2);
  // Four stands, inside the room, apart from each other; a bird on one stays there.
  const places = perchPlaces(9, 8);
  assert.equal(places.length, BREEDS.parrots.length + shop.adopt.length);
  for (const [x, z] of places) assert.ok(Math.abs(x) < 4.5 - 0.3 && Math.abs(z) < 4 - 0.3);
  const y = PET_SPOTS['f-bird-perch'].spots[0].at[1];
  const pets = new Pets(new THREE.Scene(), { w: 9, d: 8 }, () => false, 'parrots', 0, BREEDS.parrots.map((b, i) => ({ ...b, perch: [places[i][0], y, places[i][1], places[i][2]] })));
  for (let i = 0; i < 600; i++) pets.update(0.05, { x: 0, z: 0 });
  pets.list.forEach((p, i) => assert.deepEqual([p.root.position.x, p.root.position.y, p.root.position.z], [places[i][0], y, places[i][1]], p.name + ' is on its perch'));
});
