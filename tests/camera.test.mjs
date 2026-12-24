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

test('the disposable prints the roughest picture: a soft lens, more grain, washed colours, and still a picture', () => {
  const d = CAMERA_LOOK.disp;
  for (const other of [CAMERA_LOOK.insta, ...Object.values(LOOKS)]) {
    assert.ok(!other.soft && !other.q, 'only the disposable is soft');
    assert.ok(d.grain > (other.grain || 0) && d.fade >= (other.fade || 0));
  }
  assert.ok(d.soft >= 0.5 && d.soft < 1 && d.q >= 0.6 && d.q < 0.8 && d.grain <= 0.1 && d.sat < 0.9 && d.sat >= 0.7); // a little, not a ruin
  const px = (rgb) => applyLook(new Uint8ClampedArray([...rgb, 255]), 1, 1, { ...d, grain: 0, vig: 0 });
  const red = px([220, 40, 40]), sky = px([90, 150, 230]), black = px([0, 0, 0]);
  assert.ok(red[0] > red[1] + 80 && sky[2] > sky[0] + 60, 'red is still red and the sky blue');
  assert.ok(black[0] > 20 && black[0] < 40, 'blacks are washed, not grey');
  const src = readFileSync(new URL('../src/game/camera.js', import.meta.url), 'utf8');
  assert.match(src, /look\.soft/); assert.match(src, /look\.q \|\| 0\.8/);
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

test('a photo to a friend: a copy in their album, mine stays, and theirs outlives mine', async () => {
  const store = mem(), id = newRequestId(), p = newRequestId(), roll = newRequestId(), q = newRequestId();
  // (two tabs of one browser: each has its own photos, the given ones are shared)
  const mine = new LocalCameraLab(wallet(20000), store, () => ({ uid: 'me', name: 'Yozi' }));
  const pal = new LocalCameraLab(wallet(0), mem(), () => ({ uid: 'pal', name: 'Pal' }));
  pal.storage.getItem = (k) => (k === 'mkcam.given' ? store.getItem(k) : null);
  pal.storage.setItem = (k, v) => { if (k === 'mkcam.given') store.setItem(k, v); };
  await mine.buy({ requestId: id, item: 'film-insta', price: 4000 });
  await mine.shot({ id: p, roll: id, look: 'insta' });
  await mine.put(p, JPEG);
  const g = newRequestId();
  assert.deepEqual(await mine.give({ id: g, photo: p, friend: 'me' }), { error: 'self' });
  assert.deepEqual(await mine.give({ id: g, photo: newRequestId(), friend: 'pal' }), { error: 'photo' });
  assert.deepEqual(await mine.give({ id: g, photo: p, friend: 'pal' }), { ok: true });
  assert.deepEqual(await mine.give({ id: g, photo: p, friend: 'pal' }), { ok: true }); // (asked twice: given once)
  assert.deepEqual(await mine.give({ id: newRequestId(), photo: p, friend: 'pal' }), { error: 'has' });
  assert.equal((await mine.album()).photos.length, 1); // mine stays
  let theirs = (await pal.album()).photos;
  assert.equal(theirs.length, 1);
  assert.deepEqual([theirs[0].from, theirs[0].isNew, theirs[0].ready, theirs[0].src], ['Yozi', true, true, JPEG]);
  assert.equal((await pal.album()).photos[0].isNew, false); // seen once
  assert.equal((await pal.info()).count, 1); // it takes a place in their album
  // They can't hand my own picture back to me, or on to someone twice.
  assert.deepEqual(await pal.give({ id: newRequestId(), photo: g, friend: 'me' }), { error: 'has' });
  assert.deepEqual(await pal.give({ id: newRequestId(), photo: g, friend: 'third' }), { ok: true });
  assert.deepEqual(await pal.give({ id: newRequestId(), photo: g, friend: 'third' }), { error: 'has' });
  // I delete mine: their copy stays.
  await mine.remove(p);
  assert.equal((await mine.album()).photos.length, 0);
  theirs = (await pal.album()).photos;
  assert.deepEqual([theirs.length, theirs[0].src], [1, JPEG]);
  // A roll not developed yet can't be given.
  await mine.buy({ requestId: roll, item: 'film-roll', price: 5000 });
  await mine.shot({ id: q, roll, look: 'none' });
  assert.deepEqual(await mine.give({ id: newRequestId(), photo: q, friend: 'pal' }), { error: 'wait' });
  // They delete the copy: gone from their album only.
  await pal.remove(g);
  assert.equal((await pal.album()).photos.length, 0);
});

test('a full album takes no gift, and the giver is told', async () => {
  const store = mem(), id = newRequestId(), p = newRequestId();
  const mine = new LocalCameraLab(wallet(20000), store, () => ({ uid: 'me', name: 'Yozi' }));
  await mine.buy({ requestId: id, item: 'film-insta', price: 4000 });
  await mine.shot({ id: p, roll: id, look: 'insta' });
  await mine.put(p, JPEG);
  store.setItem('mkcam.given', JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ id: 'g' + i, to: 'pal', key: 'x/' + i, name: 'X', kind: 'insta', look: '', at: i, src: JPEG, seen: true }))));
  assert.deepEqual(await mine.give({ id: newRequestId(), photo: p, friend: 'pal' }), { error: 'full' });
  assert.equal(JSON.parse(store.getItem('mkcam.given')).length, 100);
});

test('giving has its words in every camera pack, and the SQL keeps a given file', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/i18n/camera/', import.meta.url))) {
    const pack = (await import(`../src/i18n/camera/${f}`)).default;
    for (const k of ['cam.give', 'cam.givePick', 'cam.noFriends', 'cam.gave', 'cam.friendFull', 'cam.friendHas', 'cam.notFriend', 'cam.giveLimit', 'cam.from']) assert.ok(pack[k], `${f} ${k}`);
    for (const k of ['cam.gave', 'cam.friendFull', 'cam.friendHas', 'cam.from']) assert.ok(pack[k].includes('{name}'), `${f} ${k} names the friend`);
  }
  const sql = readFileSync(new URL('../supabase/230_camera_give.sql', import.meta.url), 'utf8');
  assert.match(sql, /are_friends\(uid, p_friend\)/); // friends only
  assert.match(sql, /camera_photo_free\(name\)/); // the file stays while a friend's album shows it
  assert.match(sql, /'full'/);
});
