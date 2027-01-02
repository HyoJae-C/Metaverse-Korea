// Home decorating: pieces can't be put down on top of each other or on
// you, and a first home starts with a few basics that all fit the room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { furnitureById, furnitureCollider, pieceBlocked, starterLayout } from '../src/core/furniture.js';
import '../src/core/furniture-shop.js'; // (how the shops' pieces are drawn)

test('a piece on top of another is blocked; apart, or a rug, is not', () => {
  const bed = { id: 'bed', x: 0, z: 0, ry: 0 };
  assert.equal(pieceBlocked({ id: 'sofa', x: 0.3, z: 0.2, ry: 0 }, [bed]), true);
  assert.equal(pieceBlocked({ id: 'sofa', x: 3, z: 0, ry: 0 }, [bed]), false);
  assert.equal(pieceBlocked({ id: 'rug', x: 0, z: 0, ry: 0 }, [bed]), false); // rugs go under things
  assert.equal(pieceBlocked(bed, [bed, { id: 'rug', x: 0, z: 0, ry: 0 }]), false);
  // Rotated: a 1.8 m sofa turned 90° next to the bed fits side by side.
  assert.equal(pieceBlocked({ id: 'sofa', x: 1.3, z: 0, ry: Math.PI / 2 }, [bed]), false);
  assert.equal(pieceBlocked({ id: 'sofa', x: 1.3, z: 0, ry: 0 }, [bed]), true);
});

test('a piece where you stand is blocked', () => {
  assert.equal(pieceBlocked({ id: 'table', x: 0, z: 0, ry: 0 }, [], { x: 0.5, z: 0 }), true);
  assert.equal(pieceBlocked({ id: 'table', x: 0, z: 0, ry: 0 }, [], { x: 2, z: 0 }), false);
});

test('the starter room fits the apartment, overlaps nothing and keeps the door clear', () => {
  const w = 14, d = 11;
  const items = starterLayout(w, d);
  assert.ok(items.length >= 6);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'one of each');
  for (const it of items) {
    assert.ok(furnitureById(it.id) && !furnitureById(it.id).item, it.id + ' is a free basic');
    assert.equal(pieceBlocked(it, items), false, it.id + ' overlaps');
    const c = furnitureCollider(it);
    for (const [x, z] of c?.p || []) {
      assert.ok(Math.abs(x) <= w / 2 && Math.abs(z) <= d / 2, it.id + ' inside the room');
      assert.ok(z < d / 2 - 2.5, it.id + ' clear of the door');
    }
  }
});

test('the Euljiro furniture shops: every new piece is an item, sold in exactly one shop, with a receipt-ready price', async () => {
  const { readFileSync } = await import('node:fs');
  const { SHOP_FURNITURE_IDS, FURNITURE } = await import('../src/core/furniture.js');
  const { ITEMS } = await import('../src/core/inventory.js');
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  const shops = stores.filter((s) => ['eulji-somok', 'eulji-sarangbang', 'eulji-retro', 'eulji-sound', 'saebyeok-living', 'saebyeok-bedroom', 'gyeol-wood', 'kkotjam-beds', 'teheran-appliances', 'eulji-divider', 'neugeut-afternoon', 'danjang-dressroom', 'white-mood-living', 'fullpower-gaming', 'teheran-tv', 'sallang-curtains', 'haetbit-blinds', 'kkuljam-pajamas', 'memodury-camera', 'snap-frame-photo'].includes(s.id));
  assert.equal(shops.length, 20); // (Kkuljam Pajamas: its two body pillows beside the pajamas, Yozi 2026-12-10; the photo frames at the camera shop and Sinchon's photo studio, Yozi 2026-12-24)
  // (…and the dog house and the cat tower at two animal cafés, core/furniture-pets.js.)
  const sold = [...shops.flatMap((s) => s.products.filter((q) => q.furniture)), ...stores.filter((s) => s.pets || s.birds).flatMap((s) => s.products.filter((q) => q.furniture))]; // (and the perch and the cage at the parrot shop)
  assert.equal(sold.length, SHOP_FURNITURE_IDS.length);
  for (const [id] of SHOP_FURNITURE_IDS) {
    assert.ok(FURNITURE.find((f) => f.id === id && f.item === id), id);
    assert.ok(ITEMS[id]?.furniture, id);
    const p = sold.filter((q) => q.furniture === id);
    assert.equal(p.length, 1, id);
    assert.ok(p[0].price > 0 && p[0].name.en && p[0].name.ko && p[0].desc.en, id);
  }
});

