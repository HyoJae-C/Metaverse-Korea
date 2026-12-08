// End-to-end check: MODUTALK group rooms (supabase/113_group_rooms.sql,
// LocalFriends here), the full-screen panel and typing a status message.
//   ＋ in Chats → name the room, pick two friends → Make: the room opens with
//   a grey notice; a message goes in; ☰ renames it, invites a third friend,
//   and Leave takes it off the list. "All friends" is gone; 👤＋ by the title
//   opens adding a friend and the online switch.
//   On a phone the panel fills the screen and never scrolls sideways; a
//   refresh while typing a status message keeps what was typed.
// Local play, like profile-face.mjs:
//   VITE_NET_PROVIDER=local npx vite build --outDir dist-local && npx vite preview --outDir dist-local --port 4174 &
//   node tests/e2e/group-rooms.mjs http://localhost:4174/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4174/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'joining';
let ok = false;
try {
  const [vw, vh] = (process.env.E2E_VIEW || '390x760').split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: vw, height: vh }, hasTouch: true });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2egr' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Friend B');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('mkfriends.local') || '{}').names || {}).includes('Friend B'), null, { timeout: 30000 });

  step = 'three friends and an old All friends line';
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mkfriends.local'));
    const me = Object.keys(s.names).find((u) => s.names[u] === 'Friend B');
    s.faces = s.faces || {};
    for (const [uid, name, face] of [['e2e-mina', 'Mina', 'rabbit'], ['e2e-joon', 'Joon', 'dog'], ['e2e-sora', 'Sora', 'cat']]) {
      s.names[uid] = name;
      s.edges.push([uid, me], [me, uid]);
      s.faces[uid] = face;
    }
    s.seq += 1;
    const message = { id: 'l' + s.seq, from: 'e2e-mina', to: null, name: 'Mina', body: 'old hello to all', at: new Date().toISOString() };
    s.msgs.push(message);
    localStorage.setItem('mkfriends.local', JSON.stringify(s));
    const bc = new BroadcastChannel('mk-friends');
    bc.postMessage({ type: 'f', to: me });
    bc.postMessage({ type: 'm', message, targets: [me] });
  });
  await page.waitForTimeout(500);

  step = 'full screen, up and down only';
  await page.click('#chat-btn');
  await page.click('#friends-btn');
  await page.waitForSelector('#friends-panel .fr-tabs', { timeout: 10000 });
  const box = await page.$eval('#friends-panel', (p) => { const r = p.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, sw: p.scrollWidth, cw: p.clientWidth }; });
  if (vw <= 600 && (Math.abs(box.x) > 1 || Math.abs(box.y) > 1 || Math.abs(box.w - vw) > 1 || Math.abs(box.h - vh) > 1)) throw new Error('not full screen: ' + JSON.stringify(box));
  if (vw > 600 && box.h < vh - 40) throw new Error('not full height: ' + JSON.stringify(box));
  if (box.sw > box.cw + 1) throw new Error('scrolls sideways: ' + JSON.stringify(box));

  step = 'my status: 3 choices beside the title';
  await page.click('#friends-panel .fr-online-pill');
  if ((await page.$$('#friends-panel .fr-online-opt')).length !== 3) throw new Error('want 3 status choices');
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-online.png' });
  await page.click('#friends-panel .fr-online-pill');

  step = '👤＋ opens adding a friend';
  if (await page.$('#friends-panel .fr-add')) throw new Error('add box should not be in the list');
  await page.click('#friends-panel .fr-add-btn');
  await page.waitForSelector('#friends-panel .fr-add input', { timeout: 5000 });
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-add.png' });
  await page.click('#friends-panel .fr-back');
  await page.waitForSelector('#friends-panel .fr-me', { timeout: 5000 });

  step = 'a status message survives a refresh while typing';
  await page.click('#friends-panel .fr-status-pill.mine');
  await page.fill('#friends-panel .fr-status-form input', '성수 산책 중');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mkfriends.local'));
    const me = Object.keys(s.names).find((u) => s.names[u] === 'Friend B');
    new BroadcastChannel('mk-friends').postMessage({ type: 'f', to: me }); // the list loads again
  });
  await page.waitForTimeout(1500);
  const typed = await page.inputValue('#friends-panel .fr-status-form input');
  if (typed !== '성수 산책 중') throw new Error('typed text lost: ' + JSON.stringify(typed));
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-status.png' });
  await page.click('#friends-panel .fr-status-form button[type=submit]');
  await page.waitForFunction(() => document.querySelector('#friends-panel .fr-status-pill.mine')?.textContent === '성수 산책 중', null, { timeout: 5000 });

  step = 'making a room';
  await page.click('#friends-panel .fr-tab[data-tab=chats]');
  await page.waitForSelector('#friends-panel .fr-new-room', { timeout: 5000 });
  if ((await page.textContent('#friends-panel')).includes('All friends')) throw new Error('All friends still listed');
  await page.click('#friends-panel .fr-new-room');
  await page.waitForSelector('#friends-panel .fr-pick-row', { timeout: 5000 });
  await page.fill('#friends-panel .fr-room-name input', 'Fishing club');
  await page.click('#friends-panel .fr-pick-row:has-text("Mina")');
  await page.click('#friends-panel .fr-pick-row:has-text("Joon")');
  if ((await page.textContent('#friends-panel .fr-pick-head .fr-count')) !== '3/20') throw new Error('count');
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-pick.png' });
  await page.click('#friends-panel .fr-make');
  await page.waitForSelector('#friends-panel .fr-sys', { timeout: 5000 });
  const sys = await page.textContent('#friends-panel .fr-sys');
  if (!/Mina, Joon/.test(sys)) throw new Error('notice: ' + sys);
  if ((await page.textContent('#friends-panel .fr-title')) !== 'Fishing club3') throw new Error('title: ' + await page.textContent('#friends-panel .fr-title'));

  step = 'talking in the room';
  await page.fill('#friends-panel .fr-send input', 'Ttukseom at 7?');
  await page.click('#friends-panel .fr-go');
  await page.waitForSelector('#friends-panel .fr-msg.mine:has-text("Ttukseom at 7?")', { timeout: 5000 });
  // Mina answers (another tab).
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mkfriends.local'));
    const me = Object.keys(s.names).find((u) => s.names[u] === 'Friend B');
    const id = Object.keys(s.rooms)[0];
    s.seq += 1;
    const message = { id: 'l' + s.seq, from: 'e2e-mina', to: null, room: id, name: 'Mina', body: 'I am in!', at: new Date().toISOString() };
    s.msgs.push(message);
    localStorage.setItem('mkfriends.local', JSON.stringify(s));
    new BroadcastChannel('mk-friends').postMessage({ type: 'm', message, targets: [me] });
  });
  await page.waitForSelector('#friends-panel .fr-msg:not(.mine):has-text("I am in!")', { timeout: 5000 });
  // A long chat: only the messages scroll, the top and the send bar stay (Yozi 12-08).
  const lay = await page.evaluate(() => {
    const p = document.querySelector('#friends-panel');
    const m = p.querySelector('.fr-msgs');
    const one = m.querySelector('.fr-msg');
    for (let i = 0; i < 40; i++) m.prepend(one.cloneNode(true));
    m.scrollTop = m.scrollHeight;
    const r = (e) => e.getBoundingClientRect();
    return { ps: p.scrollHeight - p.clientHeight, ms: m.scrollHeight - m.clientHeight, pt: r(p).top, pb: r(p).bottom,
      head: r(p.querySelector('.fr-head')).top, send: r(p.querySelector('.fr-send')).bottom };
  });
  if (lay.ps > 1) throw new Error('the panel scrolls in a chat: ' + JSON.stringify(lay));
  if (lay.ms < 100) throw new Error('messages do not scroll: ' + JSON.stringify(lay));
  if (lay.head < lay.pt || lay.head > lay.pt + 90) throw new Error('top not shown: ' + JSON.stringify(lay));
  if (Math.abs(lay.pb - lay.send) > 12) throw new Error('send bar not at the bottom: ' + JSON.stringify(lay));
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-chat.png' });

  step = 'rename and invite from ☰';
  await page.click('#friends-panel .fr-menu-btn');
  await page.waitForSelector('#friends-panel .fr-side-panel', { timeout: 5000 });
  if ((await page.$$('#friends-panel .fr-member')).length !== 3) throw new Error('members');
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-menu.png' });
  await page.click('#friends-panel .fr-rename');
  await page.fill('#friends-panel .fr-side-panel input', 'Han river crew');
  await page.click('#friends-panel .fr-side-panel button[type=submit]');
  await page.waitForFunction(() => document.querySelector('#friends-panel .fr-side-title')?.textContent === 'Han river crew', null, { timeout: 5000 });
  await page.click('#friends-panel .fr-invite');
  await page.waitForSelector('#friends-panel .fr-pick-row:has-text("Sora")', { timeout: 5000 });
  if (await page.$('#friends-panel .fr-pick-row:has-text("Mina")')) throw new Error('Mina is already in');
  await page.click('#friends-panel .fr-pick-row:has-text("Sora")');
  await page.click('#friends-panel .fr-make');
  await page.waitForFunction(() => [...document.querySelectorAll('#friends-panel .fr-sys')].some((e) => /Sora/.test(e.textContent)), null, { timeout: 5000 });

  step = 'the chats list';
  await page.click('#friends-panel .fr-back');
  await page.waitForSelector('#friends-panel .fr-room .fr-room-face', { timeout: 5000 });
  const room = await page.textContent('#friends-panel .fr-room:has(.fr-room-face)');
  if (!/Han river crew/.test(room) || !/4/.test(room)) throw new Error('room row: ' + room);
  if (shotDir) await page.screenshot({ path: shotDir + '/gr-chats.png' });

  step = 'leaving';
  await page.click('#friends-panel .fr-room:has(.fr-room-face)');
  await page.click('#friends-panel .fr-menu-btn');
  await page.click('#friends-panel .fr-leave');
  await page.waitForSelector('#friends-panel .fr-tabs', { timeout: 5000 });
  await page.waitForTimeout(300);
  if (await page.$('#friends-panel .fr-room .fr-room-face')) throw new Error('room still listed');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error('FAIL at', step, '-', e.message);
  if (errors.length) console.error(errors.join('\n'));
} finally {
  await browser.close();
}
console.log(ok ? 'PASS group rooms' : 'FAIL');
process.exit(ok ? 0 : 1);
