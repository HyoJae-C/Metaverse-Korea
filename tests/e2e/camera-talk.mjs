// End-to-end check: album photos in MODUTALK (Yozi 2026-12-25). With one
// print in the album and one friend: 📷 in the friend's talk sends it (a copy
// into their album, the photo shows in the talk on my side), the phone opens
// the album, and the profile's face can be that print.
// Local play, like friends-online.mjs (PHONE=1: at an iPhone's size):
//   VITE_NET_PROVIDER=local npx vite build --outDir dist-local && npx vite preview --outDir dist-local --port 4174 &
//   node tests/e2e/camera-talk.mjs http://localhost:4174/ [screenshot dir]
import { chromium, devices } from 'playwright';
const url = process.argv[2] || 'http://localhost:4174/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const phone = process.env.PHONE ? devices['iPhone 13'] : null;
const ctx = await browser.newContext(phone ? { ...phone } : { viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2etalk' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk && Object.values(JSON.parse(localStorage.getItem('mkfriends.local') || '{}').names || {}).includes('Tester'), null, { timeout: 60000 });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };

// One friend, and one instant print in my album.
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('mkfriends.local'));
  const me = Object.keys(s.names).find((u) => s.names[u] === 'Tester');
  s.names['e2e-mina'] = 'Mina';
  s.edges.push(['e2e-mina', me], [me, 'e2e-mina']);
  localStorage.setItem('mkfriends.local', JSON.stringify(s));
  new BroadcastChannel('mk-friends').postMessage({ type: 'f', to: me });
  const c = document.createElement('canvas');
  c.width = 480; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = '#7ec8e3'; g.fillRect(0, 0, 480, 360);
  g.fillStyle = '#ffd166'; g.beginPath(); g.arc(240, 180, 90, 0, 7); g.fill();
  localStorage.setItem('mkcam.local', JSON.stringify({ rolls: [{ id: 'r1', kind: 'insta', shots: 5, used: 1 }], photos: [{ id: 'p1', roll: 'r1', look: 'insta', at: Date.now(), src: c.toDataURL('image/jpeg', 0.8) }] }));
});
await page.waitForTimeout(500);

// The friend's talk: 📷 beside the typing bar opens my album's prints.
await page.click('#chat-btn');
await page.click('#friends-btn');
await page.click('#friends-panel .fr-conv:has-text("Mina")');
await page.waitForSelector('#friends-panel .fr-send .fr-cam', { timeout: 10000 });
await shot('talk-1-bar');
await page.click('#friends-panel .fr-send .fr-cam');
await page.waitForSelector('.cam-drawer-grid button img', { timeout: 30000 });
assert(await page.locator('.cam-drawer-grid button').count() === 1, 'the sheet shows my one print');
await shot('talk-2-pick');
await page.click('.cam-drawer-grid button');
assert(await page.locator('.cam-drawer-grid .on i').textContent() === '1' && /1/.test(await page.locator('.cam-drawer-go').textContent()), 'a tap numbers the print and ↑ shows how many');
await page.click('.cam-drawer-grid button');
assert(await page.locator('.cam-drawer-go').isHidden(), 'a second tap takes it out');
await page.click('.cam-drawer-grid button');
await shot('talk-2b-picked');
await page.click('.cam-drawer-go');
await page.waitForSelector('#friends-panel .fr-msg.fr-photo.mine img[src^="data:image/jpeg"]', { timeout: 15000 });
assert(true, 'the photo shows in the talk on my side');
assert(await page.locator('.cam-pick').count() === 0, 'the sheet closed');
const given = await page.evaluate(() => JSON.parse(localStorage.getItem('mkcam.given') || '[]'));
assert(given.length === 1 && given[0].to === 'e2e-mina' && /\/p1$/.test(given[0].key), 'a copy went into the friend\'s album');
const line = await page.evaluate(() => JSON.parse(localStorage.getItem('mkfriends.local')).msgs.at(-1));
assert(/^📷🎁 → 📒 \[[\w-]+\/p1\]$/u.test(line.body) && line.to === 'e2e-mina', 'the line in the talk says which picture');
assert(await page.waitForFunction(() => /Mina/.test(document.querySelector('.toast')?.textContent || ''), null, { timeout: 5000 }).then(() => true, () => false), 'and I am told it went');
await page.waitForTimeout(400);
await shot('talk-3-sent');

// The same print again: they have it, nothing is sent twice.
await page.click('#friends-panel .fr-send .fr-cam');
await page.waitForSelector('.cam-drawer-grid button img');
await page.click('.cam-drawer-grid button');
await page.click('.cam-drawer-go');
await page.waitForTimeout(600);
assert((await page.evaluate(() => JSON.parse(localStorage.getItem('mkcam.given') || '[]'))).length === 1 && await page.locator('#friends-panel .fr-msg.fr-photo').count() === 1, 'the same print is not sent twice');

// A tap on the photo in the talk: big, with a way to save it.
await page.click('#friends-panel .fr-msg.fr-photo');
await page.waitForSelector('.cam-big figure img[src^="data:image/jpeg"]', { timeout: 10000 });
assert(await page.locator('.cam-big .cam-row a[download]').count() === 1, 'the photo opens big, with save');
await shot('talk-3b-big');
await page.locator('.cam-big .cam-row button').first().click();
assert(await page.locator('.cam-big').count() === 0, 'and closes');

// The list of talks reads 📷 for it, not the picture's address.
await page.click('#friends-panel .fr-back');
await page.locator('#friends-panel .fr-tab').nth(1).click();
await page.waitForSelector('#friends-panel .fr-room .fr-last');
const last = await page.locator('#friends-panel .fr-room .fr-last').first().textContent();
assert(/📷/.test(last) && !/\[/.test(last), 'the list of talks shows 📷 (' + last + ')');
assert(await page.locator('#friends-panel .fr-album').count() === 1, 'the album opens from the phone: 📒 over the talks');
await shot('talk-4-list');

// My face: a print of my album.
await page.locator('#friends-panel .fr-tab').nth(0).click();
await page.click('#friends-panel .fr-me');
await page.waitForSelector('#friends-panel .fr-face-photo');
await page.click('#friends-panel .fr-face-photo');
await page.waitForSelector('.cam-drawer-grid button img');
await page.click('.cam-drawer-grid button');
await page.waitForSelector('#friends-panel .fr-me .fr-avatar.pic img[src^="data:image/jpeg"]', { timeout: 10000 });
assert(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mkfriends.local')); const me = Object.keys(s.names).find((u) => s.names[u] === 'Tester'); return s.faces[me] === 'photo' && /\/p1$/.test(s.looks[me].p); }), 'my face is the print');
await shot('talk-5-face');
// (and an emoji again)
await page.locator('#friends-panel .fr-face-pick:not(.fr-face-me)').first().click();
await page.waitForFunction(() => !document.querySelector('#friends-panel .fr-me .fr-avatar.pic'), null, { timeout: 5000 });
assert(true, 'and an emoji face again');
await page.click('#friends-panel .fr-face-done');

// 📒 on the phone: the album panel, with the phone out of the way.
await page.locator('#friends-panel .fr-tab').nth(1).click();
await page.click('#friends-panel .fr-album');
await page.waitForSelector('.cam-grid button img', { timeout: 15000 });
assert(await page.isHidden('#friends-panel'), 'the album opened and the phone made way');
await shot('talk-6-album');

assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
