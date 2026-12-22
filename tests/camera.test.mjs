import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMERAS, CAMERA_ITEMS, DEV_PRICE, ALBUM_MAX, cameraEntry, filmEntry, cantLoad, loaded, unloaded, cameraHeld } from '../src/core/camera.js';
import { LocalCameraLab, LOOKS, CAMERA_LOOK, applyLook, zoomFov, frameFov, frameSize, newRequestId, okPicture } from '../src/core/camera-lab.js';
import { Bag } from '../src/core/bag.js';
import { STRINGS } from '../src/i18n/strings.js';
const PACKS = Object.fromEntries(await Promise.all(['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'].map(async (l) => [l, (await import(`../src/i18n/camera/${l}.js`)).default])));

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const wallet = (coins) => ({ coins, spend(n) { if (n > this.coins) return false; this.coins -= n; return true; } });
const JPEG = 'data:image/jpeg;base64,AAAA';
const R = '11111111-1111-4111-8111-111111111111';

test('three cameras: the disposable has no zoom, the Insta 2x, the Pro 5x and the biggest print', () => {
  assert.deepEqual(Object.keys(CAMERAS), ['disp', 'insta', 'pro']);
  assert.deepEqual([CAMERAS.disp.zoom[1], CAMERAS.insta.zoom[1], CAMERAS.pro.zoom[1]], [1, 2, 5]);
  assert.ok(CAMERAS.pro.w * CAMERAS.pro.h > CAMERAS.insta.w * CAMERAS.insta.h);
  assert.equal(CAMERAS.insta.w, CAMERAS.insta.h); // a square instant print
});

test('prices and shots as Yozi set them (2026-11-30), the same in the game, the shop and the SQL', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(CAMERA_ITEMS).map(([k, v]) => [k, [v.price, v.shots]])), {
    'cam-disp': [8000, 10], 'cam-insta': [100000, 0], 'cam-pro': [600000, 0], 'film-insta': [4000, 5], 'film-roll': [5000, 15],
  });
  assert.equal(DEV_PRICE, 2000);
  assert.equal(ALBUM_MAX, 100);
  const shop = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores.find((s) => s.id === 'memodury-camera');
  for (const [id, it] of Object.entries(CAMERA_ITEMS)) assert.equal(shop.products.find((p) => p.camera === id).price, it.price, id);
  assert.equal(shop.products.find((p) => p.camera === 'lab').price, DEV_PRICE);
  const sql = readFileSync(new URL('../supabase/080_cameras.sql', import.meta.url), 'utf8');
  for (const [id, it] of Object.entries(CAMERA_ITEMS)) assert.ok(sql.includes(`('${id}', ${it.price}, ${it.shots})`), id);
  assert.ok(sql.includes("('dev', 2000, 0)") && sql.includes("('dev_hours', 0, 24)") && sql.includes("('album', 0, 100)"));
});

test('bag entries: a camera and a pack of film survive a save, junk does not', () => {
  assert.deepEqual(cameraEntry({ kind: 'camera', c: 'pro', roll: R, left: 7, x: 1 }), { kind: 'camera', c: 'pro', roll: R, left: 7 });
  assert.deepEqual(cameraEntry({ c: 'insta' }), { kind: 'camera', c: 'insta', roll: null, left: 0 });
  assert.equal(cameraEntry({ c: 'disp' }), null); // a disposable is its film
  assert.equal(cameraEntry({ c: 'gold' }), null);
  assert.equal(cameraEntry({ c: 'pro', roll: R, left: 9999 }).left, 40);
  assert.equal(filmEntry({ f: 'roll', roll: 'nope', left: 15 }), null);
  assert.equal(filmEntry({ f: 'roll', roll: R, left: 0 }), null);
  const bag = new Bag(mem());
  assert.ok(bag.add({ kind: 'camera', c: 'disp', roll: R, left: 10 }));
  assert.ok(bag.add({ kind: 'film', f: 'insta', roll: R, left: 5 }));
  assert.deepEqual(bag.list().map((e) => e.kind), ['camera', 'film']);
  assert.equal(cameraHeld(bag.list()[0]), 'camera:disp');
});