test('the free basics are the worn ones', () => {
  for (const id of ['bed', 'sofa', 'chair', 'table', 'desk', 'shelf', 'tv', 'lamp', 'plant', 'rug']) {
    const f = furnitureById(id);
    assert.ok(f && !f.item, id + ' stays free');
    assert.match(f.name.ko, /낡은|삐걱|흔들|시든|닳은/, id);
  }
});

test('each furniture shop sells three pieces', async () => {
  const { readFileSync } = await import('node:fs');
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  // (Yozi 2026-11-22 picked five pieces: the dressing room sells its two.)
  // (The animal cafés sell one piece each beside their snacks: the dog house and the cat tower, core/furniture-pets.js.)
  // (Kkuljam Pajamas sells its four pajamas and the body pillow in two colours, Yozi 2026-12-10.)
  const own = { 'danjang-dressroom': 2, 'cheonggye-parrot-shop': 2, 'kkuljam-pajamas': 6, 'neugeut-afternoon': 5, 'saebyeok-living': 5, 'eulji-sarangbang': 5, 'eulji-retro': 5, 'eulji-sound': 4, 'teheran-appliances': 4, 'fullpower-gaming': 5, 'saebyeok-bedroom': 4 }; // (January's six: core/furniture-fun.js) (winter's seven new pieces went to shops there already were, Yozi 2026-12-26)
  // (the parrot shop: a perch and a cage)
  for (const s of stores.filter((st) => !st.pets && st.products?.some((p) => p.furniture?.startsWith('f-')))) assert.equal(s.products.length, own[s.id] ?? 3, s.id);
  assert.deepEqual(stores.filter((st) => st.pets).flatMap((st) => st.products.filter((p) => p.furniture).map((p) => st.id + ':' + p.furniture)), ['nyang-cat-cafe:f-cat-tower', 'big-paws-dog-cafe:f-dog-house']);
});

test('long sofas and benches seat two, beds lie two, cushions sit on the floor', async () => {
  const { furnitureSeats } = await import('../src/core/furniture.js');
  const n = (id) => furnitureSeats({ id, x: 0, z: 0, ry: 0 });
  for (const id of ['sofa', 'f-retro-sofa', 'f-modular', 'f-wood-bench']) assert.equal(n(id).length, 2, id);
  for (const id of ['bed', 'f-fabric-bed', 'f-flower-bed', 'f-cloud-bed', 'f-bear-bed']) { assert.equal(n(id).length, 2, id); assert.ok(n(id).every((s) => s.lie && s.bed), id); }
  assert.ok(n('f-bangseok').length === 2 && n('f-bangseok').every((s) => s.mat && s.cushion));
  for (const id of ['chair', 'f-steel-stool', 'f-beanbag', 'f-rocking']) assert.equal(n(id).length, 1, id);
  for (const id of ['table', 'f-najeon']) assert.equal(n(id).length, 0, id);
  // A hammock lies one; at the vanity you sit on the stool in front, facing the mirror.
  const [h] = n('f-hammock');
  assert.ok(n('f-hammock').length === 1 && h.lie && h.bed);
  const v = furnitureSeats({ id: 'f-vanity', x: 0, z: 0, ry: 0 });
  assert.ok(v.length === 1 && Math.abs(v[0].ry - Math.PI) < 1e-9 && v[0].z > 0.1, 'stool in front, facing back');
  for (const id of ['f-low-table', 'f-grand-clock', 'f-clothes-rack']) assert.equal(n(id).length, 0, id);
  // Turned a quarter: the two places stay side by side along the piece.
  const [a, b] = furnitureSeats({ id: 'sofa', x: 5, z: 5, ry: Math.PI / 2 });
  assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(Math.abs(a.z - b.z) - 0.9) < 1e-9);
});

