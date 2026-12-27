// The places' own people (core/first-steps.js PLACES) played through at
// Lv 30: each is walked up to and talked to with the action button, their
// favour done where they ask (the emotes with the emote buttons, the lap step
// by step round the track, the night view at the game's night), then they pay.
//   npx vite preview --port 4173 &   (after npm run build)
//   node tests/e2e/place-people.mjs http://localhost:4173/ [folder for screenshots]
import { chromium } from 'playwright';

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
    const CYCLE = 240 * 60e3, into = (((window.__real() - 7 * 3600e3) % CYCLE) + CYCLE) % CYCLE, day = (ms) => Math.floor((ms + 9 * 3600e3) / 86400e3);
    let to = window.__real() + (night ? 210 : 90) * 60e3 - into;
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
  const talk = async (id, name) => {
    const p = await at(id);
    must(p, id + ': not on the list');
    await go(p.spot[0] + 0.7, p.spot[1] + 0.5);
    await page.waitForFunction((name) => { const b = document.getElementById('action-btn'); return !b.hidden && b.textContent.includes(name); }, name, { timeout: 60000 }).catch(async () => { throw new Error(`${id}: no 💬 button (${await page.textContent('#action-btn')}) ${JSON.stringify(await page.evaluate((i) => window.__mk.people().debug(i), p.i))}`); });
    if (shots) await page.screenshot({ path: `${shots}/${id}-${p.st}${p.ready ? 'r' : ''}.png` });
    await page.evaluate(() => document.getElementById('action-btn').click());
    must(await page.evaluate(() => window.__mk.people().open), id + ': the talk did not open');
    if (shots) await page.screenshot({ path: `${shots}/${id}-${p.st}${p.ready ? 'r' : ''}-talk.png` });
    await page.evaluate(() => window.__mk.people().close());
  };
  const wait = (id, what) => page.waitForFunction((id) => { const q = window.__mk.people().quest, p = q.people.find((x) => x.story === id); return q.ready(p.i); }, id, { timeout: 20000 }).catch(() => { throw new Error(`${id}: ${what} did not count`); });
  const emote = async () => { await page.evaluate(() => { const w = document.getElementById('emotes'); if (w.hidden) document.getElementById('emote-main').click(); }); await sleep(200); await page.evaluate(() => document.querySelector('#emotes button').click()); await sleep(900); };
  const track = await page.evaluate(async () => (await (await fetch('regions/another-seoul/quarter/places/jamsil.json')).json()).stadium_);
  const WHO = [['p-pond', '지우담'], ['p-roses', '장미라'], ['p-climb', '마루한'], ['p-view', '반달희'], ['p-pitch', '구장현'], ['p-goal', '한세리'], ['p-lap', '주한빛']];
  for (const [id, name] of WHO) {
    await talk(id, name);
    const { task } = await at(id);
    must(task, id + ': nothing asked');
    if (task.e === 'at') {
      if (task.if?.night) {
        await go(...task.to.pt); await sleep(1500);
        must(!(await at(id)).ready, id + ': counted by day');
        await clock(true);
      }
      await go(task.to.pt[0] + (id === 'p-pond' ? 11 : id === 'p-roses' ? 19 : 0), task.to.pt[1]);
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
    await talk(id, name);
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