test('loading film: the right kind only, and not over a roll with shots left', () => {
  const insta = cameraEntry({ c: 'insta' }), pro = cameraEntry({ c: 'pro' });
  const pack = filmEntry({ f: 'insta', roll: R, left: 5 }), roll = filmEntry({ f: 'roll', roll: R, left: 15 });
  assert.equal(cantLoad(insta, roll), 'kind');
  assert.equal(cantLoad(pro, pack), 'kind');
  assert.equal(cantLoad(cameraEntry({ c: 'disp', roll: R, left: 3 }), roll), 'kind');
  assert.equal(cantLoad(insta, pack), null);
  const full = loaded(pro, roll);
  assert.deepEqual(full, { kind: 'camera', c: 'pro', roll: R, left: 15 });
  assert.equal(cantLoad(full, roll), 'loaded');
  assert.equal(cantLoad({ ...full, left: 0 }, roll), null); // an empty roll makes way
  assert.deepEqual(unloaded(full), { kind: 'camera', c: 'pro', roll: null, left: 0 });
});

test('the counter in this browser: buy, shoot every shot, develop, wait a day, pick up', async () => {
  const w = wallet(20000), lab = new LocalCameraLab(w, mem());
  const id = newRequestId();
  assert.deepEqual(await lab.buy({ requestId: id, item: 'cam-disp', price: 1 }), { error: 'price', price: 8000 });
  assert.deepEqual(await lab.buy({ requestId: id, item: 'cam-disp', price: 8000 }), { charged: true, shots: 10 });
  assert.deepEqual(await lab.buy({ requestId: id, item: 'cam-disp', price: 8000 }), { charged: false, shots: 10 }); // a double tap
  assert.equal(w.coins, 12000);
  assert.deepEqual(await lab.develop({ requestId: newRequestId(), roll: id, price: 2000 }), { error: 'none' }); // nothing on it yet
  const shots = [];
  for (let i = 0; i < 10; i++) { const p = newRequestId(); shots.push(p); assert.equal((await lab.shot({ id: p, roll: id, look: 'disp' })).left, 9 - i); assert.ok(await lab.put(p, JPEG)); }
  assert.equal((await lab.shot({ id: shots[0], roll: id })).left, 0); // the same shot again: counted once
  assert.deepEqual(await lab.shot({ id: newRequestId(), roll: id }), { error: 'empty' }); // never an 11th
  assert.equal((await lab.album()).photos.filter((p) => p.ready).length, 0); // not developed: not to be seen
  const now = Date.now();
  const d = await lab.develop({ requestId: newRequestId(), roll: id, price: 2000 }, null, now);
  assert.equal(d.ready, now + 24 * 3600000);
  assert.equal(w.coins, 10000);
  assert.deepEqual(await lab.shot({ id: newRequestId(), roll: id }), { error: 'sent' });
  assert.deepEqual(await lab.pickup(id, now + 23 * 3600000), { error: 'wait' });
  assert.deepEqual(await lab.pickup(id, now + 24 * 3600000), { ok: true });
  const a = await lab.album();
  assert.equal(a.photos.filter((p) => p.ready && p.src === JPEG).length, 10);
  assert.equal(a.rolls.length, 0);
  assert.ok(await lab.remove(shots[0]));
  assert.equal((await lab.info()).count, 9);
});

test('instant film: every photo is in the album at once, and it is never developed', async () => {
  const lab = new LocalCameraLab(wallet(5000), mem()), id = newRequestId(), p = newRequestId();
  assert.deepEqual(await lab.buy({ requestId: id, item: 'film-insta', price: 4000 }), { charged: true, shots: 5 });
  assert.deepEqual(await lab.buy({ requestId: newRequestId(), item: 'film-roll', price: 5000 }), { error: 'coins' });
  assert.equal((await lab.shot({ id: p, roll: id, look: 'insta' })).left, 4);
  await lab.put(p, JPEG);
  assert.equal((await lab.album()).photos[0].ready, true);
  assert.deepEqual(await lab.develop({ requestId: newRequestId(), roll: id, price: 2000 }), { error: 'instant' });
  assert.ok(!okPicture('data:image/png;base64,AAAA') && !okPicture(JPEG + '"><script>'));
});

