import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMERAS, CAMERA_ITEMS, DEV_PRICE, ALBUM_MAX, cameraEntry, filmEntry, cantLoad, loaded, unloaded, cameraHeld } from '../src/core/camera.js';
import { LocalCameraLab, LOOKS, CAMERA_LOOK, ADJUST, adjusted, bokeh, blurAt, focusDepth, applyLook, zoomFov, frameFov, frameSize, newRequestId, okPicture } from '../src/core/camera-lab.js';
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

test('ten filters on the Pro; black and white is grey, sunset is warmer than cool', () => {
  assert.deepEqual(Object.keys(LOOKS), ['none', 'bw', 'film', 'vivid', 'cool', 'sunset', 'pastel', 'noir', 'retro', 'mint']);
  for (const id of Object.keys(LOOKS)) assert.ok(id.length <= 12, id + ' fits the server column');
  const px = (look) => applyLook(new Uint8ClampedArray([200, 120, 60, 255]), 1, 1, { ...look, grain: 0, vig: 0 });
  const bw = px(LOOKS.bw);
  assert.ok(bw[0] === bw[1] && bw[1] === bw[2]);
  assert.ok(px(LOOKS.sunset)[0] - px(LOOKS.sunset)[2] > px(LOOKS.cool)[0] - px(LOOKS.cool)[2]);
  assert.ok(CAMERA_LOOK.disp && CAMERA_LOOK.insta);
  const noir = px(LOOKS.noir), mint = px(LOOKS.mint);
  assert.ok(noir[0] === noir[1] && noir[1] === noir[2]);
  assert.ok(mint[1] / 120 > mint[0] / 200, 'mint leans green');
  const cam = readFileSync(new URL('../src/i18n/camera/en.js', import.meta.url), 'utf8');
  for (const id of Object.keys(LOOKS)) assert.ok(cam.includes(`"cam.look.${id}"`), id);
});

test('the Pro\'s fine tuning: brighter, more contrast, warmer, more colour; nothing set changes nothing', () => {
  const base = LOOKS.none;
  assert.equal(adjusted(base, null), base);
  assert.equal(adjusted(base, { bri: 0, con: 0, warm: 0, sat: 0 }), base);
  assert.deepEqual(ADJUST, ['bri', 'con', 'warm', 'sat']);
  const px = (a, rgb = [150, 120, 100]) => applyLook(new Uint8ClampedArray([...rgb, 255]), 1, 1, { ...adjusted(base, a), grain: 0, vig: 0 });
  const sum = (p) => p[0] + p[1] + p[2], zero = px({});
  assert.ok(sum(px({ bri: 1 })) > sum(zero) + 60 && sum(px({ bri: -1 })) < sum(zero) - 60);
  assert.ok(px({ warm: 1 })[0] > zero[0] && px({ warm: 1 })[2] < zero[2] && px({ warm: -1 })[2] > zero[2]);
  assert.ok(px({ sat: 1 })[0] - px({ sat: 1 })[2] > zero[0] - zero[2] && px({ sat: -1 })[0] - px({ sat: -1 })[2] < zero[0] - zero[2]);
  assert.ok(px({ con: 1 }, [220, 220, 220])[0] > px({}, [220, 220, 220])[0] && px({ con: 1 }, [40, 40, 40])[0] < px({}, [40, 40, 40])[0]);
  assert.deepEqual(px({ bri: 9, warm: NaN }), px({ bri: 1 })); // out of range, or not a number
  assert.match(adjusted(base, { bri: 0.5, warm: 0.5 }).css, /brightness\(1\.20\).*sepia/); // the viewfinder follows
  assert.match(adjusted(LOOKS.bw, { warm: -1 }).css, /^grayscale\(1\).*hue-rotate\(-20deg\)/);
  assert.equal(adjusted(LOOKS.bw, { sat: 1 }).sat, 0); // black and white stays so
});

