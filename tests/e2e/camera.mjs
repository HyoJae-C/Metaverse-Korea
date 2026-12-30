// End-to-end check: the cameras (core/camera.js, game/camera.js). Buy the
// three cameras and film at meMODUry Camera, load the film from the bag,
// look through each viewfinder on the street and take a photo: the instant
// one is in the album at once, the others after the counter has developed
// them (a day; skipped here) and they are picked up.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/camera.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'camera');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2ecam' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
const wait = (ms) => page.waitForTimeout(ms);
const bag = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.bag') || '{}').items || []);
const local = () => page.evaluate(() => JSON.parse(localStorage.getItem('mkcam.local') || '{"rolls":[],"photos":[]}'));
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };

// The shop: five things to buy and the counter.
await page.evaluate(() => { __mk.coins(1000000); __mk.enter('memodury-camera'); });
await wait(2500);
await shot('1-camera-shop');
const buy = async (item) => {
  await page.evaluate((it) => __mk.cameraKit.buy({ camera: it, name: { en: it } }), item);
  await page.click('.spend-ask .primary', { timeout: 15000 });
  await page.waitForFunction((it) => (JSON.parse(localStorage.getItem('mk.bag') || '{}').items || []).some((e) => (it.startsWith('film') ? e.kind === 'film' && 'film-' + e.f === it : e.kind === 'camera' && 'cam-' + e.c === it)), item, { timeout: 15000 });
};
for (const it of ['cam-disp', 'cam-insta', 'film-insta', 'cam-pro', 'film-roll']) await buy(it);
assert(await page.evaluate(() => __mk.coins()) === 1000000 - 8000 - 100000 - 4000 - 600000 - 5000, 'paid 8,000 + 100,000 + 4,000 + 600,000 + 5,000');
assert((await bag()).filter((e) => e.kind === 'camera').length === 3 && (await bag()).filter((e) => e.kind === 'film').length === 2, 'three cameras and two packs of film in the bag');
await page.evaluate(() => __mk.cameraKit.buy({ camera: 'cam-pro', name: { en: 'x' } }));
await wait(600);
assert(!(await page.isVisible('.spend-ask')) && (await bag()).filter((e) => e.c === 'pro').length === 1, 'a second Pro is not sold');

// Load the film from the bag.
for (const f of ['insta', 'roll']) await page.evaluate((k) => __mk.cameraKit.loadFilm(JSON.parse(localStorage.getItem('mk.bag')).items.findIndex((e) => e.kind === 'film' && e.f === k)), f);
const b = await bag();
assert(b.find((e) => e.c === 'insta').left === 5 && b.find((e) => e.c === 'pro').left === 15 && !b.some((e) => e.kind === 'film'), 'film loaded: 5 shots and 15 shots');