test('a piece set down right against you is refused, so you can always walk away', async () => {
  const { pieceBlocked, WHO_R } = await import('../src/core/furniture.js');
  assert.ok(WHO_R > 0.35); // more than a player's radius
  const stool = { id: 'f-steel-stool', x: 0, z: 0, ry: 0 }; // 0.4 × 0.4
  assert.ok(pieceBlocked(stool, [], { x: 0.55, z: 0 }), 'touching the player');
  assert.ok(!pieceBlocked(stool, [], { x: 0.75, z: 0 }), 'a step away');
});

test('both places on a bed against a wall can be reached from one side', async () => {
  const { furnitureSeats, furnitureById } = await import('../src/core/furniture.js');
  for (const id of ['bed', 'f-fabric-bed', 'f-flower-bed', 'f-cloud-bed', 'f-bear-bed']) {
    const [w, d] = furnitureById(id).size;
    const seats = furnitureSeats({ id, x: 0, z: 0, ry: 0 });
    const side = { x: w / 2 + 0.5, z: 0.3 }; // standing beside it (the other side is the wall)
    for (const s of seats) assert.ok(Math.hypot(side.x - s.x, side.z - s.z) - (s.reach || 0) < 1.3, id); // (main.js nearestSeat: 1.3 m)
    for (const s of seats) assert.ok(s.stand[1] > d / 2, id + ': get up at the foot');
  }
});

test('small things stand on a table, go with it, and only bump into things on the same top', async () => {
  const { topUnder, ridersOf, placeRiders, pieceBlocked, furnitureCollider, isSmall, TOPS } = await import('../src/core/furniture.js');
  const table = { id: 'table', x: 2, z: 1, ry: 0 };
  const lamp = { id: 'lamp-moon', x: 2.2, z: 1.1, ry: 0 };
  assert.ok(isSmall('lamp-moon') && !isSmall('bed'));
  assert.equal(topUnder(lamp, [table]).y, TOPS.table);
  assert.equal(topUnder({ ...lamp, x: 4 }, [table]), null, 'off the table: the floor');
  assert.equal(topUnder({ id: 'f-najeon', x: 2, z: 1, ry: 0 }, [table]), null, 'a wardrobe never goes on a table');
  lamp.y = TOPS.table;
  assert.ok(!pieceBlocked(lamp, [table]), 'on the table, not in its way');
  assert.equal(furnitureCollider(lamp), null, 'the table blocks you, not the lamp on it');
  const bear = { id: 'plush-bear-small', x: 2.25, z: 1.1, ry: 0, y: TOPS.table };
  assert.ok(pieceBlocked(bear, [table, lamp]), 'two things in one spot on the table');
  // Turn the table a quarter: the lamp turns with it.
  const riders = ridersOf(table, [table, lamp]);
  assert.equal(riders.length, 1);
  table.ry = Math.PI / 2;
  placeRiders(table, riders);
  assert.ok(Math.abs(lamp.x - 2.1) < 1e-9 && Math.abs(lamp.z - 0.8) < 1e-9, `${lamp.x},${lamp.z}`);
});

test('a lamp switched off dims its glow', async () => {
  const { buildFurniture } = await import('../src/core/furniture.js');
  const colors = (g) => { const out = []; g.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial) out.push(o.material.color.getHex()); }); return out; };
  const on = colors(buildFurniture('lamp-moon')), off = colors(buildFurniture('lamp-moon', { off: true }));
  assert.ok(on.length && on.length === off.length);
  assert.ok(off.every((c, i) => c < on[i]));
  assert.deepEqual(colors(buildFurniture('lamp-moon')), on, 'the shared glow materials are untouched');
});

