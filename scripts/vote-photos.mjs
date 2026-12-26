// The photos on the size vote (game/size-vote.js): the same places, the same
// way, in clear weather by day, at each size. Take them again when the new
// size changes (people, props).
//   npm run build && npx vite preview --port 4173 &
//   node scripts/vote-photos.mjs http://localhost:4173/
// Writes public/assets/vote/<before|new>-<1|2>.webp.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { useFakeRealtime } from '../tests/e2e/fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || new URL('../public/assets/vote/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const SIZES = { before: 'scale=now', new: 'scale=quarter&people=25' };
// [x, z, heading (radians)]: Seongsu Square, where everyone starts; and
// Gwanghwamun Square, looking up at the gate.
const PLACES = [[-4, 42, 305], [-1745, -831, 20]].map(([x, z, deg]) => [x, z, Math.PI - (deg * Math.PI) / 180]);

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(Object.entries(SIZES).map(async ([name, q]) => {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 480 } });
  await useFakeRealtime(ctx, 'vote-' + name);
  await ctx.addInitScript(() => { for (const [k, v] of Object.entries({ 'mk.lang': 'ko', 'mk.made': '1', 'mk.name': 'Seoul', 'mk.onboard': '2', 'mk.helpSeen': '1', 'mk.look': JSON.stringify({ model: 'basic', shirt: 'sky', pants: 'charcoal', hair: 'rose', skin: 'light', shoes: 'black' }) })) localStorage.setItem(k, v); });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  await page.goto(`${url}?debug&weather=clear&hour=13&room=vote${name}&${q}`);
  await page.click('#next-btn');
  await page.waitForSelector('#start-btn:visible, #hud:not([hidden])');
  if (await page.isVisible('#start-btn')) await page.click('#start-btn');
  await page.waitForSelector('#hud:not([hidden])');
  await page.addStyleTag({ content: '#hud, #labels, .sheet, .overlay { visibility: hidden !important; } #hud *, #labels *, .overlay * { visibility: hidden !important; }' });
  for (const [i, [x, z, ry]] of PLACES.entries()) {
    await page.evaluate(([x, z, ry]) => { __mk.goto(x, z, ry); __mk.cam({ yaw: ry + Math.PI, pitch: 0.2 }); }, [x, z, ry]);
    await page.waitForTimeout(7000); // (shops, trees and people near arrive)
    const jpg = await page.screenshot({ type: 'jpeg', quality: 95 });
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.8).split(',')[1];
    }, jpg.toString('base64'));
    writeFileSync(`${out}/${name}-${i + 1}.webp`, Buffer.from(webp, 'base64'));
  }
}));
await browser.close();
