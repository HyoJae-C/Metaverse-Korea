// A bot plays 「서울 나들이」 (core/first-steps.js) from the first person to
// the last, the way a player does: it walks up to each person where they
// stand, talks through the 💬 button (the nearest person must be them: two
// on one spot or one out of reach shows here), does each favour, comes
// back, and must be paid and see the next person come. Favours that name a
// place are done by being there (at night, in rain or on foot when they say
// so); the rest by the game event the favour counts (missionEvent), with
// what the game would send. Done together with them ('with': the salon,
// a meal, a walk...) is marked done as the game does when it ends.
// (Yozi 2026-12-19: "다른 오류가 발생할 거 예측해서 막을 수 있는 법": four
// different ways to be stuck reached players in two days.)
//   npx vite preview --port 4173 &   (after npm run build)
//   node tests/e2e/story-playthrough.mjs http://localhost:4173/ [first-id [last-id]]
//   (from one person to another only: the line starts there)
import { chromium } from 'playwright';
import { FOREST_ID } from '../../src/core/seoul-forest-lid.js';
import { ITEMS } from '../../src/core/seoul-forest-places.js';

const url = process.argv[2] || 'http://localhost:4173/';
const [fromId, toId] = process.argv.slice(3);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
if (process.env.SLOW) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW }); } // (a machine as slow as CI's, to find what only fails there)
const t0 = Date.now();
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Story');
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__mk.people?.(), null, { timeout: 60000 });
  // The clock: shifted into the game's night or the middle of the day as a favour needs.
  if (fromId) await page.evaluate(async (id) => { window.__from = Math.max(0, window.__mk.people().quest.firstIds().indexOf(id)); }, fromId);
  await page.evaluate(() => {
    const real = Date.now.bind(Date);
    window.__shift = 0;
    Date.now = () => real() + window.__shift;
    window.__real = real;
    window.__frames = 0; // (frames drawn: talkTo waits on these)
    (function count() { window.__frames++; requestAnimationFrame(count); })();
    const q = window.__mk.people().quest;
    q.level = () => null; // (nobody held back by level)
    q.s.open = []; q.s.f = window.__from || 0; q.s.paid = { day: q.s.day, n: 0 }; q.list = null;
    q.tick(); // (the first two come in)
  });
  const sleep = (ms) => page.waitForTimeout(ms);
  // Set the clock: night (true) or day (false).
  const clock = (night) => page.evaluate(async (night) => {
    const NIGHT_FROM = (22.5 + 155 + 22.5) * 60e3, CYCLE = 240 * 60e3, FROM = 400 * 60e3; // (core/show-clock.js)
    const into = (((window.__real() - FROM) % CYCLE) + CYCLE) % CYCLE;
    const want = night ? NIGHT_FROM + 20 * 60e3 : 90 * 60e3;
    // Always on the Korean day the run began: a jump past midnight is a new
    // day, when everyone stands somewhere new, and the bot was left waiting
    // beside the old spot (탁만수, 2026-12-26 21:30 KST).
    const day = (ms) => Math.floor((ms + 9 * 3600e3) / 86400e3);
    window.__day ??= day(window.__real());
    let to = window.__real() + want - into;
    while (day(to) < window.__day) to += CYCLE;
    while (day(to) > window.__day) to -= CYCLE;
    window.__shift = to - window.__real();
  }, night);
  // Walk up to someone (by their shop's door, inside, for one who waits in
  // a shop) and press 💬: { ok, why }.
  async function talkTo(story) {
    const r = await page.evaluate((story) => {
      const tp = window.__mk.people(), q = tp.quest, p = q.people.find((x) => x.story === story);
      if (!p) return { why: 'not in the list' };
      const w = q.where(p.i);
      if (w.in) { window.__mk.enter(w.in); return { inside: w.in }; }
      if (window.__mk.room().mode !== 'street') window.__mk.leave();
      const sp = tp.spotOf(p);
      if (!sp) return { why: 'no spot' };
      window.__mk.goto(sp[0] + 0.9, sp[1] + 0.9);
      return { at: sp };
    }, story);
    if (r.why) return r;
    await sleep(r.inside ? 1500 : 250);
    // Someone may stand by a subway exit, and the jump beside them can land
    // on its stairs: the game then takes me down into the station
    // (도한별 at Seongsu, 변규현 at Seoul Station, 2026-12-24~25: me in the
    // station hall, mode "store"). Come back up and stand on another side.
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9]]) {
      if (r.inside || await page.evaluate(() => window.__mk.room().mode === 'street')) break;
      await page.evaluate(() => window.__mk.leave());
      await page.waitForFunction(() => window.__mk.room().mode === 'street', null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(([x, z]) => window.__mk.goto(x, z), [r.at[0] + dx, r.at[1] + dz]);
      await sleep(500);
    }
    // They are drawn by the game's own frames, so the wait is counted in
    // frames, not seconds: CI draws on the processor, and after a jump to
    // another part of the city it may draw nothing at all for longer than
    // the 5 s this used to wait (제갈태복 and 도상길 right after the Namsan
    // deck, 2026-12-21~23: the game had them, the picture just wasn't out
    // yet). Stuck only if they are still not there after 20 frames and 5 s;
    // no frame at all in 90 s is its own failure.
    const f0 = await page.evaluate(() => window.__frames), t1 = Date.now();
    let got, drew = 0;
    for (;;) {
      got = await look(story);
      if (got.ok || !/nobody/.test(got.why)) return got;
      drew = (await page.evaluate(() => window.__frames)) - f0;
      const waited = Date.now() - t1;
      if ((drew >= 20 && waited >= 5000) || waited >= 90000) break;
      await sleep(250);
    }
    got.why += ` (${drew} frames drawn in ${Math.round((Date.now() - t1) / 1000)} s)`;
    return got;
  }
  function look(story) {
    return page.evaluate((story) => {
      const tp = window.__mk.people(), q = tp.quest, p = q.people.find((x) => x.story === story), me = window.__mk.me();
      const n = tp.nearest(me[0], me[1]);
      if (!n?.person) {
        if (q.where(p.i).in) { tp.talk(p); tp.close(); return { ok: true }; } // (inside: drawn by the room; talked to there)
        // (what the game says about it: CI alone has failed here now and then, for 제갈태복, 2026-12-22)
        const sp = tp.spotOf(p), seen = { spot: sp, me, mode: window.__mk.room?.()?.mode, room: window.__mk.room?.()?.id, npc: tp.debug?.(p.i), where: q.where(p.i), state: q.state(p.i), lawn: tp.inPark?.(sp[0], sp[1], 3.1) };
        return { why: 'nobody to talk to beside their spot ' + JSON.stringify(seen) };
      }
      if (n.person.story !== story) return { why: `the 💬 goes to ${n.person.name} (standing on their spot)` };
      tp.talk(n.person);
      tp.close();
      return { ok: true };
    }, story);
  }
  // Do the favour asked now: { ok, why }.
  async function doFavour(story) {
    const plan = await page.evaluate((story) => {
      const tp = window.__mk.people(), q = tp.quest, p = q.people.find((x) => x.story === story), task = q.task(p.i);
      return { task, i: p.i, place: tp.placeFor(task), trip: task.t === 'subway' ? tp.trip(p.i)?.to?.id || null : null };
    }, story);
    const task = plan.task;
    if (!task) return { why: 'no favour asked' };
    await clock(!!task.if?.night || task.s === 'myeongdong-night-carts');
    await page.evaluate((wet) => window.__mk.weatherSet(wet ? { fixed: 'rain' } : {}), !!task.if?.wet);
    const need = task.n || 1;
    const inForest = task.e === 'at' && ITEMS.find((l) => (l.mark || l.type) === task.to?.mark);
    if (inForest) { // in Seoul Forest: in by its gate, then there (its gate alone doesn't count)
      await page.evaluate(([id, pl]) => { window.__mk.leave(); window.__mk.goto(pl.x + 1, pl.z + 1); window.__mk.enter(id); }, [FOREST_ID, plan.place]);
      await page.waitForFunction((id) => window.__mk.room().id === id, FOREST_ID, { timeout: 60000 });
      await page.evaluate(([x, z]) => window.__mk.goto(x, z), [inForest.x + 1, inForest.z + 1]);
      await sleep(1100);
    } else if (task.t === 'did' && task.e === 'at') {
      await page.evaluate((pl) => { window.__mk.leave(); window.__mk.goto(pl.x + 1, pl.z + 1); }, plan.place);
      await sleep(1100);
    } else if (task.t === 'visit' && task.s) {
      await page.evaluate(([sid, pl]) => {
        window.__mk.leave();
        if (sid === 'myeongdong-night-carts') { const s = window.__mk.nightCarts()[0]; window.__mk.goto(s.spots[0][0] + 1, s.spots[0][1] + 1); return; }
        if (pl) window.__mk.goto(pl.x + 1, pl.z + 1);
        try { window.__mk.enter(sid); } catch { /* not a room */ }
      }, [task.s, plan.place]);
      await sleep(1500);
      await page.evaluate(() => window.__mk.leave());
    } else if (task.t === 'with' && !['fish', 'emote'].includes(task.w)) {
      await page.evaluate((i) => window.__mk.people().quest.went(i), plan.i);
    } else if (task.t === 'bring') {
      await page.evaluate((k) => window.__mk.hold(k), task.k);
    } else if (task.t === 'give') {
      // An errand: into the stall, buy them one by one as its buy button does (into the bag), and out.
      await page.evaluate(([sid, pl]) => { window.__mk.leave(); if (pl) window.__mk.goto(pl.x + 1, pl.z + 1); window.__mk.enter(sid); }, [task.s, plan.place]);
      await sleep(1500);
      const got = await page.evaluate(([g, n]) => {
        const st = window.__mk.storeProducts?.() || [], p = st.find((x) => x.ingredient === g);
        if (!p) return 'not sold here';
        for (let k = 0; k < n; k++) if (!window.__mk.buy(p.id)) return 'could not buy ' + p.id;
        return '';
      }, [task.g, need]);
      await page.evaluate(() => window.__mk.leave());
      if (got) return { why: `${got}: ${JSON.stringify(task)}` };
    } else {
      // The event the favour counts, as the game sends it.
      const ev = task.t === 'did' ? task.e : task.t === 'with' ? task.w : task.t === 'visit' ? 'visit' : task.t;
      await page.evaluate(([ev, task, need, trip]) => {
        const tp = window.__mk.people(), me = window.__mk.me();
        const target = task.t === 'visit' ? tp.nearestKind(task.c, me[0], me[1])?.store : task.id || trip || null;
        const info = ev === 'catch' ? { park: task.if?.park || null, star: task.if?.star || 1, night: !!task.if?.night, wet: !!task.if?.wet } : ev === 'food' ? { fresh: true } : task.if ? { ...task.if } : null; // (a score favour: the score asked for)
        for (let k = 0; k < need; k++) window.__mk.mission(ev, target, info);
      }, [ev, task, need, plan.trip]);
    }
    // (arrivals count on the game's own frames, and a slow machine may draw
    // hardly any in 5 s: not counted only after 20 frames and 5 s, or 90 s)
    const f0 = await page.evaluate(() => window.__frames), t1 = Date.now();
    let n = false;
    for (let drew = 0, waited = 0; !n && !(drew >= 20 && waited >= 5000) && waited < 90000;) {
      if (waited) await sleep(250);
      waited = Date.now() - t1 + 1;
      drew = (await page.evaluate(() => window.__frames)) - f0;
      n = await page.evaluate((story) => { const q = window.__mk.people().quest, p = q.people.find((x) => x.story === story); return q.ready(p.i, window.__mk.held()?.kind || null); }, story);
    }
    if (inForest) await page.evaluate(() => window.__mk.leave());
    await clock(false);
    await page.evaluate(() => window.__mk.weatherSet({}));
    return n ? { ok: true } : { why: `favour not counted: ${JSON.stringify(task)}` };
  }
  const bad = [];
  let met = 0, favours = 0;
  const done = new Set();
  for (let guard = 0; guard < 400; guard++) {
    const next = await page.evaluate(() => {
      const q = window.__mk.people().quest;
      const p = q.people.find((x) => x.first && q.state(x.i).st !== 2 && q.state(x.i).st !== 3);
      return p ? { story: p.story, name: p.name, f: q.s.f } : null;
    });
    if (!next) break;
    if (toId && done.has(toId)) break;
    done.add(next.story);
    met++;
    const who = `${next.name} (${next.story})`;
    let r = await talkTo(next.story);
    if (!r.ok) { bad.push(`${who}: ${r.why}`); await page.evaluate((s) => { const q = window.__mk.people().quest; q.giveUp(q.people.find((x) => x.story === s).i); q.s.open.find((e) => e.id === s).st = 2; q._firsts(); q.list = null; }, next.story); continue; }
    for (let step = 0; step < 6; step++) {
      const st = await page.evaluate((s) => { const q = window.__mk.people().quest, p = q.people.find((x) => x.story === s); return p ? q.state(p.i).st : 2; }, next.story);
      if (st === 2) break;
      if (st !== 1) { bad.push(`${who}: did not ask anything (state ${st})`); break; }
      r = await doFavour(next.story);
      favours++;
      if (!r.ok) { bad.push(`${who}: ${r.why}`); break; }
      r = await talkTo(next.story);
      if (!r.ok) { bad.push(`${who} (coming back): ${r.why}`); break; }
      await page.evaluate(() => window.__mk.hold(null));
    }
    const end = await page.evaluate((s) => { const q = window.__mk.people().quest, e = q.s.open.find((x) => x.id === s); return e?.st; }, next.story);
    if (end !== 2) {
      if (!bad.some((b) => b.startsWith(who))) bad.push(`${who}: not finished after every favour`);
      await page.evaluate((s) => { const q = window.__mk.people().quest; q.s.open.find((e) => e.id === s).st = 2; q._firsts(); q.list = null; }, next.story); // (on to the next)
    }
  }
  const total = await page.evaluate(() => window.__mk.people().quest.firstCount()[1]);
  console.log(`story-playthrough: ${met} of ${total} people met, ${favours} favours, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!fromId && met < total) bad.push(`only ${met} of ${total} people came`);
  // The game's own watch (game/today-people.js report) must have seen nothing wrong either.
  for (const m of await page.evaluate(() => window.__mk.people().problems.slice())) bad.push(`the game reported: ${m}`);
  if (bad.length) console.log('STUCK:\n' + bad.join('\n'));
  else ok = true;
  if (errors.length) { console.log('page errors:', errors.slice(0, 5)); ok = false; }
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
