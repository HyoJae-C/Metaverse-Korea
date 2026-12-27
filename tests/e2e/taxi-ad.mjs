// The taxi ride's ad and the words under it never lie over each other
// (Yozi 2026-12-27, on an iPhone: the ad's price was under the fare). Asks the
// page itself, at phone, sideways and PC sizes.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/taxi-ad.mjs http://localhost:4173/
// Safari lays grids out its own way: only WebKit shows what it does there.
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://localhost:4173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
let bad = 0;
for (const [w, h] of [[393, 660], [375, 553], [844, 390], [1280, 720]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(url);
  const o = await page.evaluate(() => {
    const ride = document.getElementById('taxi-ride');
    for (let e = ride; e && e !== document.body; e = e.parentElement) e.hidden = false;
    document.getElementById('taxi-ko').textContent = '🚕 Friends standing next to you can share your taxi and split the fare. '.repeat(2);
    document.getElementById('taxi-dest').textContent = '📍 To: Seongsu Station · Fare ₩5,280';
    const c = document.getElementById('taxi-ad');
    c.width = 2000; c.height = 3000; // (its own size must not push the page about)
    const a = c.getBoundingClientRect(), b = document.querySelector('.taxi-cabin').getBoundingClientRect();
    return { apart: a.bottom <= b.top + 1 || a.right <= b.left + 1, inside: b.bottom <= innerHeight + 1 && b.right <= innerWidth + 1, ad: [a.width, a.height].map(Math.round) };
  });
  const ok = o.apart && o.inside && o.ad[1] > h * 0.4;
  if (!ok) bad++;
  console.log(ok ? 'ok' : 'FAIL', `${w}x${h}`, JSON.stringify(o));
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
