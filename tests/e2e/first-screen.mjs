// A first visit opens on the character screen: language, character, name and
// Start on one screen, with no "Next" before it (main.js firstScreenIsLook).
// Automated browsers keep the old two steps (the other e2e runs press Next),
// so this run hides navigator.webdriver to see what a person sees.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/first-screen.mjs http://localhost:4173/
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const browser = await chromium.launch({
  executablePath: process.env.E2E_CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
await useFakeRealtime(ctx, 'first-screen');
await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const check = (ok, what) => { if (!ok) errors.push(what); };
try {
  await page.goto(url + '?debug&weather=clear&room=first' + Math.random().toString(36).slice(2, 8));
  await page.waitForSelector('#step-look.first:not([hidden])', { timeout: 90000 });
  check(await page.isHidden('#step-lang'), 'the language screen still shows');
  check(await page.isHidden('#back-btn'), 'Back shows with nothing to go back to');
  // The language is picked on this screen, and the screen stays.
  await page.click('#lang-grid-look .lang-current');
  await page.click('#lang-grid-look .lang-list button[lang=ko]');
  await page.waitForFunction(() => document.documentElement.lang === 'ko' || /캐릭터/.test(document.querySelector('.look-title').textContent), null, { timeout: 10000 });
  check(await page.isVisible('#step-look'), 'picking a language left the character screen');
  check(/[가-힣]/.test(await page.textContent('#look-lock')), 'the ✨ line kept the old language');
  await page.fill('#nickname', 'First' + (Date.now() % 10000));
  // (Pressed from inside the page, with room for a slow runner: see multiplayer.mjs.)
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible' });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
} catch (e) { errors.push(e.message.split('\n')[0]); }
await browser.close();
if (errors.length) {
  console.error('First screen FAILED:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('First screen OK');