// Out on the street: a photo with each camera.
await page.evaluate(() => { __mk.leave(); });
await wait(2500);
await page.evaluate(() => { __mk.goto(0, 6, 0); __mk.cam({ yaw: 0.6 }); });
await wait(1500);
const fov0 = await page.evaluate(() => __mk.cameraKit.ready().then((f) => f.state()));
assert(fov0 === null, 'no viewfinder yet');
const hold = (c) => page.evaluate((k) => __mk.holdCam(k), c);
const state = () => page.evaluate(() => __mk.cameraKit.ready().then((f) => f.state()));
// Waits until fn(the camera kit) is true. (waitForFunction does not await a promise: it
// took ready()'s for a yes at once and never waited, PR 1431, 2026-12-30.)
const kit = async (fn, ms = 10000) => {
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(50)) if (await page.evaluate((f) => __mk.cameraKit.ready().then((k) => !!(0, eval)(f)(k)), String(fn))) return true;
  return false;
};
const photos = {};
for (const c of ['disp', 'insta', 'pro']) {
  await hold(c);
  await wait(300);
  await page.click('#drink-btn');
  await page.waitForSelector('.cam-vf', { timeout: 15000 });
  await wait(700);
  let st = await state();
  assert(st.cam === c && Math.abs(st.fov - 62) < 0.5, `${c}: the viewfinder is up at 1x`);
  // (the next frame hides you; a busy CI machine can take longer than the wait above to draw it)
  assert(await page.waitForFunction(() => !__mk.meVisible(), null, { timeout: 10000 }).then(() => true, () => false), `${c}: seen through my own eyes`);
  if (c === 'disp') assert(!(await page.$('.cam-zoom')) && !(await page.$('.cam-looks')), 'the disposable has no zoom and no filters');
  // (a toast that happens to be up there, such as Santa's, would take the wheel)
  if (c === 'insta') { await page.addStyleTag({ content: '#toast{pointer-events:none!important}' }); await page.mouse.move(480, 300); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -300); await wait(150); } for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -300); await wait(40); } st = await state(); assert(st.zoom > 1.2 && st.zoom <= 2 && st.fov < 55, `the Insta zooms with the wheel, to 2x at most (${st.zoom})`); }
  if (c === 'pro') {
    await page.fill('.cam-zoom input', '5');
    await page.locator('.cam-looks button').nth(5).click();
    await wait(500);
    st = await state();
    assert(st.zoom === 5 && st.fov < 14 && st.look === 'sunset', 'the Pro: 5x and the sunset filter');
    await shot('4-pro-5x-sunset');
    await page.fill('.cam-zoom input', '2');
    await wait(300);
    // Fine tuning and the background's blur (Yozi 2026-12-24), behind 🎚️.
    assert(await page.locator('.cam-looks button').count() === 10 && !(await page.isVisible('.cam-tune')), 'ten filters; the fine tuning is put away');
    await page.click('.cam-row .cam-btn >> nth=3');
    assert(await page.isVisible('.cam-tune') && !(await page.isVisible('.cam-looks')) && await page.locator('.cam-tune input').count() === 5, 'the sliders: blur, brightness, contrast, warmth, colour');
    const slide = (k, v) => page.evaluate(([a, b]) => { const e = document.querySelector(`.cam-tune input[data-k="${a}"]`); e.value = b; e.dispatchEvent(new Event('input')); }, [k, String(v)]);
    await slide('warm', 0.6);
    await slide('blur', 0.8);
    st = await state();
    assert(st.blur === 0.8 && st.adj.warm === 0.6 && /sepia\(0\.30?\)$/.test(await page.evaluate(() => document.querySelector('#scene').style.filter)), 'the view follows the sliders');
    assert(await page.waitForFunction(() => { const c = document.querySelector('.cam-peek'); return c && !c.hidden && c.width > 100; }, null, { timeout: 20000 }).then(() => true, () => false), 'held still, the frame shows the photo with its blurred background');
    await shot('4b-pro-blur');
    await page.click('.cam-tune button');
    st = await state();
    assert(st.blur === 0 && st.adj.warm === 0 && await page.waitForFunction(() => document.querySelector('.cam-peek').hidden, null, { timeout: 5000 }).then(() => true, () => false), 'reset: as it was, and the live view again');
    await slide('blur', 1);
    await page.click('.cam-row .cam-btn >> nth=3');
    assert(await page.isVisible('.cam-looks') && !(await page.isVisible('.cam-tune')), 'put away again');
  }
  await shot(`2-viewfinder-${c}`);
  const n = (await local()).photos.length;
  await page.click('.cam-shutter');
  await page.waitForFunction((k) => { const s = JSON.parse(localStorage.getItem('mkcam.local') || '{"photos":[]}'); return s.photos.length > k && s.photos.at(-1).src; }, n, { timeout: 20000 });
  const p = (await local()).photos.at(-1);
  photos[c] = p.src;
  assert(/^data:image\/jpeg;base64,/.test(p.src) && p.src.length > 3000, `${c}: a photo was taken (${Math.round(p.src.length * 0.75 / 1024)} KB)`);
  if (S) writeFileSync(`${S}/photo-${c}.jpg`, Buffer.from(p.src.split(',')[1], 'base64'));
  if (c === 'insta') { await page.waitForSelector('.cam-print', { timeout: 5000 }); await shot('3-instant-print'); assert(true, 'the instant photo comes out on the spot'); }
  await page.keyboard.press('Escape');
  await wait(400);
  // (you are drawn again by the next frame: as above, a busy CI machine can take longer than the wait)
  assert(await page.waitForFunction(() => !document.querySelector('.cam-vf') && Math.abs(__mk.fov() - 62) < 0.01 && __mk.meVisible(), null, { timeout: 10000 }).then(() => true, () => false), `${c}: put down, the view is as before`);
}
// A selfie: the face is in the middle of the frame, not cut off below it (Yozi 2026-12-24).
await page.click('#drink-btn');
await page.waitForSelector('.cam-vf', { timeout: 15000 });
await page.click('.cam-row .cam-btn >> nth=1');
// (turned round by the next frames drawn: until then the camera is in my own
// eyes and my face has no place on the screen. Waited for, not slept; PR 1326, 2026-12-25)
await kit((f) => { const s = f.state(); return s?.inHand === false && Number.isFinite(s.face?.y); });
await wait(900);
{
  const up = await page.evaluate(() => { const r = document.querySelector('.cam-frame').getBoundingClientRect(); return 0.5 - (r.top + r.height / 2) / innerHeight; });
  const head = (await state()).face;
  assert(up > 0.02, `the frame is above the middle of the screen (${up.toFixed(3)})`);
  assert(Math.abs(head.y - (0.5 - up)) < 0.09 && Math.abs(head.x - 0.5) < 0.05, `my face is in the middle of the frame (${head.x.toFixed(2)}, ${head.y.toFixed(2)})`);
  assert((await state()).inHand === false, 'the camera in my hand is not in the selfie');
  await shot('5-selfie');
}
await page.keyboard.press('Escape');
// (shown again by the next frame drawn; CI draws on the processor and can
// take longer than a fixed 400 ms: failed on main 05c2189, 2026-12-25)
assert(await kit((f) => f.inHand() === true), 'put down: the camera is in my hand again');
await page.waitForFunction(() => __mk.meVisible(), null, { timeout: 10000 }).catch(() => {}); // (a figure not drawn has no flash)
// Someone's flash: a glow at their camera for a third of a second.
assert(await page.evaluate(() => __mk.cameraKit.ready().then((f) => { f.flashMe(); return f.flashes(); })) === 1, 'a flash at a figure');
await wait(150);
await shot('5b-flash');
// (a third of a second, ended by a frame: waited for, not slept, as above; failed on main a251df4)
assert(await kit((f) => f.flashes() === 0), 'and gone again');
const held = await page.evaluate(() => __mk.held());
assert(held.c === 'pro' && held.left === 14, 'the Pro has 14 shots left');
assert((await bag()).find((e) => e.c === 'disp').left === 9, 'the disposable has 9');

