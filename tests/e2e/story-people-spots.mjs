// Audit: every person of 「서울 나들이」 (core/first-steps.js) let in at once,
// as if all were waiting today. Each must stand on free street ground, off
// any open park's lawn, near where the list says they are, at least a few
// steps from everyone else (two on one spot: only the nearest could be
// talked to, 황보철 and 피영숙 2026-12-18), on ground you can walk to from a
// street (not behind a fence, 임옥순 2026-12-18), and every place their
// favours name must exist on the map. Today's people's spots round every
// zone are checked the same way.
//   npx vite --port 5173 &
//   node tests/e2e/story-people-spots.mjs http://localhost:5173/
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Spots');
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__mk.people?.(), null, { timeout: 60000 });
  const out = await page.evaluate(async () => {
    const { FIRST } = await import('/src/core/first-steps.js');
    const tp = window.__mk.people(), q = tp.quest, s = q.s;
    s.open = []; s.f = FIRST.length;
    for (const f of FIRST) q._letIn(f);
    q.list = null;
    const people = q.people, bad = [], spots = [];
    for (const p of people) {
      const f = FIRST.find((x) => x.id === p.story), w = q.where(p.i);
      if (w.zone !== f.at) bad.push(`${p.name}: stands in ${w.zone}, the story says ${f.at}`);
      const sp = tp.spotOf(p);
      if (!sp) { bad.push(`${p.name}: no spot`); continue; }
      if (!w.in) {
        if (window.__mk.blocked(sp[0], sp[1])) bad.push(`${p.name}: spot inside something (${sp.map(Math.round)})`);
        if (tp.inPark(sp[0], sp[1])) bad.push(`${p.name}: spot on a park lawn`);
        if (!tp.walkable(sp[0], sp[1])) bad.push(`${p.name}: no way to walk there from a street (${sp.map(Math.round)})`);
        spots.push([p, sp]);
      }
      const [zx, zz] = tp.zoneXZ(w.zone), dz = Math.hypot(sp[0] - zx, sp[1] - zz);
      if (!w.by && !w.in && !w.near && dz > 60) bad.push(`${p.name}: ${Math.round(dz)} m from ${w.zone}'s middle`);
      // every favour (and the second, third...) names a real place
      const tasks = [f.tasks[0], ...(f.tasks2 ? [f.tasks2[0][0]] : []), ...(f.more || [])];
      for (const t of tasks) {
        const named = t.s || t.if?.park || t.to?.store || t.to?.zone || t.to?.mark;
        if (named && !tp.placeFor(t)) bad.push(`${p.name}: favour place ${named} not on the map`);
      }
    }
    for (let a = 0; a < spots.length; a++) {
      for (let b = a + 1; b < spots.length; b++) {
        const d = Math.hypot(spots[a][1][0] - spots[b][1][0], spots[a][1][1] - spots[b][1][1]);
        if (d < 3.5) bad.push(`${spots[a][0].name} and ${spots[b][0].name}: ${d.toFixed(1)} m apart`);
      }
    }
    // Today's people stand a few steps off a zone's middle (12 to 28 m, any
    // way): from every zone, every such spot must be ground you can walk to
    // (임옥순 inside the zoo's fence by Grand Park's gate, 2026-12-18).
    for (const id of q.zones) {
      const [zx, zz] = tp.zoneXZ(id);
      for (let a = 0; a < 8; a++) {
        for (const d of [14, 26]) {
          const g = (a / 8) * Math.PI * 2, sp = tp.standSpot(zx + Math.cos(g) * d, zz + Math.sin(g) * d);
          if (!tp.walkable(sp[0], sp[1])) bad.push(`zone ${id}: a spot nobody can walk to (${sp.map(Math.round)})`);
        }
      }
    }
    return { n: people.length, bad };
  });
  console.log(`${out.n} people`);
  for (const b of out.bad) console.log('  ✗ ' + b);
  if (errors.length) throw new Error(errors.join('\n'));
  ok = out.bad.length === 0;
} catch (e) {
  console.error(e.message);
} finally {
  await browser.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