test('the album holds 100 photos', async () => {
  const store = mem(), lab = new LocalCameraLab(wallet(0), store), roll = newRequestId();
  store.setItem('mkcam.local', JSON.stringify({ rolls: [{ id: roll, kind: 'insta', shots: 5, used: 0 }], photos: Array.from({ length: 100 }, (_, i) => ({ id: 'p' + i, roll, at: i, src: JPEG })) }));
  assert.deepEqual(await lab.shot({ id: newRequestId(), roll }), { error: 'full' });
});

test('six filters on the Pro; black and white is grey, sunset is warmer than cool', () => {
  assert.deepEqual(Object.keys(LOOKS), ['none', 'bw', 'film', 'vivid', 'cool', 'sunset']);
  const px = (look) => applyLook(new Uint8ClampedArray([200, 120, 60, 255]), 1, 1, { ...look, grain: 0, vig: 0 });
  const bw = px(LOOKS.bw);
  assert.ok(bw[0] === bw[1] && bw[1] === bw[2]);
  assert.ok(px(LOOKS.sunset)[0] - px(LOOKS.sunset)[2] > px(LOOKS.cool)[0] - px(LOOKS.cool)[2]);
  assert.ok(CAMERA_LOOK.disp && CAMERA_LOOK.insta);
});

test('the lens: 5x narrows the angle, and the photo is exactly what the frame holds', () => {
  assert.ok(Math.abs(zoomFov(62, 1) - 62) < 1e-9);
  assert.ok(zoomFov(62, 5) < 14 && zoomFov(62, 5) > 13);
  assert.ok(Math.abs(frameFov(62, 1) - 62) < 1e-9);
  assert.ok(frameFov(62, 0.5) < 62 * 0.6);
  const [w, h] = frameSize(960, 640, 480, 360);
  assert.ok(Math.abs(w / h - 4 / 3) < 0.01 && w <= 960 && h <= 640);
  const [pw, ph] = frameSize(390, 600, 320, 320); // a phone held upright: as wide as it goes
  assert.ok(pw === ph && pw <= 390);
});

test('camera text in every language, with the brand spelled the same', () => {
  for (const [code, s] of Object.entries(STRINGS)) {
    for (const k of Object.keys(STRINGS.en).filter((x) => x.startsWith('cam.'))) assert.ok(s[k], `${code} ${k}`);
    // The words that load with the viewfinder (src/i18n/camera/): every language has every one.
    const late = PACKS[code], lateEn = PACKS.en;
    for (const k of Object.keys(lateEn)) assert.ok(late[k], `${code} ${k} (camera pack)`);
    for (const k of Object.keys(late)) assert.ok(!(k in s) && k in lateEn, `${code} ${k} is in one file only`);
    assert.equal(s['cam.name.insta'], 'meMODUry Insta', code);
    assert.equal(s['cam.name.pro'], 'meMODUry Pro', code);
  }
});

test('every camera word the code asks for is in a language file or the camera pack', async () => {
  const { readFileSync } = await import('node:fs');
  const all = { ...STRINGS.en, ...PACKS.en };
  for (const f of ['src/game/camera.js', 'src/game/camera-kit.js', 'src/ui/shop-ui.js', 'src/core/camera-lab.js']) {
    for (const [, k] of readFileSync(new URL('../' + f, import.meta.url), 'utf8').matchAll(/'(cam\.[A-Za-z.-]+[A-Za-z])'/g)) assert.ok(all[k], `${f} ${k}`);
  }
  assert.ok(PACKS.ko['cam.beta'].includes('시험 버전')); // (Yozi 2026-12-23: say it is a trial)
});
