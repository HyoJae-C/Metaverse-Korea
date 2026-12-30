// Writes the link preview picture, public/og.png (then raise ?v= wherever og.png is linked,
// so chat apps fetch it again).
//   npx vite --port 5199 &
//   node scripts/og-image/build.mjs
// The people are scene.js; gwanghwamun.jpg is a picture taken in the game.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const OVER = { fish: { at: [0.12, 0.14, 1.05], fishAt: [0.05, 0.3, 0.42, 1.1, 0.1], pose: { armL: [-1.1, -0.6, 0], armR: [-1.1, 0.6, 0], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], head: [-0.1, 0, 0.1] } },
  bat: { at: [0.92, 0.2, 0.75] }, hanbok: { at: [-0.85, 0.25, 0.7] }, bob: { at: [-1.6, 0.35, 0.3] }, olive: { at: [1.7, 0.35, 0.3] } };
const qs = new URLSearchParams({ pet: '[-0.6,0.1,1.6,0.3,1]', cam: '{"fov":50,"at":[0,0.75,3.1],"to":[0,0.95,0]}', over: JSON.stringify(OVER) });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5199/scripts/og-image/scene.html?' + qs);
await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
const people = await p.screenshot({ omitBackground: true });
const url = (buf, type) => `data:image/${type};base64,${buf.toString('base64')}`;
await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Jua&display=block" rel="stylesheet">
<style>body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden}body>*{position:absolute}
.bg{inset:0;background:url(${url(readFileSync(here('gwanghwamun.jpg')), 'jpeg')}) 50% -8px/1700px}
.rays{inset:0;background:repeating-conic-gradient(from 0deg at 50% 62%,#fff0 0 7deg,#ffffff55 7deg 14deg);-webkit-mask:radial-gradient(circle at 50% 62%,#0000 230px,#000 620px)}
.logo{left:0;right:0;top:22px;z-index:2;font:700 104px/0.88 Fredoka;color:#fff;text-align:center;-webkit-text-stroke:30px #7d1030;paint-order:stroke fill;filter:drop-shadow(0 7px 0 #560a20);letter-spacing:2px;white-space:nowrap}
img{left:-20px;top:42px;width:1240px;filter:drop-shadow(4px 0 0 #fff) drop-shadow(-4px 0 0 #fff) drop-shadow(0 4px 0 #fff) drop-shadow(0 -4px 0 #fff) drop-shadow(0 8px 8px #0005)}
.pop{left:960px;top:505px;transform:rotate(-8deg);font:74px Jua;color:#ffe22e;-webkit-text-stroke:14px #2a1230;paint-order:stroke fill;white-space:nowrap}</style>
<div class="bg"></div><div class="rays"></div><div class="logo">MODU SEOUL</div><img src="${url(people, 'png')}"><div class="pop">잡았다!</div>`);
await p.waitForTimeout(500);
await p.evaluate(() => document.fonts.ready);
const out = here('../../public/og.png');
await p.screenshot({ path: out });
await b.close();
execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nf=sys.argv[1]\ni=Image.open(f).convert("RGB")\ni.quantize(palette=i.quantize(256,kmeans=3)).save(f,optimize=True)', out]);
