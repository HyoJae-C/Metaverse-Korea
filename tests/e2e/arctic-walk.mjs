// Rovaniemi on foot: from the airport to the husky start and to the sauna and
// its ice hole, by the keys alone, and the buttons there pressed. (The husky
// start could not be walked to: the room's edge stopped you 8 m short, and the
// race's own test put the player there. Yozi 12-24: "못가는거같은데".)
// Every other place's door is looked for on the same map of free floor.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-walk.mjs [http://localhost:4173/]
import { chromium } from 'playwright';
const url = (process.argv[2] || 'http://localhost:4173/') + '?debug&weather=clear', errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function village() {
  const page = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('mk.arcticcircle', String(Date.now())));
  await page.goto(url);
  await page.click('#next-btn'); await page.fill('#nickname', 'Mina');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.enter('modu-air-north'));
  await page.waitForFunction(() => __mk.room()?.id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
  await page.evaluate(() => { __mk.arctic._test.elk.now = () => 0; __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE); });
  await page.waitForFunction(() => __mk.room()?.id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 });
  await page.waitForTimeout(500);
  await flood(page);
  return page;
}
// The free floor from where you stand, half a metre a step, by the game's own walls and room edge.
async function flood(page) {
  await page.evaluate(() => {
    const game = __mk.arctic._test.game, C = game.interior.collision, R = game.interior.room, E = game.interior.exit, x1 = R.x1 ?? R.w / 2, G = 0.5;
    const from = game.me.root.position, seen = new Map(), key = (i, j) => i + ',' + j, q = [[Math.round(from.x / G), Math.round(from.z / G)]];
    seen.set(key(...q[0]), null);
    for (let k = 0; k < q.length; k++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [i, j] = q[k], n = [i + a, j + b], x = n[0] * G, z = n[1] * G;
      if (seen.has(key(...n)) || x < -R.w / 2 + 0.5 || x > x1 - 0.5 || Math.abs(z) > R.d / 2 - 0.5) continue;
      if (E && Math.hypot(x - E.x, z - E.z) < 5) continue; // (by the plane's stairs you walk aboard)
      const [nx, nz] = C.move(i * G, j * G, a * G, b * G, 0.6); // (a little wider than a player, so the way keeps off the corners)
      if (Math.hypot(nx - x, nz - z) > 0.05) continue;
      seen.set(key(...n), q[k]); q.push(n);
    }
    window.__way = (x, z, r) => { // the way to the nearest free spot within r, or null
      let best = null, d0 = r;
      for (const k of seen.keys()) { const [i, j] = k.split(',').map(Number), d = Math.hypot(i * G - x, j * G - z); if (d < d0) { d0 = d; best = [i, j]; } }
      const out = []; for (let p = best; p; p = seen.get(key(...p))) out.unshift([p[0] * G, p[1] * G]);
      return best && out;
    };
  });
}
const labels = (page) => page.evaluate(() => { const p = __mk.arctic._test.game.me.root.position; return [...__mk.arctic.acts(p), __mk.arctic.action(p)].flat().filter(Boolean).map((a) => a.key); });
// Looks north and holds W, A, S and D along the way.
async function walk(page, x, z, r) {
  await flood(page);
  if (!await page.evaluate(([x, z, r]) => { window.__path = window.__way(x, z, r); return window.__path?.length; }, [x, z, r])) return 'no way there';
  await page.evaluate(() => {
    const down = new Set();
    const hold = (code, on) => { if (on === down.has(code)) return; if (on) down.add(code); else down.delete(code); document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code[3].toLowerCase(), bubbles: true })); };
    let i = 0, last = null, near = 0.4;
    window.__there = false; __mk.cam({ yaw: 0 });
    const step = () => {
      const p = __mk.arctic._test.game.me.root.position, P = window.__path;
      while (i < P.length - 1 && Math.hypot(P[i][0] - p.x, P[i][1] - p.z) < near) i++;
      if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.3) last = { x: p.x, z: p.z, t: performance.now() };
      else if (performance.now() - last.t > 1200) { last = null; near = 0.22; i = P.reduce((b, q, k) => (Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(P[b][0] - p.x, P[b][1] - p.z) ? k : b), 0); } // (past a point on a slow machine and up against a tree: back to the way)
      const dx = P[i][0] - p.x, dz = P[i][1] - p.z, end = i === P.length - 1 && Math.hypot(dx, dz) < 0.6;
      hold('KeyD', !end && dx > 0.12); hold('KeyA', !end && dx < -0.12); hold('KeyS', !end && dz > 0.12); hold('KeyW', !end && dz < -0.12);
      if (end) window.__there = true; else requestAnimationFrame(step);
    };
    step();
  });
  const ok = await page.waitForFunction(() => window.__there, null, { timeout: 75000 }).then(() => true, () => false);
  await page.waitForTimeout(300);
  return ok || 'stopped at ' + await page.evaluate(() => { const p = __mk.arctic._test.game.me.root.position; return `${p.x.toFixed(1)}, ${p.z.toFixed(1)} in ${__mk.room()?.id}`; });
}
// Presses the action button; where several things are near, the one named in the menu.
async function press(page, words) {
  if (!await page.waitForSelector('#action-btn:visible', { timeout: 8000 }).catch(() => null)) return;
  await page.click('#action-btn');
  const item = page.locator('#action-menu button:visible', { hasText: words });
  if (await item.count()) await item.first().click();
}

