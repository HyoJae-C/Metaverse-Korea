// End-to-end check: Star Coin Noraebang with pretend microphones. A singer
// scores, a silent one with loud speakers doesn't, a blocked microphone says
// so and the rhythm game is still there; the microphone stops afterwards.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/noraebang.mjs http://localhost:4173/      (SHOTS=dir for pictures)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
async function visit(name, mic, view) {
  const ctx = await browser.newContext({ viewport: view, hasTouch: true, locale: 'ko-KR' });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage(), shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}-${n}.png` }) : null);
  page.on('pageerror', (e) => { errors.push(name + ': ' + e.message); });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (!window.mic) throw new DOMException('no', 'NotAllowedError');
      const C = new AudioContext(), D = C.createMediaStreamDestination(); window.track = D.stream.getTracks()[0];
      const wait = setInterval(() => {
        const s = __mk.noraebang().state(); if (s.state !== 'sing') return; clearInterval(wait);
        const at = C.currentTime + (s.start - s.now), b = C.createBufferSource(), v = C.createGain();
        b.buffer = s.backing; v.gain.value = window.mic.bleed; b.connect(v).connect(D); b.start(at + 0.09);
        if (window.mic.sing) for (const n of s.notes) { const o = C.createOscillator(), k = C.createGain(), t = at + n.t + 0.1; o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((n.m - 12 - 69) / 12); k.gain.value = 0; k.gain.setValueAtTime(0.15, t); k.gain.setValueAtTime(0, t + n.d); o.connect(k).connect(D); o.start(t); o.stop(t + n.d + 0.1); }
      }, 20);
      return D.stream;
    };
  });
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 10));
  await page.click('#next-btn');
  await page.fill('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.enter('star-noraebang'));
  await page.waitForFunction(() => __mk.room().id === 'star-noraebang');
  await shot('door');
  const [x, z] = mic?.left ? [-4.4, -2.9] : [4.4, 0.6]; // room 3 or room 2
  await page.evaluate(([a, b]) => __mk.goto(a, b, 0), [x, z]);
  await page.waitForTimeout(900);
  assert.match(await page.evaluate(() => __mk.action()), /내 마이크/);
  await page.evaluate(() => __mk.act()); // (the sofa is in reach too, so a list: sing or sit down)
  await page.locator('#action-menu button', { hasText: '내 마이크' }).first().click();
  await page.waitForSelector('.nb:not([hidden]) .nb-go');
  await page.evaluate((m) => { window.mic = m; }, mic);
  await page.waitForTimeout(1200); await shot('desk');
  await page.click('.nb-go');
  const state = () => page.evaluate(() => { const { state, t, last } = __mk.noraebang().state(); return { state, t, score: last?.score }; });
  if (!mic) {
    await page.waitForSelector('.nb .nb-warn');
    await page.click('.nb > div > button:last-child'); // without a microphone: the rhythm game
    await page.waitForSelector('#karaoke-panel:not([hidden]) .lp-row');
    assert.equal(await page.evaluate(() => document.body.classList.contains('nb-on')), false);
    console.log(name, 'blocked microphone, the rhythm game instead'); await ctx.close(); return;
  }
  await page.waitForFunction(() => __mk.noraebang().state().t > 8, null, { timeout: 40000 }); await shot('sing');
  await page.waitForFunction(() => __mk.noraebang().state().state === 'result', null, { timeout: 60000 });
  await page.waitForTimeout(1800); await shot('score');
  const { score } = await state(); console.log(name, score);
  if (mic.sing) assert.ok(score >= 90, 'a singer: ' + score); else assert.ok(score <= 5, 'only the speakers: ' + score);
  assert.equal(await page.evaluate(() => window.track.readyState), 'ended', 'the microphone is off again');
  // Again, and out of the shop in the middle of it.
  await page.click('.nb-go'); await page.waitForFunction(() => __mk.noraebang().state().state === 'sing');
  await page.keyboard.press('Escape'); await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => window.track.readyState + document.body.classList.contains('nb-on') + __mk.noraebang().open), 'endedfalsefalse');
  await shot('after'); await ctx.close();
}
try {
  const phone = { width: 390, height: 780 }, wide = { width: 1200, height: 750 };
  await Promise.all([visit('Singer', { sing: true, bleed: 0.1 }, wide), visit('Silent', { sing: false, bleed: 0.5, left: true }, phone), visit('Blocked', null, phone)]);
  assert.deepEqual(errors, []);
  console.log('noraebang ok');
} finally { await browser.close(); }
