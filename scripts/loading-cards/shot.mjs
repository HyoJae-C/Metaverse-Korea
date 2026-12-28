// The loading cards' pictures (public/loading/*.webp, game/loading-cards.js):
// our own character in the place, taken in the game itself, 4:3.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/loading-cards/shot.mjs out-dir [name …]
// Writes PNGs; then: cwebp -q 76 -resize 800 600 x.png -o public/loading/x.webp
// (the dark halls a little brighter: gamma 0.7)
import { chromium } from 'playwright';
import { useFakeRealtime } from '../../tests/e2e/fake-realtime.mjs';
const [, , out, ...only] = process.argv;
// enter: the room; step: metres in from its door, or stand: [x, z]; view: where the camera is
// seen from the character (0: the way in, so it looks deep into the room); turn: how far they turn off the camera.
const PET = 'pet-shiba';
const CAST = [{}, { hairStyle: 'long', dye: 'black', skin: 'fair' }, { hairStyle: 'comma', dye: 'black', skin: 'warm' }, { hairStyle: 'curly', dye: 'black', skin: 'deep' }, { hairStyle: 'bob', dye: 'ash', skin: 'light' }];
// zoom: the middle of a bigger picture; show: a photo pose on DDP's catwalk.
// who: one of CAST; wear: an item's look (core/inventory.js) or a hanbok's; sit: on the nearest seat with that key ('' any); pose, held, pet.
export const SHOTS = {
  'seoul-botanic-garden': { who: 1, enter: 'seoul-botanic-garden', step: 5, view: 3.5, turn: 0.35, pitch: 0.12, dist: 2.2 },
  'seoul-botanic-greenhouse': { who: 3, enter: 'seoul-botanic-greenhouse', step: 9, view: 3.4, turn: 0.35, pitch: 0.1, dist: 2.9 },
  'gocheok-sky-dome': { who: 4, enter: 'gocheok-sky-dome', stand: [0, 24], face: 0, view: 0, turn: 0.4, pitch: 0.05, dist: 2.8, held: 'lightstick' },
  'cgp-zoo': { who: 2, enter: 'cgp-zoo', pen: [4, -11], view: 3.5, turn: 0.35, pitch: 0.16, dist: 2.5 },
  'seoul-another-dome': { enter: 'seoul-another-dome', step: 7, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.2, who: 1, wear: 'outfit-shell-teal' },
  'another-land': { enter: 'another-land', step: 7, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.2, who: 2, wear: 'outfit-nordic-red' },
  'national-museum': { enter: 'national-museum', step: 10, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.6, who: 1, wear: 'outfit-shacket-camel' },
  'war-memorial': { who: 1, enter: 'war-memorial', step: 4, view: 3.4, turn: 0.35, pitch: 0.12, dist: 2.8, still: true, wear: 'outfit-liner-olive' },
  'konext-aquarium': { enter: 'konext-aquarium', stand: [0, 13], face: 0, view: 0.1, turn: 0.4, pitch: 0.08, dist: 2.2, who: 2, wear: 'outfit-raccoon-white' },
  'arts-opera-theater': { enter: 'arts-opera-theater', step: 4.5, view: 3.35, turn: 0.35, pitch: 0.1, dist: 2.2, who: 4, wear: 'outfit-raccoon-white' },
  'arts-concert-hall': { enter: 'arts-concert-hall', step: 4.5, view: 3.35, turn: 0.35, pitch: 0.1, dist: 2.2, who: 1, wear: 'outfit-shell-teal' },
  'mokdong-ice-rink': { enter: 'mokdong-ice-rink', stand: [0, 2], face: 0, view: 0.5, turn: 0.4, pitch: 0.1, dist: 2.6, who: 2, wear: 'outfit-nordic-red' },
  'ddp-hall': { enter: 'ddp-hall', show: 'hip', stand: [0, 9.5], face: 0, view: 0.2, turn: 0.2, pitch: 0.06, dist: 1.6, zoom: 1.6, who: 1, wear: 'outfit-mustang-long-beige' },
  'seoul-forest-park': { enter: 'seoul-forest-park', stand: [-330, -31.9], face: 1.23, view: 0, turn: 0.4, pitch: 0.06, dist: 2.4, who: 1, wear: 'outfit-shacket-camel' },
  'seoul-forest-park-2': { enter: 'seoul-forest-park', stand: [-471, 34.5], face: 1.57, view: 0.1, turn: 0.4, pitch: 0.14, dist: 2.4, who: 2, wear: 'outfit-nordic-red' },
  'seoul-forest-park-3': { enter: 'seoul-forest-park', stand: [-300, 17.5], face: 1.25, view: 0, turn: 0.35, pitch: 0.14, dist: 2.6, who: 3, wear: 'outfit-shell-teal' },
  'how-bike': { who: 2, spot: 'ttukseom-hangang', ride: true, view: 0.7, turn: 0.7, pitch: 0.1, dist: 3 },
  'how-fishing': { who: 3, spot: 'ttukseom-hangang', fish: true, view: -0.9, turn: -0.9, pitch: 0.12, dist: 2.6 },
  'how-map': { door: 'monoroom', out: 3, view: 0.5, turn: 0.4, pitch: 0.08, dist: 2.4, who: 1, wear: 'outfit-shell-teal' },
  'how-book': { enter: 'chaekmaru-library', sit: '', pose: 'read', view: 0.5, pitch: 0.25, dist: 1.6, who: 1, wear: 'outfit-shacket-camel' },
  'how-hanbok': { go: [-1737.5, -927], face: 0, view: 0, turn: 0.3, pitch: 0.04, dist: 2.4, who: 1, hanbok: 1 },
  'how-karaoke': { enter: 'star-noraebang', step: 1.5, view: 3.3, turn: 0.35, pitch: 0.12, dist: 2, who: 3, wear: 'outfit-nordic-red' },
  'how-escape': { enter: 'jamsil-masque-escape', step: 2, view: 3.4, turn: 0.35, pitch: 0.1, dist: 1.9, who: 1, wear: 'outfit-shacket-camel' },
  'how-bowling': { enter: 'strike-lane-bowling', step: 5, view: 3.3, turn: 0.35, pitch: 0.12, dist: 2, who: 1, wear: 'outfit-shell-teal' },
  'how-claw': { enter: 'lucky-claw', stand: [-0.6, -1.4], face: 0, view: 0.1, turn: 0.35, pitch: 0.1, dist: 1.7, who: 3, wear: 'outfit-raccoon-white' },
  'how-boardgame': { enter: 'dice-and-tea', step: 3, view: 3.4, turn: 0.35, pitch: 0.12, dist: 1.9, who: 1, wear: 'outfit-shacket-camel' },
  'how-shopping': { enter: 'denim-lab', step: 2, view: 3.4, turn: 0.35, pitch: 0.1, dist: 1.9, who: 4, wear: 'outfit-shacket-camel' },
  'how-pet': { enter: 'seoul-forest-park', stand: [-339, 32.5], face: 1.2, view: 0, turn: 0.4, pitch: 0.12, dist: 2.2, pet: true, who: 3, wear: 'outfit-liner-olive' },
  'how-cat': { enter: 'nyang-cat-cafe', step: 2, view: 3.4, turn: 0.35, pitch: 0.16, dist: 2, who: 4, wear: 'outfit-shacket-camel' },
  'how-bbq': { enter: 'dwaejimaru-bbq', sit: 'grill', grill: true, view: 0.5, pitch: 0.42, dist: 1.5, who: 1, wear: 'outfit-nordic-red' },
};
const { poseAt } = await import('../../src/core/runway-poses.js');
const { ITEMS } = await import('../../src/core/inventory.js');
const HANBOKS = Object.values((await import('../../src/data/hanbok.js')).HANBOK);
const list = Object.entries(SHOTS).filter(([n]) => !only.length || only.includes(n));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// Four players at a time, each taking the next picture on the list.
await Promise.all([0, 1, 2, 3].slice(0, list.length).map(async (n) => {
  const ctx = await b.newContext({ viewport: { width: 1000, height: 750 } });
  await useFakeRealtime(ctx, 'cards' + n);
  await ctx.addInitScript(() => { // midday
    const CYC = 240 * 60000, O = 7 * 3600000, now = Date.now(), off = Math.floor((now - O) / CYC) * CYC + O + 100 * 60000 - now, RD = Date;
    window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:4173/?debug&weather=clear&room=e2e${Math.random().toString(36).slice(2, 8)}`);
  await p.click('#next-btn'); await p.fill('#nickname', 'Alice'); await p.click('#start-btn', { timeout: 90000 });
  await p.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await p.isVisible('#welcome-panel')) await p.click('#welcome-close');
  await p.addStyleTag({ content: '#hud,#labels,#fade,body > *:not(#scene):not(#app){visibility:hidden!important} #scene{visibility:visible!important}' });
  const own = await p.evaluate(() => __mk.look());
  while (list.length) {
    const [name, s] = list.shift();
    try {
      await p.evaluate(() => { clearInterval(window.waving); __mk.forcePose(null); __mk.sky().me.setHeld(null); __mk.sky().me.setMoves?.(null); if (__mk.riding()) __mk.ride(false); if (__mk.room().mode === 'store') __mk.leave(); });
      const wear = s.hanbok != null ? HANBOKS[s.hanbok].wear : ITEMS[s.wear]?.wear;
      await p.evaluate(([l, w]) => __mk.setLook({ ...l, ...w }), [own, { ...CAST[s.who || 0], ...wear }]);
      if (s.enter) { await p.evaluate((id) => { __mk.enter(id); }, s.enter); await p.waitForFunction((id) => __mk.room().id === id, s.enter, { timeout: 60000 }); }
      if (s.show) { await p.evaluate(() => __mk.runwayRoom()); await p.waitForFunction(() => __mk.room().id !== 'ddp-hall', null, { timeout: 60000 }); }
      if (s.spot) { await p.evaluate((id) => __mk.enter(id), s.spot); await p.waitForTimeout(6000); }
      if (s.door) { await p.evaluate(([id, d]) => { const [x, z, ry] = __mk.doorOf(id); __mk.goto(x + Math.sin(ry) * d, z + Math.cos(ry) * d, ry); }, [s.door, s.out]); await p.waitForTimeout(6000); }
      if (s.go) { await p.evaluate(([x, z]) => __mk.goto(x, z, 0), s.go); await p.waitForTimeout(8000); }
      if (s.fish) await p.evaluate(() => { const [x, z] = __mk.spots()[0]; __mk.goto(x, z); });
      await p.waitForTimeout(2500);
      if (s.fish) await p.evaluate(() => __mk.act());
      if (s.ride) await p.evaluate(() => __mk.ride(true));
      if (s.pet) await p.evaluate((id) => __mk.givePet(id), PET);
      await p.evaluate((q) => {
        let [x, z, ry] = __mk.me();
        if (q.pen) { x = 92 + q.pen[0]; z = 20 + q.pen[1]; ry = 0; } else if (q.stand) { [x, z] = q.stand; ry = q.face; } else if (q.face != null) { ry = q.face; } else if (q.step) { x += Math.sin(ry) * q.step; z += Math.cos(ry) * q.step; }
        const me = __mk.sky().me;
        if (q.sit != null) { __mk.sitNear(x, z, q.sit); ry = __mk.me()[2]; }
        const yaw = ry + q.view;
        if (!q.fish && q.sit == null) __mk.goto(x, z, yaw - q.turn);
        __mk.cam({ yaw, pitch: q.pitch, dist: q.dist });
        if (q.held) me.setHeld(q.held);
        if (q.pose) __mk.forcePose(q.pose);
        if (!q.ride && !q.fish && !q.still && !q.show && q.sit == null) window.waving = setInterval(() => me.wave(), 1500);
      }, s);
      if (s.show) await p.evaluate((m) => { clearInterval(window.waving); __mk.sky().me.setMoves(() => m); }, poseAt(s.show, 0.8)); // a photo pose on the catwalk
      if (s.grill) { // the pork on, half done
        await p.waitForFunction(() => /🥓/.test(__mk.action() || ''), null, { timeout: 15000 });
        await p.evaluate(() => __mk.act()); await p.waitForTimeout(1500);
        await p.evaluate(() => document.querySelector('#grill-strip .gs-actions button.primary').click()); await p.waitForTimeout(2500);
        await p.evaluate(() => __mk.grillDo('cook', 3));
      }
      await p.waitForTimeout(4000);
      if (s.zoom) { await p.setViewportSize({ width: 1000 * s.zoom, height: 750 * s.zoom }); await p.waitForTimeout(3000); } // closer than the camera goes
      await p.screenshot({ path: `${out}/${name}.png`, ...(s.zoom && { clip: { x: 500 * (s.zoom - 1), y: 550 * (s.zoom - 1), width: 1000, height: 750 } }) });
      if (s.zoom) await p.setViewportSize({ width: 1000, height: 750 });
    } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); }
  }
  await ctx.close();
}));
await b.close();
