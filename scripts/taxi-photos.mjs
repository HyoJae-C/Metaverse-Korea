// The views out of the taxi's windshield (game/taxi-views.js): real places in
// the game, by day and in the evening. Take them again when the city changes.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/taxi-photos.mjs http://localhost:4173/ [names, comma separated]
// Writes public/assets/taxi/view/<name>.webp.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { useFakeRealtime } from '../tests/e2e/fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const only = process.argv[3]?.split(',');
const out = new URL('../public/assets/taxi/view/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
// name: [hour, camera x, z, looking at x, z, eye height, height looked at, fov]
// (metres of the 1/4 city). The thing to see stays in the middle: a phone
// shows only the middle of the picture, and the seats cover its foot.
const VIEWS = {
  'day-gwanghwamun': [13, -1741, -852, -1741, -871, 1.2, 3.4, 60],
  'day-cityhall': [13, -1742, -583, -1713, -612, 1.6, 4.5, 54],
  'day-sungnyemun': [13, -1774, -408, -1774, -429, 1.6, 3.4, 50],
  'day-line2': [13, -86.1, -36.9, -117.5, -48.8, 1.4, 5, 55],
  'day-namsan': [13, -1650, -60, -1400, -200, 3, 32, 50],
  'day-modutower': [13, 930, 980, 1033, 891, 3, 34, 62],
  'day-63': [13, -2480, 560, -2556, 700, 3, 18, 46],
  'eve-modutower': [18, 930, 980, 1033, 891, 3, 34, 62],
  'eve-namsan': [18, -1650, -60, -1400, -200, 3, 32, 50],
  'eve-63': [18, -2480, 560, -2556, 700, 3, 18, 46],
  'eve-hongdae': [21, -2991.5, -263.6, -2966.2, -286.6, 1.4, 6, 55],
  'eve-hongdae-lane': [21, -2907.7, -237.7, -2934.8, -267.1, 1.4, 3, 55],
};

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hour of [13, 18, 21]) {
  const list = Object.entries(VIEWS).filter(([n, v]) => v[0] === hour && (!only || only.includes(n)));
  if (!list.length) continue;
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await useFakeRealtime(ctx, 'taxi-photos');
  await ctx.addInitScript(() => { for (const [k, v] of Object.entries({ 'mk.lang': 'ko', 'mk.made': '1', 'mk.name': 'Seoul', 'mk.onboard': '2', 'mk.helpSeen': '1' })) localStorage.setItem(k, v); });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  await page.goto(`${url}?debug&weather=clear&hour=${hour}&room=taxiphotos${hour}`);
  await page.click('#next-btn');
  await page.waitForSelector('#start-btn:visible, #hud:not([hidden])');
  if (await page.isVisible('#start-btn')) await page.click('#start-btn');
  await page.waitForSelector('#hud:not([hidden])');
  await page.addStyleTag({ content: 'body > *:not(canvas), #hud, #hud *, #labels, #labels *, .sheet, .overlay, .overlay * { visibility: hidden !important; }' });
  // Our own camera, set just before each frame is drawn; you aren't in the picture.
  await page.evaluate(() => {
    __mk.sceneRef().onBeforeRender = (r, s, c) => {
      const v = window.__view;
      if (!v) return;
      c.position.set(v[0], v[1], v[2]);
      c.lookAt(v[3], v[4], v[5]);
      if (c.fov !== v[6]) { c.fov = v[6]; c.updateProjectionMatrix(); }
      c.updateMatrixWorld(true);
    };
  });
  for (const [name, [, x, z, tx, tz, eye, ty, fov]] of list) {
    await page.evaluate(([x, z, tx, tz, eye, ty, fov]) => {
      window.__view = null;
      const ry = Math.atan2(tx - x, tz - z);
      __mk.goto(x, z, ry);
      __mk.cam({ yaw: ry + Math.PI, pitch: 0.1 });
      const { me } = __mk.sky();
      me.root.traverse((o) => o.layers.disable(0));
      window.__view = [x, me.root.position.y + eye, z, tx, ty, tz, fov];
    }, [x, z, tx, tz, eye, ty, fov]);
    await page.waitForTimeout(9000); // (buildings, trees and people near arrive)
    const jpg = await page.screenshot({ type: 'jpeg', quality: 95 });
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.72).split(',')[1];
    }, jpg.toString('base64'));
    writeFileSync(`${out}/${name}.webp`, Buffer.from(webp, 'base64'));
    console.log(name, Math.round(webp.length * 0.75 / 1024) + ' KB');
  }
  await ctx.close();
}
await browser.close();