test('chandeliers hang from the ceiling: over a table or a bed, never in your way, only another chandelier blocks one', async () => {
  const { furnitureById, furnitureCollider, pieceBlocked, outsideRoom, hangs, hangY, isLamp } = await import('../src/core/furniture.js');
  const { ITEMS } = await import('../src/core/inventory.js');
  const { readFileSync } = await import('node:fs');
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  const shop = stores.find((s) => s.id === 'chandelier-house');
  assert.equal(shop.products.length, 3);
  for (const p of shop.products) {
    const id = p.furniture;
    assert.ok(hangs(id) && isLamp(id) && furnitureById(id)?.item === id && ITEMS[id]?.lamp, id);
    assert.ok(p.price >= 100000 && p.price <= 300000, id);
    const it = { id, x: 0, z: 0, ry: 0 };
    assert.equal(furnitureCollider(it), null, 'walk under it');
    assert.ok(!pieceBlocked(it, [{ id: 'bed', x: 0, z: 0, ry: 0 }], { x: 0, z: 0 }), 'over a bed, over you');
    assert.ok(!pieceBlocked({ id: 'table', x: 0, z: 0, ry: 0 }, [it]), 'a table goes under it');
    assert.ok(outsideRoom({ ...it, x: 4.4 }, 9, 8), 'still inside the walls');
    // In the smallest home (3.6 m) its bottom is well over a head, and it reaches the ceiling.
    const g = new (await import('three')).Box3().setFromObject((await import('../src/core/furniture.js')).buildFurniture(id));
    assert.ok(hangY(id, 3.6) >= 2.3 && Math.abs(g.max.y + hangY(id, 3.6) - 3.6) < 0.02, id + ' meets the ceiling');
  }
  const [a, b] = shop.products.map((p) => p.furniture); // (two chandeliers can't share a spot)
  assert.ok(pieceBlocked({ id: a, x: 0, z: 0, ry: 0 }, [{ id: b, x: 0.3, z: 0, ry: 0 }]), 'two chandeliers in one place');
  assert.equal(hangY('table', 3.6), 0);
});

test('the switch by the door and the home\'s own ceiling light (no party lights, Yozi 2026-12-06)', async () => {
  const { readFileSync } = await import('node:fs');
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  assert.ok(!stores.some((s) => s.products?.some((p) => p.furniture === 'lamp-disco-ball')), 'no mirror ball for sale');
  const { createHomeLights } = await import('../src/game/home-lights.js');
  const THREE = await import('three');
  const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 2);
  scene.add(hemi);
  const L = createHomeLights(), built = { scene, room: { w: 9, d: 8, h: 3.6 }, exit: { x: 0, z: 3.1 } };
  L.open(built, false);
  const ceiling = scene.getObjectByName('ceiling-light');
  assert.ok(ceiling && Math.abs(ceiling.position.y - 3.6) < 1e-6 && L.ceilingShown, 'a ceiling light up at the ceiling');
  const by = { x: 2.1, z: 3.3 };
  const acts = L.acts(by, () => {});
  assert.equal(acts.length, 1, 'one choice: the room lights');
  assert.equal(L.acts({ x: -3, z: -3 }, () => {}).length, 0, 'away from the door');
  acts[0].run();
  assert.ok(L.dark && hemi.intensity < 1, 'lights off: the room goes dark');
  L.acts(by, () => {})[0].run();
  assert.ok(!L.dark && hemi.intensity === 2, 'and back on');
  // Lamps light their own reach, only while the room's lights are off.
  const { lampReach } = await import('../src/game/home-lights.js');
  assert.ok(lampReach('lamp-chandelier') > lampReach('lamp-arc') && lampReach('lamp-arc') > lampReach('lamp-desk') && lampReach('lamp-desk') > lampReach('lamp-candle') && lampReach('table') === 0);
  const lamps = [{ id: 'lamp-arc', x: 2, z: -2, ry: 0 }, { id: 'lamp-desk', x: -3, z: 1, ry: 0, off: true }, ...[0, 1, 2, 3].map((i) => ({ id: 'lamp-candle', x: i, z: 3, ry: 0 })), { id: 'lamp-chandelier', x: 3, z: 2, ry: 0 }];
  L.refresh(lamps);
  assert.equal(L.lampLights.length, 0, 'room lights on: the lamps add nothing');
  L.acts(by, () => {})[0].run();
  assert.equal(L.lampLights.length, 4, 'four lights at most');
  assert.deepEqual(L.lampLights.slice(0, 2).map((l) => [l.x, l.z, l.reach]), [[3, 2, 5.5], [2, -2, 4]], 'the farthest-reaching first; a lamp that is off gives none');
  assert.ok(L.lampLights[0].y > 2.5 && L.lampLights[1].y < 2, 'a chandelier lights from the ceiling, a stand from its shade');
  lamps[0].x = 1; L.tick();
  hemi.intensity = 1; L.tick(); // (the room's own light changes with the hour: still switched off)
  assert.ok(Math.abs(hemi.intensity - 0.05) < 1e-9, 'the hour changes the light: the switch still holds');
  hemi.intensity = 2; L.tick();
  assert.equal(L.lampLights[1].x, 1, 'a carried lamp takes its light along');
  assert.equal(scene.children.filter((o) => o.isPointLight).length, 4, 'the same four lights all along');
  L.acts(by, () => {})[0].run();
  assert.equal(L.lampLights.length, 0);
  L.refresh([{ id: 'lamp-chandelier', x: 0.3, z: 0, ry: 0 }]);
  assert.ok(!L.ceilingShown, 'a chandelier in the middle takes its place');
  L.refresh([{ id: 'lamp-chandelier', x: 3, z: 2, ry: 0 }]);
  assert.ok(L.ceilingShown, 'one off to the side leaves it');
  L.open(built, true);
  assert.equal(L.acts(by, () => {}).length, 0, 'a visitor has no switch');
  // A visitor sees the room as its owner has it (Yozi 2026-12-06).
  assert.equal(hemi.intensity, 2, 'lit until the owner\'s game says otherwise');
  L.show(true);
  assert.ok(L.dark && Math.abs(hemi.intensity - 0.1) < 1e-9, 'the owner switched the lights off: dark for the visitor too');
  L.show(false);
  assert.ok(!L.dark && hemi.intensity === 2, 'and on again');
  const { lightMsg, parseVisitMsg } = await import('../src/game/home-visits.js');
  assert.deepEqual(parseVisitMsg(lightMsg(true)), { lt: false });
  assert.deepEqual(parseVisitMsg(lightMsg(false)), { lt: true });
  assert.equal(parseVisitMsg('hv:lt:2'), null);
  L.close();
  assert.equal(hemi.intensity, 2, 'leaving puts the room back');
  assert.ok(!scene.getObjectByName('ceiling-light'), 'and takes the ceiling light away');
});

