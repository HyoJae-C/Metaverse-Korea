// The places' own people (core/first-steps.js PLACES) played through at
// Lv 30: each is walked up to and talked to with the action button, their
// favour done where they ask (the emotes with the emote buttons, the lap step
// by step round the track, the night view at the game's night), then they pay.
//   npx vite preview --port 4173 &   (after npm run build)
//   node tests/e2e/place-people.mjs http://localhost:4173/ [folder for screenshots]
//   (ONLY=p-pond,p-roses: only these; AGAIN=1: Seoul Forest's two, out and in again before they pay)
import { chromium } from 'playwright';
import { FOREST_ID, GATES } from '../../src/core/seoul-forest-lid.js';

const url = process.argv[2] || 'http://localhost:4173/', shots = process.argv[3];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 640, height: 480 }, locale: 'ko-KR' })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
const sleep = (ms) => page.waitForTimeout(ms);
const must = (v, m) => { if (!v) throw new Error(m); };
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Places');
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__mk.people?.(), null, { timeout: 60000 });
  await page.evaluate(() => {
    const real = Date.now.bind(Date);
    window.__shift = 0; window.__real = real; Date.now = () => real() + window.__shift;
    const q = window.__mk.people().quest;
    q.s.open = []; q.list = null; q.level = () => 30; q.sync();
  });
  // The game's night (true) or day, on the same Korean day (as story-playthrough.mjs).
  const clock = (night) => page.evaluate((night) => {
    const CYCLE = 240 * 60e3, into = (((window.__real() - 400 * 60e3) % CYCLE) + CYCLE) % CYCLE, day = (ms) => Math.floor((ms + 9 * 3600e3) / 86400e3);
    let to = window.__real() + (night ? 220 : 90) * 60e3 - into;
    while (day(to) < day(window.__real())) to += CYCLE;
    while (day(to) > day(window.__real())) to -= CYCLE;
    window.__shift = to - window.__real();
  }, night);
  await clock(false);
  const at = (id) => page.evaluate((id) => {
    const tp = window.__mk.people(), q = tp.quest, p = q.people.find((x) => x.story === id);
    return p && { i: p.i, st: q.state(p.i).st, n: q.state(p.i).n, spot: tp.spotOf(p), task: q.task(p.i), ready: q.ready(p.i) };
  }, id);
  const go = async (x, z) => { await page.evaluate(([x, z]) => window.__mk.goto(x, z), [x, z]); };
  const talk = async (id, name, spot) => { // (spot: where they stand inside a room)
    const p = await at(id);
    must(p, id + ': not on the list');
    { const [x, z] = spot || p.spot; await go(x + 0.7, z + 0.5); }
    await page.waitForFunction((name) => { const b = document.getElementById('action-btn'); return !b.hidden && (b.textContent.includes(name) || (window.__mk.choices() || []).some((l) => l.includes(name))); }, name, { timeout: 60000 }).catch(async () => { throw new Error(`${id}: no 💬 button (${await page.textContent('#action-btn')}) ${JSON.stringify(await page.evaluate((i) => window.__mk.people().debug(i), p.i))}`); });
    if (shots) await page.screenshot({ path: `${shots}/${id}-${p.st}${p.ready ? 'r' : ''}.png` });
    await page.evaluate((name) => { const i = (window.__mk.choices() || []).findIndex((l) => l.includes(name)); if (i >= 0) window.__mk.pick(i); else document.getElementById('action-btn').click(); }, name); // (by a gate the button is a list)
    must(await page.evaluate(() => window.__mk.people().open), id + ': the talk did not open');
    if (shots) await page.screenshot({ path: `${shots}/${id}-${p.st}${p.ready ? 'r' : ''}-talk.png` });
    await page.evaluate(() => window.__mk.people().close());
  };
  const wait = (id, what) => page.waitForFunction((id) => { const q = window.__mk.people().quest, p = q.people.find((x) => x.story === id); return q.ready(p.i); }, id, { timeout: 20000 }).catch(() => { throw new Error(`${id}: ${what} did not count`); });
  const emote = async () => { await page.evaluate(() => { const w = document.getElementById('emotes'); if (w.hidden) document.getElementById('emote-main').click(); }); await sleep(200); await page.evaluate(() => document.querySelector('#emotes button').click()); await sleep(900); };
  const track = await page.evaluate(async () => (await (await fetch('regions/another-seoul/quarter/places/jamsil.json')).json()).stadium_);
  const WHO = [['p-pond', '지우담'], ['p-roses', '장미라'], ['p-climb', '마루한'], ['p-view', '반달희'], ['p-pitch', '구장현'], ['p-goal', '한세리'], ['p-lap', '주한빛']].filter(([id]) => !process.env.ONLY || process.env.ONLY.split(',').includes(id));
  for (const [id, name] of WHO) {
    await talk(id, name);
    const { task } = await at(id);
    must(task, id + ': nothing asked');
    if (task.to?.mark) { // in Seoul Forest: its gate alone doesn't count, nor asking again there; inside, the guide's auto-walk leads to it
      await go(...GATES[0].ring); await sleep(1500);
      await talk(id, name);
      must(!(await at(id)).ready, id + ': counted outside the gate');
      await go(...GATES[0].ring);
      await page.evaluate((id) => window.__mk.enter(id), FOREST_ID);
      await page.waitForFunction((id) => window.__mk.room().id === id && !document.getElementById('guide').hidden, FOREST_ID, { timeout: 60000 }).catch(() => { throw new Error(id + ': no guide inside'); });
      must(!(await at(id)).ready, id + ': counted at the gate inside');
      await sleep(800);
      if (shots) await page.screenshot({ path: `${shots}/${id}-guide.png` });
      await page.setViewportSize({ width: 240, height: 180 }); // (a slow machine walks slowly: fewer pixels)
      await page.evaluate(() => document.getElementById('guide-auto').click());
      await page.waitForFunction((id) => { const q = window.__mk.people().quest, p = q.people.find((x) => x.story === id); return q.ready(p.i); }, id, { timeout: 150000 }).catch(async () => { throw new Error(`${id}: auto-walk did not get there (${JSON.stringify(await page.evaluate(() => window.__mk.outside()))} ${await page.textContent('#guide-text')})`); });
      await page.setViewportSize({ width: 640, height: 480 });
      if (process.env.AGAIN) { // out and in again: still waiting inside, and the guide leads to them
        await page.evaluate(() => window.__mk.leave()); await sleep(1500);
        must(await page.evaluate((name) => ![...document.querySelectorAll('.name-tag, .nametag, .label')].some((e) => e.offsetParent && e.textContent.includes(name)), name), id + ': also on the street');
        await page.evaluate((id) => window.__mk.enter(id), FOREST_ID);
        await page.waitForFunction((name) => !document.getElementById('guide').hidden && document.getElementById('guide-text').textContent.includes(name), name, { timeout: 60000 }).catch(() => { throw new Error(id + ': no guide back to them'); });
      }
      const [x, z] = await page.evaluate(([id, room]) => { const q = window.__mk.people().quest; return q.spotIn(q.people.find((x) => x.story === id).i, room); }, [id, FOREST_ID]);
      await talk(id, name, [x, z]);
      must((await at(id)).st === 2, id + ': not paid inside');
      await page.evaluate(() => window.__mk.leave());
      must(await page.evaluate(() => document.getElementById('guide').hidden), id + ': the guide stayed on the street');
    } else if (task.e === 'at') {
      if (task.if?.night) {
        await go(...task.to.pt); await sleep(1500);
        must(!(await at(id)).ready, id + ': counted by day');
        await clock(true);
      }
      await go(...task.to.pt);
      await wait(id, 'being there');
    } else if (task.t === 'emote') {
      await go(337, 806); await emote();
      must((await at(id)).n === 0, id + ': an emote outside the stadium counted');
      await go(...task.to.pt);
      for (let k = 0; k < 3; k++) await emote();
      await wait(id, 'three emotes on the grass');
    } else {
      const lane = track.track.map(([x, z]) => [track.x + (x - track.x) * 0.95, track.z + (z - track.z) * 0.95]);
      const pts = [...lane, lane[0], lane[1]];
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
        for (let k = 1; k <= n; k++) { await go(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); await sleep(560); }
      }
      await wait(id, 'the lap');
    }
    if (!task.to?.mark) await talk(id, name);
    must((await at(id)).st === 2, id + ': not paid');
    if (task.if?.night) await clock(false);
    console.log('  ✓', name);
  }
  must(!errors.length, errors.join('\n'));
  ok = true;
} catch (e) { console.error(e.message, errors.join('\n')); } finally {
  await browser.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
