// Screenshots for the Seoul guide pages (scripts/data/guide-game.mjs): the
// game at midday in clear weather, the HUD hidden, the camera behind the
// player looking at the place. Take them again when a place changes.
//   npm run build && npx vite preview --port 4173 &
//   node scripts/guide-shots.mjs http://localhost:4173/
// Writes public/guide/<slug>/<file>.webp (960x600), then run
//   node scripts/build-seo-pages.mjs
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { useFakeRealtime } from '../tests/e2e/fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const root = new URL('../public/guide/', import.meta.url).pathname;
// [slug, file, stand x, z, look-at x, z, camera pitch]
const SHOTS = [
  ['seongsu', 'seongsu-square', -4, 42, -50, 10],
  ['seongsu', 'seoul-forest', -300, -80, -288, 20],
  ['bukchon', 'bukchon-class', -1565, -950, -1570, -985],
  ['bukchon', 'bukchon-hanbok', -1570, -915, -1595, -905],
  ['gyeongbokgung', 'gbg-throne', -1738, -912, -1737, -943],
  ['changdeokgung-jongmyo', 'changdeok', -1451, -905, -1451, -926, 0.05],
  ['changdeokgung-jongmyo', 'jongmyo', -1361, -812, -1361, -841, 0.05],
  ['cheonggyecheon', 'cheonggye-in', -1660, -680, -1600, -676, 0.1],
  ['myeongdong-namsan', 'cathedral', -1509, -485, -1515, -530, 0],
  ['hongdae', 'hongdae', -2945, -235, -2935, -205],
  ['hongdae', 'yeonnam', -2900, -430, -2940, -490],
  ['itaewon', 'itaewon', -1480, 250, -1440, 250],
  ['itaewon', 'warmemorial', -1735, 245, -1735, 205, 0.05],
  ['gangnam', 'bongeunsa', 39, 788, 39, 815, 0.05],
  ['gangnam', 'gangnam2', -600, 1285, -650, 1290],
  ['han-river', 'yeouido', -2620, 520, -2556, 700, 0],
  ['han-river', 'mangwon', -3522, -276, -3564, -344, 0.05],
  ['euljiro-dongdaemun', 'ddp', -1040, -590, -1000, -610, 0.05],
  ['euljiro-dongdaemun', 'heunginjimun', -1019, -715, -1019, -743, 0.05],
  ['seoul-city-wall', 'sungnyemun', -1774, -462, -1774, -429, 0.05],
  ['seoul-city-wall', 'heunginjimun', -1019, -715, -1019, -743, 0.05],
];

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
await useFakeRealtime(ctx, 'guide-shots');
await ctx.addInitScript(() => { for (const [k, v] of Object.entries({ 'mk.lang': 'en', 'mk.made': '1', 'mk.name': 'Seoul', 'mk.onboard': '2', 'mk.helpSeen': '1', 'mk.look': JSON.stringify({ model: 'basic', shirt: 'sky', pants: 'charcoal', hair: 'rose', skin: 'light', shoes: 'black' }) })) localStorage.setItem(k, v); });
const page = await ctx.newPage();
page.setDefaultTimeout(180000);
await page.goto(`${url}?debug&weather=clear&hour=13&room=guideshots`);
await page.click('#next-btn').catch(() => {});
await page.waitForSelector('#start-btn:visible, #hud:not([hidden])');
if (await page.isVisible('#start-btn')) await page.click('#start-btn');
await page.waitForSelector('#hud:not([hidden])');
await page.addStyleTag({ content: '#hud, #labels, .sheet, .overlay, .side-ad, .toast { visibility: hidden !important; } #hud *, #labels *, .overlay * { visibility: hidden !important; }' });
for (const [slug, file, x, z, tx, tz, pitch = 0.15] of SHOTS) {
  const ry = Math.PI - Math.atan2(tx - x, -(tz - z)); // (facing the look-at point)
  await page.evaluate(([x, z, ry, p]) => { __mk.goto(x, z, ry); __mk.cam({ yaw: ry + Math.PI, pitch: p }); }, [x, z, ry, pitch]);
  await page.waitForTimeout(8000); // (shops, trees and people near arrive)
  const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
  const webp = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.72).split(',')[1];
  }, jpg.toString('base64'));
  mkdirSync(`${root}${slug}`, { recursive: true });
  writeFileSync(`${root}${slug}/${file}.webp`, Buffer.from(webp, 'base64'));
  console.log(slug, file);
}
await browser.close();
