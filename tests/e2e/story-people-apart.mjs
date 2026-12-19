// Two of 「서울 나들이」's people never end up on one spot, however the list
// is made: everyone of the story line comes in one after another (as when
// one is done and the next comes), the list is made anew each time and the
// newcomer's spot is asked for first (as the 📅 list does). Someone already
// standing must keep their spot, and every two must stay a few steps apart
// (반지호 stood on 봉덕수 by Ttukseom, JH 2026-12-19: the list made anew
// worked the spots out again in another order).
//   npx vite --port 5173 &
//   node tests/e2e/story-people-apart.mjs http://localhost:5173/
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Apart');
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__mk.people?.(), null, { timeout: 60000 });
  const bad = await page.evaluate(async () => {
    // (the game's own way in: one is done, the next comes; no source files, so it runs on the built game too)
    const tp = window.__mk.people(), q = tp.quest, s = q.s, bad = [], first = new Map();
    q.level = () => null; // (nobody held back by level)
    s.open = []; s.f = 0; q.list = null;
    for (let guard = 0; guard < 400; guard++) {
      for (const e of s.open) e.st = 2; // (everyone so far done: the next comes in)
      const before = s.f;
      q._firsts();
      if (s.f === before) break;
      q.list = null;
      const f = { name: [q.people[q.people.length - 1].name] };
      const people = q.people.slice().reverse(); // (the newcomer first)
      for (const p of people) {
        const sp = tp.spotOf(p);
        if (!sp) continue;
        const was = first.get(p.story + '|' + p.spotKey); // (one who went ahead to where you meet them next has a new place: at2)
        if (!was) first.set(p.story + '|' + p.spotKey, sp);
        else if (Math.hypot(was[0] - sp[0], was[1] - sp[1]) > 0.01) bad.push(`${p.name} moved from (${was.map(Math.round)}) to (${sp.map(Math.round)}) when ${f.name[0]} came`);
      }
    }
    const all = q.people.map((p) => [p, q.where(p.i).in ? null : tp.spotOf(p)]).filter(([, sp]) => sp);
    for (let a = 0; a < all.length; a++) {
      for (let b = a + 1; b < all.length; b++) {
        const d = Math.hypot(all[a][1][0] - all[b][1][0], all[a][1][1] - all[b][1][1]);
        if (d < 3.5) bad.push(`${all[a][0].name} and ${all[b][0].name}: ${d.toFixed(1)} m apart`);
      }
    }
    return bad;
  });
  if (bad.length) console.log('FAIL:\n' + [...new Set(bad)].slice(0, 30).join('\n'));
  else { console.log(`story-people-apart: ${(await page.evaluate(() => window.__mk.people().quest.people.length))} people, none moved, none on another's spot`); ok = true; }
  if (errors.length) { console.log('page errors:', errors.slice(0, 5)); ok = false; }
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