test('blinds and curtains: one over each window, opened and closed at the window, three a shop in Gangnam', async () => {
  const { furnitureById, buildFurniture, furnitureCollider, pieceBlocked } = await import('../src/core/furniture.js');
  const { COVER_Y, WINDOW, coverKind, hangOnWindow, windowOf, windowsOf } = await import('../src/core/window-covers.js');
  const { ITEMS } = await import('../src/core/inventory.js');
  const { readFileSync } = await import('node:fs');
  const THREE = await import('three');
  const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
  const shops = ['sallang-curtains', 'haetbit-blinds'].map((id) => stores.find((s) => s.id === id));
  const room = { w: 14, d: 11, h: 3.6 };
  for (const [shop, kind] of [[shops[0], 'curtain'], [shops[1], 'blind']]) {
    assert.equal(shop.district, 'gangnam');
    assert.equal(shop.products.length, 3, shop.id);
    for (const p of shop.products) {
      const id = p.furniture, f = furnitureById(id);
      assert.ok(coverKind(id) === kind && f.window === kind && f.wall && ITEMS[id]?.furniture && p.price >= 50000 && p.price <= 150000, id);
      // Closed it covers the whole frame; open it leaves most of the pane clear.
      const box = (off) => new THREE.Box3().setFromObject(buildFurniture(id, { off }));
      const shut = box(false);
      assert.ok(shut.max.x - shut.min.x >= WINDOW.w && COVER_Y + shut.max.y >= WINDOW.y + WINDOW.h / 2 && COVER_Y + shut.min.y <= WINDOW.y - WINDOW.h / 2, id + ' covers the frame');
      const it = { id, x: -1, z: 0, ry: 1 };
      assert.equal(hangOnWindow(it, room), 0, 'the nearer window');
      assert.deepEqual([it.x, it.ry, it.y], [windowsOf(room)[0], 0, COVER_Y]);
      assert.ok(it.z < -room.d / 2 + 0.3 && it.z > -room.d / 2 + 0.12, 'in front of the pane, by the wall');
      assert.equal(windowOf({ ...it, x: 3 }, room), 1);
      assert.equal(furnitureCollider(it), null, 'nothing to walk into');
      assert.ok(!pieceBlocked({ id: 'bed', x: it.x, z: it.z + 1, ry: 0 }, [it]), 'a bed goes under the window');
      assert.ok(pieceBlocked({ ...it }, [it, { ...it }].slice(1)), 'two covers on one window: no');
      assert.ok(!pieceBlocked({ ...it, x: windowsOf(room)[1] }, [it]), 'one on each window');
    }
  }
  // Open, a blind is gathered at the top and curtains at the sides.
  const h = (id, off) => { const b = new THREE.Box3().setFromObject(buildFurniture(id, { off })); return b.max.y - b.min.y; };
  for (const id of ['f-blind-white', 'f-blind-wood', 'f-blind-bamboo']) assert.ok(h(id, true) < 1.1 && h(id, false) > 1.7, id);
  // A closed cover takes its window's light off the floor (game/home-lights.js).
  const { createHomeLights } = await import('../src/game/home-lights.js');
  const scene = new THREE.Scene(), patches = [0, 1].map((n) => { const m = new THREE.Mesh(); m.name = 'window-light-' + n; scene.add(m); return m; });
  const L = createHomeLights();
  L.open({ scene, room, exit: { x: 0 } }, false);
  const blind = hangOnWindow({ id: 'f-blind-white', x: 3, z: 0, ry: 0 }, room) === 1 && { id: 'f-blind-white', x: windowsOf(room)[1], z: -5.3, ry: 0 };
  L.refresh([blind]);
  assert.deepEqual(patches.map((m) => m.visible), [true, false]);
  L.refresh([{ ...blind, off: true }]);
  assert.deepEqual(patches.map((m) => m.visible), [true, true], 'raised: the light is back');
  L.refresh([blind]);
  L.close();
  assert.deepEqual(patches.map((m) => m.visible), [true, true]);
});

