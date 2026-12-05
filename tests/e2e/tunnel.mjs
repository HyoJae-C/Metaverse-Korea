// End-to-end check: the operators' tunnel (game/tunnel.js). A (an operator)
// types "/땅굴 <place>" in the chat: A sinks into a mound of earth, is gone
// under the ground behind a screen of passing earth, and comes up out of
// another mound at the place. B, standing next to A, sees the earth fly.
// Run against the dev server, where everyone counts as an operator:
//   npx vite --port 5173 &
//   node tests/e2e/tunnel.mjs http://localhost:5173/ [place] [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:5173/';
const place = process.argv[3] || '63빌딩';
const shotDir = process.argv[4] || null;
const launch = () => chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const browsers = [];
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function join(name) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: shotDir ? 2 : 1 });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const until = async (f, ms = 120000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { const v = await f(); if (v) return v; await wait(150); } return null; };
const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` }); };
const state = (page) => page.evaluate(() => { const tn = window.__mk.tunnel(), p = window.__mk.sky().me.root.position; return { phase: tn.loaded ? tn.phase : null, ends: tn.loaded ? tn.ends : 0, x: +p.x.toFixed(1), y: +p.y.toFixed(2), z: +p.z.toFixed(1) }; });

let ok = false;
try {
  const a = await join('Mole'), b = await join('Watcher');
  const at = await a.evaluate(() => window.__mk.outside());
  await b.evaluate(([x, z]) => window.__mk.place(x + 3, z - 3), [at.x, at.z]);
  await a.evaluate(() => window.__mk.cam({ pitch: 0.35, dist: 9 }));
  await wait(1500);

  // An unknown place: said so, and nothing happens.
  await a.click('#chat-btn');
  await a.fill('#chat-input', '/땅굴 없는곳없는곳');
  await a.press('#chat-input', 'Enter');
  await until(() => a.evaluate(() => window.__mk.tunnel().loaded));
  await wait(1500);
  if ((await state(a)).phase) throw new Error('an unknown place started a dig');

  // The dig.
  await a.fill('#chat-input', '/땅굴 ' + place);
  await a.press('#chat-input', 'Enter');
  if (!await until(async () => (await state(a)).phase === 'dig', 60000)) throw new Error('the code did nothing');
  if (!await until(async () => (await state(a)).y < -0.8)) throw new Error('A did not sink');
  await shot(a, 'tunnel-1-dig'); await shot(b, 'tunnel-1-dig-watcher');
  const seen = await until(() => b.evaluate(() => { const tn = window.__mk.tunnel(); return tn.loaded && tn.ends; }), 20000);
  if (!seen) throw new Error('B saw no earth fly');
  if (!await until(async () => (await state(a)).phase === 'under')) throw new Error('A never went under');
  await wait(500); await shot(a, 'tunnel-2-under');
  const under = await state(a);
  if (under.y > -2) throw new Error('under the ground A should be out of sight: ' + JSON.stringify(under));
  const far = Math.hypot(under.x - at.x, under.z - at.z);
  if (far < 100) throw new Error(`A is only ${far.toFixed(0)} m from the start`);
  if (!await a.evaluate(() => document.querySelector('.tunnel-veil')?.classList.contains('on'))) throw new Error('no screen of earth');
  if (!await until(async () => { const s = await state(a); return s.phase === 'rise' && s.y > -1.2; })) throw new Error('A never dug up');
  await shot(a, 'tunnel-3-rise');
  if (!await until(async () => !(await state(a)).phase)) throw new Error('the trip never ended');
  await wait(600); await shot(a, 'tunnel-4-out');
  const out = await state(a);
  if (Math.abs(out.x - under.x) > 0.2 || Math.abs(out.z - under.z) > 0.2) throw new Error('A came up somewhere else');
  if (await a.evaluate(() => document.querySelector('.tunnel-veil').classList.contains('on'))) throw new Error('the screen of earth stayed');
  // Walking again, on the ground; the mounds sink away.
  await a.evaluate(() => document.activeElement?.blur()); // (out of the chat box)
  await a.keyboard.down('w'); await wait(2500); await a.keyboard.up('w');
  const walked = await state(a);
  if (Math.hypot(walked.x - out.x, walked.z - out.z) < 0.5) throw new Error('A cannot walk after the trip');
  if (!await until(async () => (await state(a)).ends === 0, 60000)) throw new Error('the mounds stayed');
  console.log(`dug ${far.toFixed(0)} m to ${place}: up at (${out.x}, ${out.z}), y ${out.y}`);
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error('FAIL:', e.message);
} finally {
  for (const b of browsers) await b.close();
}
process.exit(ok ? 0 : 1);
