// End-to-end check: two separate browsers join the same room and see each
// other. Realtime runs on a fake server in this script (fake-realtime.mjs),
// not on the live Supabase project; E2E_REAL_REALTIME=1 uses the real one.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/multiplayer.mjs http://localhost:4173/
import { chromium } from 'playwright';
import { useFakeRealtime, summary, log as rtLog } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
// Each player gets a browser of their own, as in real life. Two contexts in
// one browser share its GPU process: with software GL the second player's
// start-up queued behind the first player's frames (~53 s here vs ~10 s
// with its own browser; 70-90 s on CI runners).
const launch = () => chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const browsers = [];
const errors = [];
// A fresh room per run, so visitors on the live site (same Supabase project)
// or a parallel CI run can't change the player count.
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);

async function join(name, lang = null) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await useFakeRealtime(ctx, name);
  if (lang) await ctx.addInitScript((l) => { if (!localStorage.getItem('mk.lang')) localStorage.setItem('mk.lang', l); }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => (m.type() === 'warning' || m.type() === 'error') && errors.push(`${name}: ${m.text()}`));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM); // private test room; debug exposes window.__mk
  await page.click('#next-btn');
  // Type key by key (fill() bypasses key handlers and once hid a bug here).
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  if ((await page.inputValue('#nickname')) !== name) throw new Error('nickname field did not accept typing');
  // Building the world blocks the page, and a plain page.click() can time out
  // waiting for the click to come back on a slow runner. So press the button
  // from inside the page on the next tick (the same click handler runs) and
  // wait for the HUD instead, with room for a slow runner.
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible' });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  // First visit: the welcome coins card covers the screen until it's closed.
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}

