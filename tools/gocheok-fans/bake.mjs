// Photographs the crowd of Gocheok Sky Dome (src/core/gocheok-fans.js) again,
// after FAN_LOOKS or the characters change:
//   npx vite --port 4191 &  node tools/gocheok-fans/bake.mjs out.png
//   then: cwebp -q 74 -alpha_q 60 out.png -o public/assets/gocheok/fans.webp
import fs from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'fans.png', port = process.env.PORT ?? 4191;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/tools/gocheok-fans/page.html`);
await page.waitForFunction('window.ready');
fs.writeFileSync(out, Buffer.from((await page.evaluate(() => window.bake())).split(',')[1], 'base64'));
await browser.close();