test('lights on at night: the room is nearly as bright as by day, and the switch shows in the dark', async () => {
  const { createHomeLights } = await import('../src/game/home-lights.js');
  const THREE = await import('three');
  // The room at night, as core/home-view.js leaves it: dim and blue.
  const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(0x8fa2e6, 0xd9c7b0, 0.7), amb = new THREE.AmbientLight(0x9fb0e8, 0.35), lamp = new THREE.PointLight(0xffe2b8, 20, 18);
  scene.add(hemi, amb, lamp);
  const L = createHomeLights(), built = { scene, room: { w: 9, d: 8, h: 3.6 }, exit: { x: 0, z: 3.1 } };
  L.open(built, false);
  assert.ok(hemi.intensity > 1.5 && amb.intensity > 0.5 && lamp.intensity > 22, 'lit: close to the day\'s 1.7, 0.6 and 25');
  assert.equal(hemi.color.getHexString(), 'fff6e8', 'and warm, not the night\'s blue');
  const by = { x: 2.1, z: 3.3 };
  L.acts(by, () => {})[0].run();
  assert.ok(Math.abs(hemi.intensity - 0.7 * 0.05) < 1e-9 && hemi.color.getHexString() === '8fa2e6', 'off: 5% of the night\'s own light');
  hemi.intensity = 1.7; hemi.color.set(0xfff6e8); L.tick(); // (morning comes)
  L.acts(by, () => {})[0].run();
  assert.equal(hemi.intensity, 1.7, 'by day the room\'s own light stands');
  // The switch: unlit (seen in the dark), and big enough to find.
  const plate = scene.children.find((o) => o.isGroup && o.children.length === 4 && o.position.y < 2);
  assert.ok(plate && plate.children.every((m) => m.material.isMeshBasicMaterial));
  assert.ok(new THREE.Box3().setFromObject(plate).getSize(new THREE.Vector3()).y >= 0.3);
  assert.equal(L.acts({ x: 2.1, z: 2.2 }, () => {}).length, 1, 'from a step back too');
  L.close();
  assert.ok(hemi.intensity === 1.7 && lamp.intensity === 20, 'leaving puts the room back');
});