const a = await join('E2E A', 'ko'); // (A reads in Korean: quick chat shows in the reader's language)
const b = await join('E2E B');
let ok = false;
try {
  // Meeting in the test room (the online badge counts everyone on the live
  // map, so visitors can raise it; check the people around us instead).
  await a.waitForFunction(() => __mk.near() === 1, null, { timeout: 20000 });
  await b.keyboard.down('KeyW');
  await b.waitForTimeout(1000);
  await b.keyboard.up('KeyW');
  await b.click('#emote-main'); // open the emote wheel
  await b.click('#emotes button >> nth=0');
  await a.waitForSelector('.bubble', { timeout: 15000 }); // CI renders at ~2 fps
  // Text chat reaches the other player as a bubble and a log line.
  await b.click('#chat-btn');
  await b.fill('#chat-input', 'hello from B');
  await b.press('#chat-input', 'Enter');
  await a.waitForFunction(() => document.querySelector('#chat-log')?.textContent.includes('hello from B'), null, { timeout: 15000 });
  // Quick chat (😊 → 💬): B taps "Hi!" and A, reading in Korean, sees 안녕하세요!.
  await b.press('#chat-input', 'Escape');
  await b.click('#emote-main');
  await b.click('#emotes .emote-quick-open');
  await b.click('#emotes .quick-chat [data-line="hi"]');
  await a.waitForFunction(() => document.querySelector('#chat-log')?.textContent.includes('안녕하세요!'), null, { timeout: 15000 });
  await b.click('#chat-btn');
  // On the street, chat from someone more than 10 m away is not shown.
  const [ax0, az0] = await a.evaluate(() => __mk.me());
  await b.evaluate(([x, z]) => __mk.goto(x + 25, z), [ax0, az0]);
  // Wait until A has B's new spot, so the check is about distance, not timing.
  // (At 1-2 fps on CI this took just over 10 s once.)
  await a.waitForFunction(([x, z]) => __mk.peers().some((p) => p.name === 'E2E B' && Math.hypot(p.x - x, p.z - z) > 20), [ax0, az0], { timeout: 20000 });
  await b.fill('#chat-input', 'too far to hear');
  await b.press('#chat-input', 'Enter');
  await a.waitForTimeout(2500);
  if (await a.evaluate(() => document.querySelector('#chat-log')?.textContent.includes('too far to hear'))) throw new Error('street chat from 25 m away was shown');
  await b.press('#chat-input', 'Escape');
  // Area cells: far away we drop out of each other's rooms, back nearby we meet again.
  const [ax, az] = await a.evaluate(() => __mk.me());
  await b.evaluate(([x, z]) => __mk.goto(x + 700, z), [ax, az]);
  // The online badge is the server's count of everyone on the map
  // (net/online.js live_count), not the people around us, so it doesn't drop
  // when we part. Test rooms never report a spot, so the two of us aren't in
  // that count: it is whoever is on the live site (often nobody at night).
  // The "now" part shows from 5 people up (operators always); today's
  // visitors show when the server knows them (072).
  await a.waitForFunction(() => __mk.near() === 0, null, { timeout: 15000 });
  const badge = await a.evaluate(() => { const o = document.querySelector('#online'); return { all: __mk.onlineAll(), today: __mk.onlineToday(), hidden: o.hidden, now: o.textContent.includes('🟢'), visits: o.textContent.includes('👣') }; });
  if (!(badge.all >= 1)) throw new Error(`online count should come from the server (got ${badge.all})`);
  const wantNow = badge.all >= 5, wantVisits = badge.today > 0;
  if (badge.hidden === (wantNow || wantVisits) || badge.now !== wantNow || badge.visits !== wantVisits) throw new Error(`online badge: "now" from 5 people, today's visitors when known (${JSON.stringify(badge)})`);
  if (wantVisits && badge.today < badge.all) throw new Error(`today's visitors can't be fewer than now (${JSON.stringify(badge)})`);
  await b.evaluate(([x, z]) => __mk.goto(x + 3, z), [ax, az]);
  await a.waitForFunction(() => __mk.near() === 1, null, { timeout: 15000 });
  // On the live street only friends see each other (test rooms show
  // everyone until asked): strangers vanish, but their chat is still heard.
  for (const p of [a, b]) await p.evaluate(() => __mk.friendsOnly(true));
  for (const p of [a, b]) await p.waitForFunction(() => __mk.near() === 0 && __mk.peers().length === 0, null, { timeout: 15000 });
  await b.click('#chat-btn');
  await b.fill('#chat-input', 'anyone around?');
  await b.press('#chat-input', 'Enter');
  await b.press('#chat-input', 'Escape');
  await a.waitForFunction(() => [...document.querySelectorAll('#chat-log .chat-line')].some((l) => l.textContent.includes('E2E B') && l.textContent.includes('anyone around?')), null, { timeout: 15000 });
  if (await a.evaluate(() => __mk.peers().length)) throw new Error('a stranger was shown on a friends-only street');
  // Friends now: each shows the other at once, where they stand.
  await a.evaluate(() => __mk.giftFriends(['E2E B']));
  await b.evaluate(() => __mk.giftFriends(['E2E A']));
  const [bx, bz] = await b.evaluate(() => __mk.me());
  await a.waitForFunction(([x, z]) => __mk.near() === 1 && __mk.peers().some((p) => p.name === 'E2E B' && Math.hypot(p.x - x, p.z - z) < 2), [bx, bz], { timeout: 20000 });
  await b.waitForFunction(() => __mk.near() === 1, null, { timeout: 15000 });
  ok = true;
} catch (e) {
  errors.push('assertion: ' + e.message);
  // Diagnostics: what each player sees, and how fast the page is rendering.
  for (const [n, p] of [['A', a], ['B', b]]) {
    const info = await p.evaluate(async () => {
      const t0 = performance.now(); let f = 0;
      await new Promise((r) => { const tick = () => (++f < 10 ? requestAnimationFrame(tick) : r()); requestAnimationFrame(tick); });
      const o = document.querySelector('#online');
      const me = window.__mk?.me?.();
      const peers = (window.__mk?.peers?.() || []).map((p) => ({ name: p.name, dist: me ? +Math.hypot(p.x - me[0], p.z - me[1]).toFixed(1) : null }));
      const log = [...document.querySelectorAll('#chat-log .chat-line')].map((l) => l.textContent).slice(-4);
      return { online: o.hidden ? 'hidden' : o.textContent, near: window.__mk?.near?.(), peers, chat: window.__mk?.chatState?.(), log, fps: Math.round(10000 / (performance.now() - t0)) };
    }).catch((err) => ({ error: err.message }));
    errors.push(`${n}: ${JSON.stringify(info)}`);
  }
  errors.push(...rtLog.slice(-30));
}
await a.screenshot({ path: 'e2e-multiplayer.png' });
console.log(ok ? 'PASS: players see each other, emotes and chat arrive, area cells switch' : 'FAIL');
console.log(summary());
if (errors.length) console.log(errors.join('\n'));
for (const b of browsers) await b.close();
process.exit(ok ? 0 : 1);
