// The loading cards' pictures (public/loading/*.webp, game/loading-cards.js):
// our own character in the place, taken in the game itself, 4:3.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/loading-cards/shot.mjs out-dir [name …]
// Writes PNGs; then: cwebp -q 78 -resize 800 600 x.png -o public/loading/x.webp
import { chromium } from 'playwright';
import { useFakeRealtime } from '../../tests/e2e/fake-realtime.mjs';
const [, , out, ...only] = process.argv;
// enter: the room; step: metres in from its door, or stand: [x, z]; view: where the camera is
// seen from the character (0: the way in, so it looks deep into the room); turn: how far they turn off the camera.
const LOOK = { outfit: 'raccoon-white' };
export const SHOTS = {
  'seoul-botanic-garden': { enter: 'seoul-botanic-garden', step: 5, view: 3.5, turn: 0.35, pitch: 0.12, dist: 2.2 },
  'seoul-botanic-greenhouse': { enter: 'seoul-botanic-greenhouse', step: 9, view: 3.4, turn: 0.35, pitch: 0.1, dist: 2.9 },
  'gocheok-sky-dome': { enter: 'gocheok-sky-dome', stand: [0, 24], face: 0, view: 0, turn: 0.4, pitch: 0.05, dist: 2.8, held: 'lightstick' },
  'cgp-zoo': { enter: 'cgp-zoo', pen: [4, -11], view: 3.5, turn: 0.35, pitch: 0.16, dist: 2.5 },
  'how-bike': { spot: 'ttukseom-hangang', ride: true, view: 0.7, turn: 0.7, pitch: 0.1, dist: 3 },
  'how-fishing': { spot: 'ttukseom-hangang', fish: true, view: -0.9, turn: -0.9, pitch: 0.12, dist: 2.6 },
};
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(Object.entries(SHOTS).filter(([n]) => !only.length || only.includes(n)).map(async ([name, s]) => {
  const ctx = await b.newContext({ viewport: { width: 1000, height: 750 } });
  await useFakeRealtime(ctx, name);
  await ctx.addInitScript(() => { // midday
    const CYC = 240 * 60000, O = 7 * 3600000, now = Date.now(), off = Math.floor((now - O) / CYC) * CYC + O + 115 * 60000 - now, RD = Date;
    window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', name, e.message));
  await p.goto(`http://localhost:4173/?debug&weather=clear&room=e2e${Math.random().toString(36).slice(2, 8)}`);
  await p.click('#next-btn'); await p.fill('#nickname', 'Alice'); await p.click('#start-btn', { timeout: 90000 });
  await p.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await p.isVisible('#welcome-panel')) await p.click('#welcome-close');
  await p.evaluate((l) => __mk.setLook(l), LOOK);
  if (s.enter) { await p.evaluate((id) => __mk.enter(id), s.enter); await p.waitForFunction((id) => __mk.room().id === id, s.enter, { timeout: 60000 }); }
  if (s.spot) { await p.evaluate((id) => __mk.enter(id), s.spot); await p.waitForTimeout(6000); }
  if (s.fish) await p.evaluate(() => { const [x, z] = __mk.spots()[0]; __mk.goto(x, z); }).catch((e) => console.log(e.message));
  await p.waitForTimeout(3000);
  if (s.fish) { console.log('action', await p.evaluate(() => __mk.action())); await p.evaluate(() => __mk.act()); }
  if (s.ride) await p.evaluate(() => __mk.ride(true));
  await p.evaluate((q) => {
    let [x, z, ry] = __mk.me();
    if (q.pen) { const pen = __mk.pens?.find((o) => o.pet) || { x: 92, z: 20 }; x = pen.x + q.pen[0]; z = pen.z + q.pen[1]; ry = 0; } else if (q.stand) { [x, z] = q.stand; ry = q.face; } else if (q.step) { x += Math.sin(ry) * q.step; z += Math.cos(ry) * q.step; }
    const yaw = ry + q.view, me = __mk.sky().me;
    if (!q.fish) __mk.goto(x, z, yaw - q.turn);
    __mk.cam({ yaw, pitch: q.pitch, dist: q.dist });
    if (q.held) me.setHeld(q.held);
    if (!q.ride && !q.fish) setInterval(() => me.wave(), 1500);
  }, s);
  await p.addStyleTag({ content: '#hud,#labels,#fade,body > *:not(#scene):not(#app){visibility:hidden!important} #scene{visibility:visible!important}' });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `${out}/${name}.png` });
  await ctx.close();
}));
await b.close();