test('a blurred background: what is as far as the middle stays sharp, the rest blurs with the strength', () => {
  // A checkerboard, 40 x 30: the middle 12 x 12 is 2 m away, the rest 30 m.
  const w = 40, h = 30, mk = () => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const v = ((i % w) + ((i / w) | 0)) % 2 ? 255 : 0; d.set([v, v, v, 255], i * 4); } return d; };
  const near = (x, y) => x >= 14 && x < 26 && y >= 9 && y < 21;
  const depth = new Float32Array(w * h).map((_, i) => (near(i % w, (i / w) | 0) ? 2 : 30));
  assert.equal(focusDepth(depth, w, h), 2);
  assert.equal(blurAt(2, 2), 0); assert.equal(blurAt(2.2, 2), 0); assert.ok(blurAt(4, 2) > 0.5 && blurAt(30, 2) === 1 && blurAt(0.5, 2) === 1);
  const src = mk();
  assert.deepEqual(bokeh(mk(), w, h, depth, 0), src); // off
  assert.deepEqual(bokeh(mk(), w, h, null, 1), src); // no depth, no blur
  const rough = (d, inside) => { let s = 0, n = 0; for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) if (near(x, y) === inside && near(x - 1, y) === inside) { s += Math.abs(d[(y * w + x) * 4] - d[(y * w + x - 1) * 4]); n++; } return s / n; };
  const full = bokeh(mk(), w, h, depth, 1), half = bokeh(mk(), w, h, depth, 0.5);
  assert.equal(rough(full, true), 255); // the one in focus: untouched
  assert.ok(rough(full, false) < 40, 'the background is smooth');
  assert.ok(rough(half, false) > rough(full, false) && rough(half, false) < 255, 'half as strong, half as smooth');
  for (let i = 3; i < full.length; i += 4) assert.equal(full[i], 255);
  // Focus on the far wall instead: now the near square blurs.
  const other = bokeh(mk(), w, h, depth, 1, 30);
  assert.ok(rough(other, true) < 80 && rough(other, false) === 255);
  // A sharp thing does not glow into the blur round it: a white square in focus on black.
  const d2 = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const v = near(i % w, (i / w) | 0) ? 255 : 0; d2.set([v, v, v, 255], i * 4); }
  bokeh(d2, w, h, depth, 1);
  assert.ok(d2[(15 * w + 12) * 4] < 30, 'two pixels outside the sharp square the background is still dark');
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
  assert.deepEqual(await mine.give({ id: g, photo: p, friend: 'pal' }), { ok: true, key: 'me/' + p });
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
  assert.deepEqual(await pal.give({ id: newRequestId(), photo: g, friend: 'third' }), { ok: true, key: 'me/' + p });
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

test('a photo taken shows a flash to the people near (Yozi 2026-12-24)', () => {
  const cam = readFileSync(new URL('../src/game/camera.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(cam, /FLASH_MSG = 'camflash'/);
  assert.match(cam, /game\.send\?\.\(FLASH_MSG\)/);
  assert.match(main, /e === 'camflash'\) \{ if \(!safety\.isBlocked\(id, others\.nameOf\(id\)\)\) cameraKit\.flash\(others\.rootOf\(id\)\)/); // (not from someone I blocked)
});

test('an operator\'s roll is developed at once; nobody else\'s (Yozi 2026-12-24)', async () => {
  const store = mem(), wallet = { coins: 100000, spend(n) { if (this.coins < n) return false; this.coins -= n; return true; } };
  const lab = new LocalCameraLab(wallet, store), id = newRequestId();
  await lab.buy({ requestId: id, item: 'cam-disp', price: 8000 });
  const p = newRequestId();
  await lab.shot({ id: p, roll: id, look: 'disp' }); await lab.put(p, JPEG);
  assert.deepEqual(await lab.rush(id, true), { error: 'none' }); // not handed in yet
  await lab.develop({ requestId: newRequestId(), roll: id, price: 2000 });
  assert.deepEqual(await lab.pickup(id), { error: 'wait' });
  assert.deepEqual(await lab.rush(id), { error: 'no' }); // not an operator
  assert.deepEqual(await lab.pickup(id), { error: 'wait' });
  assert.deepEqual(await lab.rush(newRequestId(), true), { error: 'roll' });
  assert.deepEqual(await lab.rush(id, true), { ok: true });
  assert.deepEqual(await lab.pickup(id), { ok: true });
  const sql = readFileSync(new URL('../supabase/231_camera_rush.sql', import.meta.url), 'utf8');
  assert.match(sql, /from public\.operators o where o\.user_id = auth\.uid\(\)\) then return 'no'/); // the server decides who is one
  assert.match(sql, /where id = p_roll and user_id = auth\.uid\(\)/); // my own roll only
  assert.match(sql, /revoke all on function public\.camera_rush\(uuid\) from public, anon/);
  const cam = readFileSync(new URL('../src/game/camera.js', import.meta.url), 'utf8');
  assert.match(cam, /op \? '⚡ ' \+ t\('cam\.rush'\) : ''/); // the button is an operator's alone
});

test('a given photo says which picture it is, and an album finds its picture', async () => {
  const src = readFileSync(new URL('../src/core/camera-lab.js', import.meta.url), 'utf8');
  assert.match(src, /return \{ ok: true, key \};/); // (local: the talk's line is made from it, game/chat.js)
  assert.match(src, /data\.msg \? \{ msg: data\.msg \}/); // (server: the line it left, 233 SQL)
  const sql = readFileSync(new URL('../supabase/233_camera_talk.sql', import.meta.url), 'utf8');
  assert.match(sql, /'📷🎁 → 📒 \[' \|\| v_user::text \|\| '\/' \|\| v_file::text \|\| '\]'/);
  assert.match(sql, /p = 'me' or p = 'photo'/);
});
