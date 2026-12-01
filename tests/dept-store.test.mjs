// MODU Department Store (core/dept-store.js, data/luxe-wear.js): five floors
// (1F beauty, 2F casual, 3F women, 4F men, 5F sport), three made-up brands
// a floor, each floor's products along its own brand's wall, and the new
// luxury clothes sold there only, at their wardrobe price.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import PACK from '../src/data/characters/kaykit2.js';
import { ITEMS } from '../src/core/inventory.js';
import { skirtById } from '../src/data/skirts.js';
import { LUXE } from '../src/data/luxe-wear.js';
import { deptSpots, deptFloors, ROOM_DEPT, DEPT_LIFT } from '../src/core/dept-store.js';
import { museumFloorStore } from '../src/core/museum.js';

const STORES = JSON.parse(readFileSync('public/regions/another-seoul/stores.json', 'utf8')).stores;
const dept = STORES.find((s) => s.id === 'haneul-dept');

test('renamed MODU Department Store (모두백화점), five floors in the order Yozi asked for', () => {
  assert.equal(dept.name.ko, '모두백화점');
  assert.equal(dept.name.en, 'MODU Department Store');
  assert.equal(dept.workshop, 'dept');
  assert.deepEqual(dept.floors.map((f) => f.floor), [1, 2, 3, 4, 5]);
  assert.deepEqual(dept.floors.map((f) => f.name.ko), ['뷰티·잡화', '캐주얼', '여성복', '남성복', '스포츠웨어']);
  for (const f of dept.floors) assert.equal(f.brands.length, 3, `${f.floor}F: back, left and right boutiques`);
  const songpa = readFileSync('public/regions/another-seoul/districts/songpa.json', 'utf8');
  assert.ok(songpa.includes('"title": "MODU"') && !songpa.includes('HANEUL Department'));
  assert.equal(deptFloors(dept, 'ko').length, 5);
  assert.equal(deptFloors(dept, 'ko')[2].lines[0], '여성복');
});

test('each floor shows only its own products, the ground floor too', () => {
  const ids = new Set();
  for (const { floor } of dept.floors) {
    const st = museumFloorStore(dept, floor);
    assert.equal(st.floor, floor);
    assert.ok(st.products.length > 0, `${floor}F`);
    for (const p of st.products) { assert.equal(p.floor, floor); ids.add(p.id); }
    assert.equal(museumFloorStore(st, floor), st, 'the same store each time (its room is cached)');
  }
  assert.equal(ids.size, dept.products.length, 'every product is on one floor');
  assert.equal(museumFloorStore(dept, 1).id, dept.id, 'the ground floor keeps the store id (gifts, missions)');
  assert.equal(museumFloorStore(dept, 3).id, 'haneul-dept-3f');
});

test('a product stands against its own brand\'s wall, inside the room, none on top of another', () => {
  const { w, d } = ROOM_DEPT;
  for (const { floor } of dept.floors) {
    const st = museumFloorStore(dept, floor);
    const spots = deptSpots(st);
    assert.equal(spots.length, st.products.length);
    st.products.forEach((p, i) => {
      const [x, z, ry] = spots[i];
      assert.ok(Math.abs(x) < w / 2 && Math.abs(z) < d / 2, `${p.id} inside`);
      if (p.brand === 0) assert.ok(z < -d / 2 + 2 && ry === 0, `${p.id} on the back wall`);
      else assert.ok((p.brand === 1 ? x < -w / 2 + 2 : x > w / 2 - 2) && z > -11 && z < 3, `${p.id} in its side boutique`);
    });
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      assert.ok(Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]) >= 2.9, `${floor}F: stands ${i} and ${j} apart`);
    }
  }
  assert.ok(Math.abs(DEPT_LIFT.x) < w / 2 && DEPT_LIFT.z + 0.6 < d / 2 - 0.5, 'you step out of the lift inside the room');
  assert.equal(dept.products.filter((p) => p.floor === 1 && p.brand === 0).length, 0, '1F back: the makeup counter');
  assert.equal(dept.lipFamily, 'mixed');
});

test('the luxury clothes: new shapes, two colours at most, sold here only, at their wardrobe price', () => {
  assert.equal(LUXE.length, 20);
  const shapes = new Map();
  for (const l of LUXE) shapes.set(l.def, (shapes.get(l.def) || 0) + 1);
  for (const n of shapes.values()) assert.ok(n <= 2, 'at most two colours of one shape');
  const sold = STORES.flatMap((s) => (s.products || []).map((p) => p.item)).filter(Boolean);
  for (const l of LUXE) {
    const p = dept.products.find((q) => q.item === 'outfit-' + l.id);
    assert.ok(p, l.id);
    assert.equal(p.floor, l.floor);
    assert.equal(p.tryOn.model, l.id);
    assert.equal(ITEMS[p.item].price, p.price);
    assert.ok(p.price >= 250000 && p.price <= 1500000, `${l.id} ₩${p.price}`);
    assert.equal(sold.filter((x) => x === p.item).length, 1, `${l.id} in one shop only`);
    assert.equal(PACK.models[l.id].url, PACK.models.basic.url, 'keeps your face');
    for (const k of ['en', 'ko', 'ja', 'zh']) assert.ok(l.name[k], `${l.id} ${k}`);
    if (l.dress) { assert.equal(PACK.models[l.id].skirt, l.id); assert.ok(skirtById(l.id)); assert.equal(p.tryOn.skirt, null); }
  }
  // More for everyone and for men than only for women (item-design-direction).
  assert.ok(LUXE.filter((l) => l.floor === 3).length <= LUXE.length / 3);
});
