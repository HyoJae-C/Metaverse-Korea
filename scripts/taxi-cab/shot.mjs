// The taxi's inside for the ride (cab.js), saved see-through.
//   npx vite --port 5199 &
//   node scripts/taxi-cab/shot.mjs
// Writes public/assets/taxi/{seats,mirror}.webp, and says where the ad's
// screen is in seats.webp (style.css .taxi-ad).
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const v of ['seats', 'mirror']) {
  const p = await b.newPage({ viewport: { width: 1200, height: 720 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:5199/scripts/taxi-cab/cab.html?v=${v}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const [data, ad] = await p.evaluate(() => [document.querySelector('canvas').toDataURL('image/webp', 0.86).split(',')[1], window.__ad]);
  writeFileSync(new URL(`../../public/assets/taxi/${v}.webp`, import.meta.url), Buffer.from(data, 'base64'));
  console.log(v, Math.round(data.length * 0.75 / 1024) + ' KB', ad || '');
  await p.close();
}
await b.close();
