// Saves the icon scenes as 1024 px PNGs.
//   npx vite --port 5199 &
//   node scripts/app-icon/shot.mjs <out dir> mo friends haechi tower
import { chromium } from 'playwright';

const [,, dir, ...names] = process.argv;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('ERR', e.message));
for (const n of names) {
  await p.goto('http://localhost:5199/scripts/app-icon/icon.html?d=' + n);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 });
  await p.locator('canvas').screenshot({ path: `${dir}/${n}.png` });
}
await b.close();
