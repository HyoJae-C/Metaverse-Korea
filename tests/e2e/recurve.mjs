// End-to-end check: Modu Archery Field in Ttukseom Han River Park. At a lane
// on the shooting line the 🎯 button opens the desk; a paid practice end
// puts you on the line; a short pull is only let down; a full draw with the
// pin raised onto the gold and let go flies an arrow; six arrows end the
// session on the result card. Then a match against the field's club archer:
// you and the NPC take turns, sets are scored, it ends with a winner.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/recurve.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const [W, H] = [1000, 700];
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
const mk = (f, ...x) => page.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const label = async () => [await mk('action'), ...((await mk('choices')) || [])].join('|');
const until = async (f, ms = 15000, what = '') => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return; await wait(100); } throw new Error('timed out ' + what + ' ' + await label() + ' ' + JSON.stringify(await mk('recurve'))); };
const shot = async (name) => { if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` }); };
// One arrow: pull down to the anchor, raise the pin from low on the face to the gold, hold a moment, let go.
async function arrow(n, snap) {
  await page.mouse.move(W / 2, 200); await page.mouse.down();
  await page.mouse.move(W / 2, 200 + H * 0.19, { steps: 8 });
  await wait(150);
  // the pin comes up 0.42 m low: move the finger up by that many pixels (÷ the gain)
  const mPerPx = (2 * Math.tan((5.5 * Math.PI) / 360) * 17.5) / H;
  await page.mouse.move(W / 2, 200 + H * 0.19 - 0.42 / (mPerPx * 0.5), { steps: 10 });
  await wait(900);
  if (snap) await shot('recurve-aim');
  await page.mouse.up();
  await wait(500);
  if (snap) await shot('recurve-flight');
  await wait(1200);
  if (snap) await shot('recurve-landed');
}
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Archer');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  const { spot } = await mk('recurve');
  if (!spot) throw new Error('no recurve landmark');
  // Behind the line, looking down the field.
  const back = (d) => [spot.x - Math.sin(spot.ry) * d, spot.z - Math.cos(spot.ry) * d]; // (the field's +z, world)
  const [bx, bz] = back(-9);
  await mk('place', bx, bz); await mk('face', spot.ry + Math.PI);
  await until(async () => (await mk('recurve')).npcs > 0, 30000, 'field built');
  await wait(2500);
  await shot('recurve-walk-up');
  // Lane 2 (index 1): its spot on the line.
  const lx = -1.25, lz = 0.4;
  const at = [spot.x + lx * Math.cos(spot.ry) + lz * Math.sin(spot.ry), spot.z - lx * Math.sin(spot.ry) + lz * Math.cos(spot.ry)];
  await mk('place', at[0], at[1]);
  await until(async () => (await label()).includes('🎯'), 20000, 'archery button');
  const ch = await mk('choices');
  if (ch) await mk('pick', ch.findIndex((c) => c.includes('🎯'))); else await mk('act');
  await page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 5000 });
  await shot('recurve-desk');
  await page.click('.rcv-panel .primary');
  await page.click('.spend-ask .primary', { timeout: 5000 });
  await until(async () => (await mk('recurve')).playing, 5000, 'practice started');
  await wait(800);
  await shot('recurve-rest');
  // A short pull: let down.
  await page.mouse.move(W / 2, H / 2); await page.mouse.down(); await page.mouse.move(W / 2, H / 2 + 40, { steps: 4 }); await page.mouse.up();
  await wait(300);
  for (let n = 0; n < 6; n++) {
    await until(async () => (await mk('recurve')).phase === 'rest', 9000, 'next arrow');
    await arrow(n, n === 0);
  }
  await page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 8000 });
  const res = await page.textContent('.rcv-panel');
  console.log('practice:', res.slice(0, 140));
  if (!/End 1|1엔드/.test(res)) throw new Error('no end on the result');
  await shot('recurve-result');
  await page.click('.rcv-panel .chip.big');
  // A match against the club archer.
  await until(async () => (await label()).includes('🎯'), 8000, 'button again');
  const ch2 = await mk('choices');
  if (ch2) await mk('pick', ch2.findIndex((c) => c.includes('🎯'))); else await mk('act');
  await page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 5000 });
  await page.click('.rcv-panel .rcv-row button >> nth=0');
  await page.click('.spend-ask .primary', { timeout: 5000 });
  await until(async () => (await mk('recurve')).match, 5000, 'match started');
  let shots = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    const s = await mk('recurve');
    if (!s.playing) break;
    if (s.phase === 'rest' && s.match.turn === s.match.me) { await arrow(shots, shots === 0 && false); shots++; if (shots === 2) await shot('recurve-match'); continue; }
    if (s.phase === 'wait' && shots === 3) await shot('recurve-npc-turn');
    await wait(250);
  }
  await page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 8000 });
  const res2 = await page.textContent('.rcv-panel');
  console.log('match:', shots, 'arrows;', res2.slice(0, 160));
  if (!/Set 1|1세트/.test(res2)) throw new Error('no sets on the match result');
  await shot('recurve-match-result');
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
} catch (e) {
  console.error(e.message);
  await shot('recurve-fail').catch(() => {});
} finally {
  await browser.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
