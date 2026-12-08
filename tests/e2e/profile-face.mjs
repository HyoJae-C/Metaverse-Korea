// End-to-end check: profile faces (supabase/110_profile_faces.sql,
// LocalFriends here). My profile sits on top of the 👥 panel; tapping it
// opens 16 faces, a tap picks one and keeps it; a friend's face shows in the
// list and beside their message, 🙂 for one who hasn't picked.
// Local play, like friends-online.mjs:
//   VITE_NET_PROVIDER=local npx vite build --outDir dist-local && npx vite preview --outDir dist-local --port 4174 &
//   node tests/e2e/profile-face.mjs http://localhost:4174/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4174/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'joining';
let ok = false;
try {
  const [vw, vh] = (process.env.E2E_VIEW || '390x760').split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2efa' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Friend B');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('mkfriends.local') || '{}').names || {}).includes('Friend B'), null, { timeout: 30000 });

  step = 'two friends, one with a face';
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mkfriends.local'));
    const me = Object.keys(s.names).find((u) => s.names[u] === 'Friend B');
    s.faces = s.faces || {};
    for (const [uid, name, face] of [['e2e-mina', 'Mina', 'rabbit'], ['e2e-joon', 'Joon', null]]) {
      s.names[uid] = name;
      s.edges.push([uid, me], [me, uid]);
      if (face) s.faces[uid] = face;
    }
    s.seq += 1;
    s.msgs.push({ id: 'l' + s.seq, from: 'e2e-mina', to: me, name: 'Mina', body: 'See you at Seoul Forest?', at: new Date().toISOString() });
    localStorage.setItem('mkfriends.local', JSON.stringify(s));
    new BroadcastChannel('mk-friends').postMessage({ type: 'f', to: me });
  });
  await page.waitForTimeout(500);

  step = 'my profile row and friends\' faces';
  await page.click('#chat-btn');
  await page.click('#friends-btn');
  await page.waitForSelector('#friends-panel .fr-me', { timeout: 10000 });
  await page.waitForFunction(() => document.querySelectorAll('#friends-panel .fr-conv').length >= 3, null, { timeout: 10000 });
  const f = await page.$$eval('#friends-panel .fr-conv', (els) => Object.fromEntries(els.map((e) => [e.querySelector('.fr-name').firstChild.textContent, e.querySelector('.fr-avatar').textContent])));
  if (f.Mina !== '🐰' || f.Joon !== '🙂') throw new Error('faces: ' + JSON.stringify(f));
  if ((await page.textContent('#friends-panel .fr-me .fr-avatar')) !== '🙂') throw new Error('my face should start as 🙂');
  if (shotDir) await page.screenshot({ path: shotDir + '/face-list.png' });

  step = 'picking a face';
  await page.click('#friends-panel .fr-me');
  await page.waitForSelector('#friends-panel .fr-face-pick', { timeout: 5000 });
  if ((await page.$$('#friends-panel .fr-face-pick')).length !== 16) throw new Error('16 faces');
  if (shotDir) await page.screenshot({ path: shotDir + '/face-picker.png' });
  await page.click('#friends-panel .fr-face-pick:has-text("🐻")');
  await page.waitForFunction(() => document.querySelector('#friends-panel .fr-me .fr-avatar')?.textContent === '🐻', null, { timeout: 5000 });
  if (await page.$('#friends-panel .fr-face-pick')) throw new Error('picker should close');
  const saved = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mkfriends.local'));
    const me = Object.keys(s.names).find((u) => s.names[u] === 'Friend B');
    return s.faces?.[me];
  });
  if (saved !== 'bear') throw new Error('saved face: ' + saved);

  step = 'a friend\'s face beside their message';
  await page.click('#friends-panel .fr-conv:has-text("Mina")');
  await page.waitForSelector('#friends-panel .fr-face:not(.none)', { timeout: 10000 });
  const face = await page.textContent('#friends-panel .fr-face:not(.none)');
  if (face !== '🐰') throw new Error('chat face: ' + face);
  if (shotDir) await page.screenshot({ path: shotDir + '/face-chat.png' });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('profile face e2e: ok');
} catch (e) {
  console.error(`profile face e2e failed at "${step}":`, e.message);
  if (errors.length) console.error(errors.join('\n'));
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