// The album: only the instant photo so far.
await page.click('#notes-btn');
await page.click('#album-btn'); // Notes › Album
await page.waitForSelector('.cam-grid img', { timeout: 15000 });
assert(await page.locator('.cam-grid img').count() === 1, 'the album shows the instant photo only');
await shot('5-album-before');

// The counter: hand both in, a day later pick them up.
await page.evaluate(() => __mk.cameraKit.buy({ camera: 'lab' }));
await page.waitForSelector('.cam-panel .cam-line button', { timeout: 15000 });
await shot('6-counter');
for (let i = 0; i < 2; i++) {
  await page.locator('.cam-panel .cam-line button', { hasText: '2,000' }).first().click();
  await page.click('.spend-ask .primary', { timeout: 15000 });
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem('mkcam.local')).rolls.filter((r) => r.sent).length === k, i + 1, { timeout: 15000 });
  await wait(600);
}
assert(!(await bag()).some((e) => e.c === 'disp'), 'the disposable camera went over the counter');
assert((await page.evaluate(() => __mk.held())).roll === null, 'the roll is out of the Pro');
assert(await page.locator('.cam-panel .cam-line button').count() === 0, 'nothing to pick up yet');
await page.evaluate(() => __mk.cameraKit.ready().then((f) => { f.lab().skipWait(); return f.showLab(); }));
await page.waitForSelector('.cam-panel .cam-line button', { timeout: 15000 });
await shot('7-ready');
await page.locator('.cam-panel .cam-line button').first().click();
await page.waitForSelector('.cam-grid img', { timeout: 15000 });
assert(await page.locator('.cam-grid img').count() === 2, 'picked up: two photos in the album');
await page.evaluate(() => __mk.cameraKit.buy({ camera: 'lab' }));
await page.waitForSelector('.cam-panel .cam-line button', { timeout: 15000 });
await page.locator('.cam-panel .cam-line button').first().click();
await page.waitForFunction(() => document.querySelectorAll('.cam-grid img').length === 3, null, { timeout: 15000 });
assert(true, 'and the third');
await shot('8-album');
await page.locator('.cam-grid button').first().click();
await page.waitForSelector('.cam-big img');
await shot('9-photo');
// 🎁 To a friend: the list of friends opens (nobody yet here) and closes again.
await page.locator('.cam-big .cam-row button', { hasText: '🎁' }).click();
await page.waitForSelector('.cam-big .cam-friends');
assert(await page.locator('.cam-big .cam-row').isHidden(), 'giving: the photo\'s buttons make way for the friends');
assert((await page.locator('.cam-big .cam-friends p').textContent()).length > 4, 'no friends yet: it says so');
await shot('9b-give');
await page.locator('.cam-big .cam-friends button').last().click();
assert(await page.locator('.cam-big .cam-row').isVisible() && await page.locator('.cam-big .cam-friends').count() === 0, 'and back to the photo');
await page.locator('.cam-big .warn').click();
await page.locator('.cam-big .warn').click();
await page.waitForFunction(() => document.querySelectorAll('.cam-grid img').length === 2, null, { timeout: 15000 });
assert((await local()).photos.length === 2, 'a photo deleted from the album is gone');
// ---------- Frames (core/photo-frames.js): buy two at the camera shop, put a
// photo in each, place them at home, take one out again. ----------
const framed = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.camFrames') || '[]'));
const openPhoto = async (i) => {
  await page.evaluate(() => { document.querySelector('.cam-big')?.remove(); __mk.cameraKit.album(); });
  await page.waitForSelector('.cam-grid img', { timeout: 15000 });
  await page.locator('.cam-grid button').nth(i).click();
  await page.waitForSelector('.cam-big img');
  await page.locator('.cam-big .cam-row button', { hasText: '🖼️' }).click();
  await page.waitForSelector('.cam-big .cam-friends');
};
await openPhoto(0);
assert(await page.locator('.cam-big .cam-friends button').count() === 1, 'no frame yet: only the way back');
await page.locator('.cam-big .cam-friends button').last().click();
await page.evaluate(() => { document.querySelector('.cam-big')?.remove(); __mk.cameraKit.ui.close(); __mk.enter('memodury-camera'); });
await wait(2500);
for (const [i, id, won] of [[6, 'fr-desk', '10,000'], [7, 'fr-wall', '30,000']]) {
  await page.evaluate((k) => __mk.product(k), i);
  await page.waitForSelector('#product-panel:not([hidden])', { timeout: 10000 });
  if (i === 6) await shot('10-frame-product');
  const b = await page.evaluate((w) => [...document.querySelectorAll('#product-panel button')].filter((x) => !x.hidden && x.offsetParent && x.textContent.includes(w)).map((x) => x.id)[0], won);
  assert(!!b, `the frame ${id} costs ${won}`);
  await page.click('#' + b);
  await page.click('.spend-ask:not([hidden]) .primary', { timeout: 5000 }).catch(() => {});
  await page.waitForFunction((k) => __mk.owns(k), id, { timeout: 8000 }).catch(() => {});
  assert(await page.evaluate((k) => __mk.owns(k), id), `bought: ${id} is mine`);
  if (!(await page.isHidden('#product-panel'))) await page.keyboard.press('Escape');
}
for (const i of [0, 1]) {
  await openPhoto(i);
  await page.locator('.cam-big .cam-friends button').nth(i).click(); // (photo 1 into the desk frame, photo 2 into the wall one)
  await page.waitForFunction((n) => JSON.parse(localStorage.getItem('mk.camFrames') || '[]').length === n, i + 1, { timeout: 5000 }).catch(() => {});
}
const fr = await framed();
assert(fr.length === 2 && fr[0].startsWith('cf:fr-desk:') && fr[1].startsWith('cf:fr-wall:'), `two photos framed (${fr.map((x) => x.slice(0, 12))})`);
await openPhoto(0);
await shot('11-frame-pick');
assert(/1/.test(await page.locator('.cam-big .cam-friends button').nth(1).textContent()), 'the wall frame says it is in use');
await page.locator('.cam-big .cam-friends button').nth(1).click(); // (the only wall frame holds photo 2: which one makes way?)
await page.waitForSelector('.cam-big .cam-thumbs img');
await page.locator('.cam-big .cam-friends > button').last().click(); // (not now)
await page.evaluate(() => { document.querySelector('.cam-big')?.remove(); __mk.cameraKit.ui.close(); __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() >= 0, null, { timeout: 30000 });
await wait(1500);
await page.evaluate(() => document.querySelector('#decor-btn').click());
await wait(400);
assert(await page.locator('#decor-grid [data-framed]').count() === 2, 'both framed photos are in the Decorate list');
for (const i of [0, 1]) {
  await page.evaluate((k) => document.querySelectorAll('#decor-grid [data-framed]')[k].click(), i);
  await wait(700);
  await page.evaluate(() => document.querySelector('#piece-close')?.click());
  await wait(300);
}
await page.evaluate(() => document.querySelector('#decor-close')?.click());
await wait(400);
const lay = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt') || '[]').filter((i) => i.id.startsWith('cf:')));
let placed = await lay();
assert(placed.length === 2, `both stand in the room (${placed.length})`);
const onWall = placed.find((i) => i.id.startsWith('cf:fr-wall:'));
assert(onWall?.y === 0.8, `the wall frame hangs on a wall (y ${onWall?.y})`);
if (onWall) await page.evaluate((f) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); __mk.place(f.x + s * 1.6, f.z + c * 1.6); __mk.cam({ yaw: f.ry, pitch: 0.12, dist: 2.2 }); }, onWall);
await wait(1200);
await shot('12-frame-wall');
const onDesk = placed.find((i) => i.id.startsWith('cf:fr-desk:'));
if (onDesk) await page.evaluate((f) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); __mk.place(f.x + s * 1.1, f.z + c * 1.1); __mk.cam({ yaw: f.ry, pitch: 0.3, dist: 1.6 }); }, onDesk);
await wait(1200);
await shot('13-frame-desk');
// Out of its frame again (from the album, at home): the piece goes, the frame stays mine.
await openPhoto(0);
await page.locator('.cam-big .cam-friends button').first().click();
await wait(600);
placed = await lay();
assert((await framed()).length === 1 && placed.length === 1 && placed[0].id.startsWith('cf:fr-wall:'), 'taken out: the desk frame is empty again and gone from the room');
assert(await page.evaluate(() => __mk.owns('fr-desk')), 'and the frame is still mine');
await page.evaluate(() => { document.querySelector('.cam-big')?.remove(); __mk.cameraKit.ui.close(); });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
