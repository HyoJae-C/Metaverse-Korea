// End-to-end check: Modu Dance Academy (Hongdae). Walk up to the teacher,
// open the class list, pay for the starter move, watch, then tap on every
// beat of your turn: the move is learned and goes on the emote wheel in
// place of 😂; key 3 then dances it.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/dance-academy.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=dance' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Dancer');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(300000, 'test'));
  await page.evaluate(() => __mk.enter('modu-dance-academy'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  const [cx, cz] = await page.evaluate(() => __mk.clerkAt());
  await page.evaluate(([x, z]) => __mk.place(x, z + 2), [cx, cz]);
  await page.waitForFunction(() => (__mk.action() || '').includes('💃'), null, { timeout: 10000 });
  await page.waitForTimeout(1500);
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-inside.png` });
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.dance-panel .dance-row', { timeout: 15000 });
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-list.png` });
  await page.click('.dance-panel .dance-row');
  await page.click('.spend-ask .primary', { timeout: 5000 });
  await page.waitForSelector('.dance-lesson:not([hidden])', { timeout: 10000 });
  await page.waitForTimeout(1800);
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-watch.png` });
  // Tap on every beat of the turn.
  await page.evaluate(() => new Promise((done) => {
    const tapped = new Set();
    const step = () => {
      const L = __mk.dance.lesson;
      if (!L) { done(); return; }
      const pos = __mk.dance.beatPos(), n = Math.round(pos);
      if (n >= L.turn && n < L.end && Math.abs(pos - n) < 0.08 && !tapped.has(n)) {
        tapped.add(n);
        document.querySelector('.dance-lesson .tap').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      }
      if (n === L.turn + 4 && !window.__shot) window.__shot = 1;
      if (pos > L.end + 1) { done(); return; }
      requestAnimationFrame(step);
    };
    step();
  }));
  await page.waitForSelector('.dance-panel .dance-slots', { timeout: 10000 });
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-slots.png` });
  await page.click('.dance-panel .dance-slots button[aria-label="laugh"]');
  await page.waitForSelector('.dance-panel .dance-slots button.on', { timeout: 5000 });
  await page.click('.dance-panel .sheet-x');
  await page.keyboard.press('3');
  await page.waitForTimeout(1200);
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-emote.png` });
  // The wheel: 👏 in 😂's place, and the 💃 petal for the slots.
  await page.click('#emote-main');
  await page.waitForSelector('#emotes .emote-dance-edit:not([hidden])', { timeout: 5000 });
  const laugh = await page.textContent('#emotes button[aria-label="dn-step"]');
  if (laugh !== '👏') throw new Error('the wheel has no dance: ' + laugh);
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-wheel.png` });
  await page.click('#emotes .emote-dance-edit');
  await page.waitForSelector('.dance-panel .dance-row.done', { timeout: 5000 });
  await page.click('.dance-panel .sheet-x');
  const slots = await page.evaluate(() => JSON.parse(localStorage.getItem('mk.danceSlots') || '{}'));
  if (slots.laugh !== 'step') throw new Error('slot not saved: ' + JSON.stringify(slots));
  ok = !errors.length;
} catch (e) {
  console.error(e.message);
  if (shotDir) await page.screenshot({ path: `${shotDir}/dance-fail.png` }).catch(() => {});
}
if (errors.length) console.error('page errors:', errors);
await browser.close();
console.log(ok ? 'dance academy e2e OK' : 'dance academy e2e FAILED');
process.exit(ok ? 0 : 1);
