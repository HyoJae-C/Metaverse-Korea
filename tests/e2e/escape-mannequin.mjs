// End-to-end check: 「눈 떼지 마」 Don't Look Away (Dongdaemun), alone and with no
// server (the game's own keeper). In at the shop's desk, pay, through the
// door, and the twelve steps in the mall's own picture as a player does them:
// walked by keys, looked at and looked away from, touched by the action button.
// Its clock is wound by hand (one tick = 1/30 s), so it takes a minute or two.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-mannequin.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 }, locale: process.env.LOCALE || 'en-US' });
await noServer(page);
const errors = [], draws = {};
page.on('pageerror', (e) => errors.push(e.message));
const stage = '__mk.escape.ui.stage';
let ok = false, step = 'start';
const need = (r, name = step) => { if (process.env.LOUD) console.log(name, JSON.stringify(r)); if (r?.fail) throw new Error(r.fail); return r; };
const run = async (name, f) => { step = name; return need(await page.evaluate(f), name); };
const shot = async (name) => { // (a picture of the mall as it stands now, and what it cost to draw)
  draws[name] = await page.evaluate(() => { const T = globalThis.T; T.renderer.shadowMap.needsUpdate = true; T.render(); return T.renderer.info.render.calls; });
  if (shotDir) await page.screenshot({ path: `${shotDir}/mannequin-${name}.png` });
};
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=mannequin' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Guest');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  step = 'lobby';
  await page.evaluate(() => __mk.enter('dongdaemun-mannequin-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'mannequin' && !!__mk.escape.layout, null, { timeout: 30000 });
  if (shotDir) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shotDir}/mannequin-lobby.png` }); }
  const L = await page.evaluate(() => __mk.escape.layout);
  const actAt = async (x, z, emoji) => {
    await page.evaluate(() => __mk.escape.close());
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
    await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
    await page.evaluate(() => __mk.act());
  };
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️').catch(() => actAt(L.desk.x, L.desk.z + 1.4, '🗝️'));
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 8000) throw new Error('the game cost ' + paid);
  if (await page.locator('.esc-hud .dots i').count() !== 12) throw new Error('the hud does not show twelve steps');
  step = 'the mall opens';
  await page.waitForFunction((s) => !!(0, eval)(s.replace(/\.ui\./, '.ui?.')), stage, { timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 15000 });
  await page.evaluate(() => __mk.escape.close());
  // ---- what a player's hands and eyes do, on the mall's own clock
  await page.evaluate(() => {
    const T = globalThis.T = __mk.escape.ui.stage.test, { S, p, rules, keys } = T, R = Math.round, q$ = (s) => document.querySelector('.mq ' + s);
    T.hold(true);
    const G = globalThis;
    G.sayNow = () => q$('.mq-say').textContent;
    G.wait = (s) => { for (let i = 0; i < s * 30; i++) T.tick(1 / 30); return T.mode; };
    G.act = (want) => { T.tick(1 / 30); const a = T.act; if (!a || (want && a[0] !== want)) throw new Error(`act: got ${a?.[0]}, want ${want} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); a[1](); return a[0]; };
    G.face = (x, z) => { p.yaw = Math.atan2(x - p.x, z - p.z); T.tick(1 / 30); };
    G.at = (x, z) => { p.x = x; p.z = z; };
    G.go = (tx, tz, eyes, max = 1500) => { // along the cells, by keys, the eyes on something if given
      const from = [R(p.x), R(p.z)], prev = new Map([[from + '', null]]), q = [from], bl = (x, z) => rules.wall(x, z) || rules.taken(x, z, null);
      while (q.length) { const c = q.shift(); if (c[0] === tx && c[1] === tz) break; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = [c[0] + a, c[1] + d]; if (!prev.has(m + '') && !bl(...m)) { prev.set(m + '', c); q.push(m); } } }
      if (!prev.has([tx, tz] + '')) return 'no way to ' + tx + ',' + tz;
      const path = []; for (let c = [tx, tz]; c; c = prev.get(c + '')) path.unshift(c); let k = 0;
      for (const c of path) while (Math.hypot(c[0] - p.x, c[1] - p.z) > 0.12 && k++ < max) { const w = Math.atan2(c[0] - p.x, c[1] - p.z), e = eyes?.(); p.yaw = e ? Math.atan2(e.x - p.x, e.z - p.z) : w; const r = p.yaw - w; keys.clear(); if (Math.cos(r) > 0.38) keys.add('KeyW'); if (Math.cos(r) < -0.38) keys.add('KeyS'); if (Math.sin(r) > 0.38) keys.add('KeyD'); if (Math.sin(r) < -0.38) keys.add('KeyA'); T.tick(1 / 30); }
      keys.clear(); return k >= max ? 'stuck' : 'ok';
    };
    G.sure = (tx, tz, eyes) => { const r = []; for (let i = 0; i < 5; i++) { r.push(go(tx, tz, eyes)); if (r.at(-1) === 'ok') return r; } throw new Error('walk to ' + tx + ',' + tz + ': ' + r); };
    G.told = (bit) => (__mk.escape.state.run.done >> bit) & 1;
  });
  const told = (bit) => page.waitForFunction((b) => ((__mk.escape.state.run?.done ?? 0) >> b) & 1, bit, { timeout: 10000 });

  await run('0 the colours', () => { sure(13, 19); face(...[14, 19]); T.tick(1 / 30); const r = []; if (T.act?.[0] !== 'torch') face(12, 20); r.push(act('torch')); sure(11, 19); T.p.yaw = Math.PI; wait(0.2); const b = document.querySelectorAll('.mq-colours button'); for (const i of [0, 1, 2, 3].sort((a, c) => T.S.sizes[a] - T.S.sizes[c])) b[i].click(); r.push(T.S.open); return r; });
  await shot('gate'); await told(0);
  await run('nobody follows in the first room', () => { const at0 = () => T.S.men.map((m) => [m.x, m.z] + '').join(' '), was = at0(); T.p.yaw = 0; wait(25); return at0() === was ? was : { fail: 'one came: ' + was + ' / ' + at0() }; });
  await run('the one with its arm out comes after me through the gate', () => { sure(12, 14); T.p.yaw = Math.PI; let t = 0; while (T.S.men[0].z > 16 && t < 40) { T.tick(1 / 30); t += 1 / 30; } return T.S.men[0].z <= 16 ? t.toFixed(0) + ' s' : { fail: 'it stays in the first room' }; });
  await run('1 the hat box', () => { wait(4); const xs = [2, 4, 6, 8], zs = [9, 11, 13, 15], t = T.S.target, x = xs[t % 4], z = zs[Math.floor(t / 4)]; sure(x, z + 1); wait(1.5); T.p.yaw = Math.PI; return [act('box'), T.S.handle, T.S.men.map((m) => [m.x, m.z])]; });
  await shot('hats'); await told(1);
  await run('2 the shutter', () => {
    T.rules.reset(); wait(2.6); sure(6, 4); T.p.yaw = Math.PI; const r = [act('fit')];
    sure(4, 4); T.p.yaw = Math.PI; let t = 0; while (T.S.up < 0.6 && t < 120) { T.tick(1 / 30); t += 1 / 30; }
    T.p.yaw = 0; T.tick(1 / 30); while (T.mode === 'face') T.tick(1 / 30); r.push('lifted after ' + t.toFixed(0)); wait(1);
    T.keys.add('KeyS'); for (let i = 0; i < 200 && !T.S.through; i++) T.tick(1 / 30); T.keys.clear(); return [...r, T.S.through, T.p.z];
  });
  await shot('through'); await told(2);
  await run('3 the sewing machine', () => {
    wait(0.5); sure(3, -5); face(3.5, -7); const r = [act('sit')]; let t = 0; while (T.p.seat && t < 60) { T.tick(1 / 30); t += 1 / 30; } r.push('askew ' + t.toFixed(0), T.S.sewn || false);
    if (!T.S.sewn) { sure(5, -5); face(3.6, -6.3); for (let i = 0; i < 8 && !r.includes('sewn'); i++) { r.push(act('spin')); wait(1); at(3, -4.8); face(3.5, -7); act('sit'); let s = 0; while (T.p.seat && s < 60) { T.tick(1 / 30); s += 1 / 30; } if (T.S.sewn) r.push('sewn'); else { at(5, -5); face(3.6, -6.3); } } }
    return r;
  });
  await shot('sewn'); await told(3);
  await run('4 the store room', () => {
    sure(6, -6); face(6, -7); act('key'); wait(1.5); sure(6, -9); face(3, -11); wait(0.3); const r = [];
    for (let k = 0; k < 14 && !T.S.got; k++) { at(6, -8); T.p.yaw = 0; wait(1.6); const m = T.S.store[T.S.odd]; if (!m) { face(1, -11); wait(0.3); r.push('-'); continue; } r.push(go(m.x + 1, m.z, () => ({ x: m.x + 0.001, z: m.z }))); if (T.S.store[T.S.odd] !== m) { r.push('moved'); continue; } face(m.x, m.z); act('touch'); face(3, -11); wait(0.3); }
    return T.S.got ? r : { fail: 'no card: ' + r };
  });
  await shot('store'); await told(4);
  await run('5 the photo booth', () => { T.S.men.forEach((m, i) => { m.x = 1 + i; m.z = 2 - i; }); at(11, 1); sure(12, 1); face(12, -1); act('card'); wait(1.5); sure(12, -2); face(13, -2); act('lamp'); wait(1.6); at(13, -1); T.p.yaw = Math.PI; wait(0.2); return [T.S.who, sayNow()]; });
  await page.waitForFunction(() => T.S.deep, null, { timeout: 20000 });
  await shot('shadows');
  await run('5 dressed', () => {
    const { S } = T, put = (kinds) => kinds.forEach((k, i) => { const q = T.back.test.pegs.find((o) => o.kind === k); at(q.x + (q.x > 15.1 ? -0.7 : 0), q.x > 15.1 ? -3 : -2); face(q.x, q.z); act('take.' + k); const m = S.men[i]; at(m.x, m.z + 1); face(m.x, m.z); act('wear'); });
    put([S.who[1], S.who[0], S.who[2]]); wait(1.2); if (S.dressed) return { fail: 'wrong clothes were taken' }; wait(1); put(S.who); at(13, -1); T.p.yaw = Math.PI; wait(2); return S.dressed ? sayNow() : { fail: 'not dressed' };
  });
  await shot('dressed'); await told(5);
  await run('6 the narrow way', () => {
    const { S, p } = T, r = [], by = [0, 1, 2].sort((a, b) => S.depth.indexOf(S.who[b]) - S.depth.indexOf(S.who[a]));
    for (const i of by) { at(13, -1); const o = by.slice(by.indexOf(i) + 1), c = o.length === 2 ? (S.men[o[0]].x + S.men[o[1]].x) / 2 : o.length ? S.men[o[0]].x : 13; p.yaw = o.length ? Math.atan2(c - p.x + Math.sign(c - S.men[i].x) * (o.length === 2 ? (innerWidth > innerHeight ? 0.35 : 0.08) : 1.2), -4) : 0; let t = 0; while (t < 60 && !(S.men[i].x === S.post(i)[0] && S.men[i].z === S.post(i)[1])) { T.tick(1 / 30); t += 1 / 30; } r.push(t.toFixed(0)); }
    wait(1.4); return S.lights ? r : { fail: 'no light: ' + r };
  });
  await shot('posts'); await told(6);
  await run('7 the show window', () => {
    sure(12, -7); wait(2); T.p.yaw = Math.PI; at(12.4, -7.4); wait(0.2); const { S } = T, b = document.querySelectorAll('.mq-joints button');
    b[0].click(); face(12, 0); wait(2.4); if (S.shown) return { fail: 'a wrong pose was taken' }; face(12, -9);
    [0, 1, 2].forEach((j) => { for (let i = 0; i < 5 && S.joints[j] !== S.level(S.gap, j); i++) b[j].click(); }); face(12, 0); wait(2.6); T.p.yaw = Math.PI; wait(2); return S.shown ? sayNow() : { fail: 'not shown' };
  });
  await shot('window'); await told(7);
  await run('8 the staff room', () => { sure(15, -13); sure(15, -15); T.p.yaw = Math.PI + 0.5; wait(0.3); return sayNow(); });
  await shot('staff');
  await run('8 the locker', () => { const { S } = T, open = (i) => { sure(9 + i, -21); T.p.yaw = Math.PI; act('locker'); }; open((S.staff.box + 2) % 7); wait(1); open(S.staff.box); sure(9, -18); face(8, -18); act('key'); wait(1.5); return sayNow(); }).catch(async (e) => { throw new Error(e.message + ' / ' + await page.evaluate(() => T.act?.[0])); });
  await told(8);
  await run('9 the mirror', () => { sure(7, -18); T.p.yaw = -Math.PI / 2; wait(0.3); return T.S.ghostAt; });
  await shot('mirror');
  await run('9 a hand', () => { const { S } = T, [x, z] = S.ghostAt; act('reach'); const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => !T.rules.wall(x + a, z + b) && !T.rules.taken(x + a, z + b, null)); sure(x + side[0], z + side[1]); face(x, z); act('reach'); sure(3, -21); face(3, -22); act('key'); wait(1.5); return sayNow(); });
  await told(9);
  await run('10 the small one', () => { sure(3, -23); face(10, -27); wait(0.2); });
  await shot('child');
  await run('10 to its mother', () => {
    const { S } = T, been = {}, goal = [15, -29]; let t = 0, tries = 0;
    while (!S.kid && tries++ < 80) {
      const c = [S.child.x, S.child.z], best = [];
      for (let z = -29; z < -22; z++) for (let x = 1; x < 16; x++) { const d = Math.hypot(x - c[0], z - c[1]); if (T.rules.wall(x, z) || T.rules.taken(x, z, null) || d < 1.9 || d > 4) continue; [S.child.x, S.child.z] = c; if (S.shy(x, z)) best.push([Math.hypot(S.child.x - goal[0], S.child.z - goal[1]) + (been[[S.child.x, S.child.z]] || 0) * 2 + Math.random() * 0.1, x, z]); [S.child.x, S.child.z] = c; }
      best.sort((a, b) => a[0] - b[0]); let moved = false;
      for (const [, x, z] of best.slice(0, 6)) { at(x, z); face(...c); for (let i = 0; i < 40 && !moved && !S.kid; i++) { T.tick(1 / 30); t += 1 / 30; moved = S.child.x !== c[0] || S.child.z !== c[1]; } if (moved) break; }
      been[[S.child.x, S.child.z]] = (been[[S.child.x, S.child.z]] || 0) + 1;
    }
    at(12, -26); face(14.6, -29); wait(1.5); return S.kid ? [tries, t.toFixed(0)] : { fail: 'the child did not get there' };
  });
  await shot('mother'); await told(10);
  await run('11 the way out', () => { sure(12, -29); sure(12, -31); T.p.yaw = -Math.PI / 2; T.keys.add('KeyW'); wait(6); T.keys.clear(); T.p.yaw = Math.PI / 2; wait(0.2); });
  await shot('behind');
  await run('11 the glass door', () => { sure(1, -32); face(0, -32); act('out'); T.hold(false); });
  await page.waitForFunction(() => __mk.escape.state.run?.state === 'clear', null, { timeout: 15000 });
  if (shotDir) { await page.waitForTimeout(3000); await page.screenshot({ path: `${shotDir}/mannequin-morning.png` }); }
  await page.waitForFunction(() => !document.querySelector('.mq') && !document.body.classList.contains('mq-on'), null, { timeout: 60000 });
  if (shotDir) { await page.waitForTimeout(5000); await page.screenshot({ path: `${shotDir}/mannequin-end.png` }); }
  console.log('draws', JSON.stringify(draws));
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('ok: 「눈 떼지 마」 played to the end');
} catch (e) {
  console.error(`failed at ${step}: ${e.message}`, errors.slice(0, 5));
  if (shotDir) await page.screenshot({ path: `${shotDir}/mannequin-failed.png` });
} finally { await browser.close(); }
process.exit(ok ? 0 : 1);
