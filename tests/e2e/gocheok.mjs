// End-to-end check: the concert in Gocheok Sky Dome, on a clock we move.
// Walk in during the last chorus of a song, tap the light stick on the beat
// until it sends a wave, pick each spot, go up on stage, fill the encore
// alone, and walk out of the door.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/gocheok.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { programme } from '../../src/core/gocheok-show.js';

const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3] || null;
const assert = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) process.exitCode = 1; };
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1 });
// __showAt(t): the clock jumps to t seconds after a show's start.
await ctx.addInitScript(() => { const real = Date.now.bind(Date); let off = 0; Date.now = () => real() + off; window.__showAt = (t) => { const n = Date.now() / 1000; off += (t - (n % 3600)) * 1000; }; });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2egocheok' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
const P = programme(), at = (part, n = 0) => P.filter((p) => p.part === part)[n].from;
const state = () => page.evaluate(() => { const g = __mk.gocheok(); return g && { ...g, tap: 0 }; });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };

await page.evaluate((t) => window.__showAt(t), at('song') + 40);
await page.evaluate(() => __mk.enter('gocheok-sky-dome'));
await page.waitForFunction(() => __mk.gocheok()?.here, null, { timeout: 60000 });
await page.waitForTimeout(2500);
assert((await state()).part === 'song', 'a song is on as we walk in');
assert(/Light stick/.test(await page.evaluate(() => __mk.action())), 'the button is the light stick');
await shot('door');
const g = await page.evaluate(() => __mk.gpu());
console.log('drawn', g);
assert(g.calls < 300 && g.tris < 150000, 'inside the room budget (docs/PERFORMANCE.md)');

// Tap right on the beat, as the ring closes.
await page.setViewportSize({ width: 320, height: 240 }); // (software GL: small, so the frames keep up with the beat)
const waved = await page.evaluate(() => new Promise((done) => {
  let last = -1, best = 0; const t0 = performance.now();
  const tick = () => { const g = __mk.gocheok(), b = g.beat; if (b && b.phase < 0.2 && b.beat !== last) { const was = g.combo; last = b.beat; g.tap(); best = Math.max(best, __mk.gocheok().combo); if (was >= 7) return done({ best, up: __mk.gocheok().up }); } if (performance.now() - t0 > 25000) return done({ best, late: true }); setTimeout(tick, 5); };
  tick();
}));
await page.setViewportSize({ width: 1000, height: 640 });
console.log(waved);
assert(!waved.late && waved.up === 1, 'eight on the beat send a wave, my stick is up');
await page.waitForTimeout(500); await shot('wave');

for (const [spot, lo, hi] of [['floor', -5.3, -5.1], ['lower', -4.8, 0], ['upper', 6, 18]]) {
  await page.click('#gocheok-seats'); if (spot === 'floor') await shot('panel');
  await page.click(`#gocheok-panel [data-spot="${spot}"]`);
  await page.waitForTimeout(1200);
  const y = await page.evaluate(() => __mk.gocheok().at[1]);
  assert(y > lo && y < hi, `${spot}: standing at y ${y.toFixed(2)}`);
  await shot('spot-' + spot);
}

// The song itself, once the music is on: streamed, and on the clock.
assert(!(await state()).sound, 'music off: no song downloaded');
await page.evaluate((t) => { document.getElementById('music-btn').click(); window.__showAt(t); }, at('song') + 60);
await page.waitForTimeout(6000);
const so = (await state()).sound;
console.log('song', so);
assert(so && Math.abs(so.at - so.want) < 0.3, 'the song plays on the clock');
// Dark, then all on with the hit.
await page.evaluate((t) => window.__showAt(t), at('song') + 1);
await page.waitForTimeout(1200); await shot('dark');
await page.evaluate((t) => window.__showAt(t), at('song') + 7.3); // (the countdown is sung in the dark)
await page.waitForFunction(() => /Three, two, one/.test(document.querySelector('#gocheok-line')?.textContent) && __mk.gocheok().beat.dark, null, { timeout: 3000 }).then(() => assert(true, 'the lyrics, on their time'), () => assert(false, 'the lyrics, on their time'));
await page.waitForFunction(() => { const s = __mk.gocheok(); return s.beat && !s.beat.dark; }, null, { timeout: 8000 });
await page.waitForTimeout(700); await shot('on');

// Between the songs: thanks and the next song, as a caption and out loud.
await page.evaluate((t) => { const say = speechSynthesis.speak; window.__said = []; speechSynthesis.speak = (u) => { window.__said.push([u.text, u.pitch]); say.call(speechSynthesis, u); }; speechSynthesis.getVoices = () => []; window.__showAt(t); }, at('talk'));
await page.waitForFunction(() => /Walk With Me/.test(document.querySelector('#gocheok-line')?.textContent), null, { timeout: 12000 });
await shot('talk');
const said = await page.evaluate(() => window.__said);
console.log('said', said);
assert(said.length === 2 && /Thank you/.test(said[0][0]) && said[0][1] !== said[1][1], 'two of them speak, each in his own voice');

await page.evaluate((t) => window.__showAt(t), at('guest') + 4);
await page.waitForFunction(() => /Go up/.test(__mk.action() || ''), null, { timeout: 8000 });
await page.keyboard.press('KeyE');
await page.waitForTimeout(2500);
assert((await state()).words > 0.5, 'up on stage, the crowd writes');
assert(Math.abs(await page.evaluate(() => __mk.gocheok().at[1]) + 3.5) < 0.05, 'standing on the stage');
await shot('guest');

await page.evaluate((t) => window.__showAt(t), at('call') + 1);
await page.waitForTimeout(800);
for (let i = 0; i < 16; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(150); }
let s = await state();
console.log('back at', s.at);
assert(s.full, `the encore filled alone (${s.taps})`);
await shot('call');
await page.evaluate((t) => window.__showAt(t), at('song', 2) + 20);
await page.waitForTimeout(1500);
s = await state();
assert(s.part === 'song' && s.song === 2, 'one more song');
await page.evaluate(() => window.__showAt(900));
await page.waitForTimeout(1500);
console.log('later:', (await state()).part);
await shot('rehearsal');
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
if (S) console.log(await page.evaluate(() => document.querySelector('#gocheok-seats') && 'button left behind'));
console.log('errors', errors);
assert(!errors.length, 'no page errors');
await browser.close();