await Promise.all([
  (async () => {
    const page = await village(), L = await page.evaluate(() => __mk.arctic._test.layout());
    const spots = await page.evaluate(() => { const A = __mk.arctic._test.game.interior.arctic || {}, d = (o) => o && [o.x, o.z]; return { office: d(A.officeDoor), souvenirs: d(A.giftDoor), post: d(A.postDoor), clinic: d(A.clinicDoor), sauna: d(A.saunaDoor), cafe: d(A.iglooDoor), stall: d(A.stallSpot), wrapping: d(A.wrapSpot), 'husky start': d(A.husky?.startSpot), 'kennel yard': d(A.husky?.yardDoor), 'race board': d(A.husky?.board) }; });
    for (const [name, at] of Object.entries(spots)) assert(at && await page.evaluate(([x, z]) => !!window.__way(x, z, 1.6), at), `free floor from the airport to: ${name}`);
    // The sleigh is boarded anywhere round its track; the plane's side of the fence only through the airport.
    const rides = await page.evaluate(() => { const T = __mk.arctic._test.game.interior.arctic.track; return [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => { const a = i * Math.PI / 4; const p = { x: T.x + Math.cos(a) * (T.rx + 3), z: T.z + Math.sin(a) * (T.rz + 3) }; return [...__mk.arctic.acts(p), __mk.arctic.action(p)].some((q) => q?.key === 'arctic-sleigh'); }).length; });
    assert(rides === 8, `the sleigh can be boarded all round its track (${rides} of 8)`);
    const apron = await page.evaluate(() => { const A = __mk.arctic._test.game.interior.arctic.airport, P = window.__way(-20, 41, 1.5), lane = window.__way(-6, 37, 1.5); const E = __mk.arctic._test.game.interior.entry; return { by: P ? P.every(([x, z]) => z > 38.7 || x > -1.8) : null, lane: !!lane, a: !!A, e: !!E }; });
    assert(apron.lane && apron.by !== false, `the plane is fenced off from the village ${JSON.stringify(apron)}`);
    const got = await walk(page, 70, 4, 1.5);
    assert(got === true, `walked from the airport to the husky start (${got}; layout ${!!L})`);
    assert((await labels(page)).some((k) => k.startsWith('arctic-husky:')), 'the race is offered there');
    await press(page, /Husky sled race/);
    assert(await page.waitForFunction(() => __mk.arctic._test.husky._R, null, { timeout: 8000 }).then(() => true, () => false), 'the button puts you on the sled');
  })(),
  (async () => {
    const page = await village(), door = await page.evaluate(() => { const o = __mk.arctic._test.game.interior.arctic.saunaDoor; return [o.x, o.z - 0.4]; });
    const got = await walk(page, ...door, 0.9);
    assert(got === true, `walked from the airport to the sauna (${got})`);
    assert((await labels(page)).includes('arctic-in-sauna'), 'its door is offered');
    const deck = await page.evaluate(() => { const D = __mk.arctic._test.game.interior.arctic.avanto.deck; return [D.x, (D.z0 + D.z1) / 2]; });
    const wet = await walk(page, ...deck, 1);
    assert(wet === true && (await labels(page)).includes('arctic-avanto'), `walked on to the ice hole's deck (${wet})`);
    const back = await walk(page, ...door, 0.9);
    assert(back === true, `and back (${back})`);
    await press(page, /Sauna/);
    assert(await page.waitForFunction(() => /sauna/.test(__mk.room()?.id || ''), null, { timeout: 15000 }).then(() => true, () => false), 'the button takes you into the sauna');
  })(),
]);
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await browser.close();
