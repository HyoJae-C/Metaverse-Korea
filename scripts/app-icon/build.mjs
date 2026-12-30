// Writes the app icon files into public/ from the toy scene in icon.js.
//   npx vite --port 5199 &
//   node scripts/app-icon/build.mjs && python3 scripts/app-icon/shrink.py
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const FILES = [ // [file, px, zoom]
  ['favicon.png', 96, 1.08], // Google asks for a multiple of 48
  ['apple-touch-icon.png', 180, 1],
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['icon-maskable-512.png', 512, 0.84], // Android keeps only the middle circle
];
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
for (const [file, px, zoom] of FILES) {
  await p.goto('http://localhost:5199/scripts/app-icon/icon.html?zoom=' + zoom);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  const url = await p.evaluate(async (n) => {
    const small = await createImageBitmap(document.querySelector('canvas'), { resizeWidth: n, resizeHeight: n, resizeQuality: 'high' });
    const c = document.createElement('canvas');
    c.width = c.height = n;
    c.getContext('2d').drawImage(small, 0, 0);
    return c.toDataURL('image/png');
  }, px);
  const png = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(new URL('../../public/' + file, import.meta.url), png);
  console.log(file, px, png.length);
}
await b.close();
