// The moving pictures of the start screen on computers (public/wall/*.webm,
// index.html .start-wall): a few seconds of our own character in the game,
// silent, 15 pictures a second.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/start-wall/clips.mjs out-dir [name …]     (JOBS=n players at a time, 3)
// The game's clock is held and moved on by hand, one picture at a time, so a
// slow machine without a graphics card still films it smoothly.
// Needs ffmpeg with libvpx-vp9. Then copy the .webm and .webp files to public/wall/.
import { chromium } from 'playwright';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { useFakeRealtime } from '../../tests/e2e/fake-realtime.mjs';
const [, , out, ...only] = process.argv;
const FPS = 15, W = 480, H = 520, URL_ = process.env.URL_ || 'http://localhost:4173/';
const CAST = [{}, { hairStyle: 'long', dye: 'black', skin: 'fair' }, { hairStyle: 'comma', dye: 'black', skin: 'warm' }, { hairStyle: 'curly', dye: 'black', skin: 'deep' }, { hairStyle: 'bob', dye: 'ash', skin: 'light' }];
// enter / go / spot: where; stand, face: the place there; keys: held down (KeyS comes to the camera);
// skip: pictures let go by first (something stands in the way);
// view: the camera's side of the character; swing: how far it drifts there and back; sec: length.
export const CLIPS = {
  hanbok: { go: [-1737.5, -936], face: 0, view: 0, pitch: 0.06, dist: 2.6, who: 1, hanbok: 1, keys: ['KeyS'], yaw: 0 },
  forest: { enter: 'seoul-forest-park', stand: [-471, 34.5], face: 1.57, view: 0.1, pitch: 0.08, dist: 2.6, who: 1, wear: 'outfit-shacket-camel', keys: ['KeyS'] },
  pet: { enter: 'seoul-forest-park', stand: [-330, -31.9], face: 1.23, view: 0, pitch: 0.14, dist: 2.6, pet: true, who: 3, wear: 'outfit-liner-olive', keys: ['KeyS', 'KeyD'], skip: 26, sec: 2.2 },
  bike: { spot: 'ttukseom-hangang', ride: true, view: 0, pitch: 0.12, dist: 3.4, who: 2, keys: ['KeyS', 'KeyD'] },
  ice: { enter: 'mokdong-ice-rink', stand: [0, -4], face: 0, view: 0.3, pitch: 0.14, dist: 3, who: 2, wear: 'outfit-nordic-red', keys: ['KeyS', 'KeyD'] },
  fishing: { spot: 'ttukseom-hangang', fish: true, view: -0.9, pitch: 0.12, dist: 2.6, who: 3, swing: 0.35 },
  land: { enter: 'another-land', step: 7, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.4, who: 2, wear: 'outfit-nordic-red', wave: true, swing: 0.3 },
  concert: { enter: 'gocheok-sky-dome', stand: [0, 24], face: 0, view: 0, turn: 0.4, pitch: 0.05, dist: 2.8, held: 'lightstick', who: 4, wave: true, swing: 0.3 },
  greenhouse: { enter: 'seoul-botanic-greenhouse', step: 9, view: 3.4, turn: 0.35, pitch: 0.1, dist: 2.9, who: 3, wave: true, swing: 0.4 },
  ballpark: { enter: 'seoul-another-dome', step: 7, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.2, who: 1, wear: 'outfit-shell-teal', wave: true, swing: 0.35 },
  bowling: { enter: 'strike-lane-bowling', step: 5, view: 3.3, turn: 0.35, pitch: 0.12, dist: 2, who: 1, wear: 'outfit-shell-teal', wave: true, swing: 0.35 },
  boardgame: { enter: 'dice-and-tea', step: 3, view: 3.4, turn: 0.35, pitch: 0.12, dist: 1.9, who: 1, wear: 'outfit-shacket-camel', wave: true, swing: 0.35 },
  cat: { enter: 'nyang-cat-cafe', step: 2, view: 3.4, turn: 0.35, pitch: 0.16, dist: 2, who: 4, wear: 'outfit-shacket-camel', wave: true, swing: 0.35 },
  bbq: { enter: 'dwaejimaru-bbq', sit: 'grill', grill: true, view: 0.5, pitch: 0.42, dist: 1.5, who: 1, wear: 'outfit-nordic-red', swing: 0.25 },
  dalgona: { dalgona: true, sec: 4.4 },
  claw: { enter: 'lucky-claw', claw: true, sec: 5.4 },
};
const { ITEMS } = await import('../../src/core/inventory.js');
const HANBOKS = Object.values((await import('../../src/data/hanbok.js')).HANBOK);
const list = Object.entries(CLIPS).filter(([n]) => !only.length || only.includes(n));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function film(name, s) {
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  await useFakeRealtime(ctx, 'wall' + name);
  await ctx.addInitScript(() => {
    // midday, and a clock that can be held: __hold(), then __step(ms)
    const CYC = 240 * 60000, O = 7 * 3600000, now0 = Date.now(), off = Math.floor((now0 - O) / CYC) * CYC + O + 100 * 60000 - now0, RD = Date;
    const perf = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
    let held = null, d0 = 0, p0 = 0, q = new Map(), id = 1e9;
    window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(Date.now()); } static now() { return held == null ? RD.now() + off : Math.round(d0 + held - p0); } };
    performance.now = () => held ?? perf();
    window.requestAnimationFrame = (f) => { if (held == null) return raf((t) => (held == null ? f(t) : q.set(++id, f))); q.set(++id, f); return id; };
    window.cancelAnimationFrame = (n) => { if (!q.delete(n)) caf(n); };
    window.__hold = () => { d0 = RD.now() + off; p0 = held = perf(); };
    window.__step = (ms) => { held += ms; const run = [...q.values()]; q = new Map(); for (const f of run) f(held); return run.length; };
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(name, 'ERR', e.message));
  await p.goto(`${URL_}?debug&weather=clear&room=e2e${Math.random().toString(36).slice(2, 8)}`);
  await p.click('#next-btn'); await p.fill('#nickname', 'Alice');
  await p.waitForSelector('#start-btn:not([disabled])', { timeout: 90000 });
  await p.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await p.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await p.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await p.isVisible('#welcome-panel')) await p.click('#welcome-close');
  const wear = s.hanbok != null ? HANBOKS[s.hanbok].wear : ITEMS[s.wear]?.wear;
  await p.evaluate((w) => __mk.setLook({ ...__mk.look(), ...w }), { ...CAST[s.who || 0], ...wear });
  const hide = '#hud,#labels,#fade,body > *:not(#scene):not(#app){visibility:hidden!important} #scene{visibility:visible!important}';
  if (s.enter) { await p.evaluate((id) => { __mk.enter(id); }, s.enter); await p.waitForFunction((id) => __mk.room().id === id, s.enter, { timeout: 60000 }); }
  if (s.spot) { await p.evaluate((id) => __mk.enter(id), s.spot); await p.waitForTimeout(6000); }
  if (s.go) { await p.evaluate(([x, z]) => __mk.goto(x, z, 0), s.go); await p.waitForTimeout(8000); }
  if (s.fish) await p.evaluate(() => { const [x, z] = __mk.spots()[0]; __mk.goto(x, z); });
  await p.waitForTimeout(2500);

  if (s.dalgona) { // the last quarter of a heart, and out it comes
    await p.waitForFunction(() => __mk.dalgona().built, null, { timeout: 60000 });
    await p.evaluate(() => { const { x, z } = __mk.dalgona().stand; __mk.goto(x, z, 0.75 + Math.PI); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => __mk.act());
    await p.waitForSelector('.dg .dg-go', { timeout: 30000 });
    await p.addStyleTag({ content: '.dg-top,.dg-panel{opacity:0!important} .dg-panel{height:2px!important;min-height:0!important;padding:0!important;overflow:hidden!important;top:auto!important;bottom:0!important}' });
    await p.evaluate(() => { const u = __mk.dalgonaUi(); u.shape = 'heart'; u._make(); u.t = 9; });
    await p.waitForFunction(() => __mk.dalgonaUi().mode === 'play', null, { timeout: 20000 });
    await p.evaluate(() => {
      const u = __mk.dalgonaUi(), g = u.game, n = g.pts.length;
      let i = Math.floor(n * 0.62);
      for (let k = 0; k < i; k++) g.pts[k].d = 1;
      const put = (q) => { const v = u.cam.position.clone().set(q.x / 100, 0.085, q.y / 100).project(u.cam), r = u.cv.getBoundingClientRect(); Object.assign(u.hand, { cx: r.left + (v.x + 1) / 2 * r.width, cy: r.top + (1 - v.y) / 2 * r.height, on: true, down: true }); };
      put(g.pts[i]);
      const pace = (n - i) / (2.5 * 30);
      let at = i;
      window.__each = () => { if (u.mode !== 'play') return; g.strain = 0; at = Math.min(n, at + pace); for (let k = i; k < at; k++) g.pts[k].d = 1; put(g.pts[Math.min(n - 1, Math.floor(at))]); };
    });
  } else if (s.claw) { // down on a plushie, and up with it
    const spot = await p.evaluate(() => { const { x, z } = __mk.clawSpots().find((q) => !q.count); return [x, z]; });
    await p.evaluate(([x, z]) => __mk.goto(x, z, Math.PI), spot);
    await p.waitForTimeout(1000);
    await p.evaluate(() => __mk.act());
    await p.waitForSelector('.cw .cw-big', { timeout: 30000 });
    await p.addStyleTag({ content: '.cw > *:not(canvas){opacity:0!important}' });
    await p.waitForTimeout(3000);
    await p.evaluate(() => {
      const u = __mk.panel('claw').ui, g = u.sim;
      u.won = []; g.start();
      const top = g.bodies.reduce((a, q) => (q.c[1] - Math.hypot(q.c[0], q.c[2]) > a.c[1] - Math.hypot(a.c[0], a.c[2]) ? q : a));
      Object.assign(g.claw, { cx: top.c[0], cz: top.c[2], x: top.c[0], px: top.c[0], z: top.c[2], pz: top.c[2] });
      let k = 0; window.__each = () => { if (++k === 8) g.press(); };
    });
  } else {
    if (s.fish) await p.evaluate(() => __mk.act());
    if (s.ride) await p.evaluate(() => __mk.ride(true));
    if (s.pet) await p.evaluate(() => __mk.givePet('pet-shiba'));
    if (s.sit != null) await p.evaluate((k) => { const [x, z] = __mk.me(); __mk.sitNear(x, z, k); }, s.sit);
    if (s.grill) {
      await p.waitForFunction(() => /🥓/.test(__mk.action() || ''), null, { timeout: 15000 });
      await p.evaluate(() => __mk.act()); await p.waitForTimeout(1500);
      await p.evaluate(() => document.querySelector('#grill-strip .gs-actions button.primary').click()); await p.waitForTimeout(2500);
      await p.evaluate(() => __mk.grillDo('cook', 3));
    }
    await p.addStyleTag({ content: hide });
    await p.evaluate((q) => {
      let [x, z, ry] = __mk.me();
      if (q.stand) { [x, z] = q.stand; ry = q.face; } else if (q.face != null) ry = q.face; else if (q.step) { x += Math.sin(ry) * q.step; z += Math.cos(ry) * q.step; }
      const me = __mk.sky().me, yaw = ry + q.view;
      if (!q.fish && q.sit == null) __mk.goto(x, z, yaw - (q.turn || 0));
      if (q.held) me.setHeld(q.held);
      let n = 0;
      const len = (q.sec || 3) * 30;
      window.__each = () => {
        __mk.cam({ yaw: yaw + (q.swing || 0) * Math.sin(n / len * 2 * Math.PI) / 2, pitch: q.pitch, dist: q.dist });
        if (q.grill) { if (n === 14) __mk.grillDo('flip', 0); if (n === 44) __mk.grillDo('flip', 1); }
        if (q.wave && n % 45 === 0) me.wave();
        n++;
      };
      window.__each(); n = 0;
    }, s);
    await p.waitForTimeout(3000);
  }
  for (const k of s.keys || []) await p.keyboard.down(k);
  if (s.keys) await p.waitForTimeout(600);
  await p.evaluate(() => __hold());
  await p.waitForTimeout(300);
  const dir = `${out}/${name}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = Math.round((s.sec || 3) * FPS);
  for (let i = -(s.skip || 0); i < n; i++) {
    await p.evaluate(() => { for (let k = 0; k < 2; k++) { window.__each?.(); __step(1000 / 30); } });
    if (i >= 0) await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 95 });
  }
  await ctx.close();
  // As fine as fits in 200 KB (leaves and grass cost the most).
  let size = Infinity;
  for (let crf = 34; size > 200 && crf <= 48; crf += 3) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%03d.jpg`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf), '-deadline', 'good', '-cpu-used', '1', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-an', `${out}/${name}.webm`]);
    size = statSync(`${out}/${name}.webm`).size / 1024;
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/000.jpg`, '-c:v', 'libwebp', '-quality', '78', `${out}/${name}.webp`]); // the still shown until the clip plays
  console.log(name, n, 'pictures', Math.round(size), 'KB');
}
await Promise.all(Array.from({ length: +process.env.JOBS || 3 }, async () => {
  while (list.length) { const [n, s] = list.shift(); try { await film(n, s); } catch (e) { console.log('FAIL', n, e.message.split('\n')[0]); } }
}));
await b.close();
