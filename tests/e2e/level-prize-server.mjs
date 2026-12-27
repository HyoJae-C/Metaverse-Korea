// The level reward window in the real game, against the server's own answers:
// the page talks to Supabase as always (its client, sign-in, save, wallet),
// only the HTTP answers are ours, in the live server's shape. On 2026-12-27
// "보상 받기" broke on the live site because the window had only been tried
// with a stand-in for main.js's part. Not in CI. With `npx vite` running:
//   URL=http://localhost:5173 LV=60 node tests/e2e/level-prize-server.mjs
import { chromium } from 'playwright';
import { randomUUID } from 'node:crypto';

const LV = Number(process.env.LV || 60), SHOT = process.env.SHOT;
const uid = randomUUID(), picks = {}, asked = [];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 3600;
const user = { id: uid, aud: 'authenticated', role: 'authenticated', is_anonymous: true, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const session = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', exp })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user };
const AT = { lv10: [10, [1, 2, 3]], lv1: [1, [0]], lv20: [20, [0]], lv30: [30, [0]], lv40: [40, [0]], mat50: [50, [4, 5]], lv60: [60, [0]] };
const rpc = {
  wallet_open: () => ({ status: 'ok', coins: 100000, ver: 1, unit: 'krw', ads_left: 0, created: false }),
  my_level: () => ({ lv: LV, xp: 1000, into: 10, need: 100, top: false }),
  claim_name: () => 'ok',
  level_prize_list: () => picks,
  level_prize_pick: ({ p_kind, p_c }) => {
    const k = AT[p_kind];
    if (!k || LV < k[0] || !k[1].includes(p_c)) return { fail: 'not one of the choices' };
    const again = !!picks[p_kind];
    picks[p_kind] ||= { c: p_c, op: randomUUID(), age: 0 };
    return { ...picks[p_kind], ...(again ? { again } : {}) };
  },
};
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { const now = Date.now.bind(Date); window.__skip = 0; Date.now = () => now() + window.__skip; });
  await page.routeWebSocket(/\.supabase\.co\//, (ws) => ws.close());
  await page.route(/\.supabase\.co\//, (route) => {
    const q = route.request(), path = new URL(q.url()).pathname;
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const json = (body, status = 200) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (path.startsWith('/auth/v1/')) return json(path.endsWith('/user') ? user : session);
    const fn = path.match(/\/rpc\/(\w+)/)?.[1];
    if (fn) {
      if (/^level_prize/.test(fn)) asked.push(fn + ' ' + (q.postData() || ''));
      if (!rpc[fn]) return json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
      const out = rpc[fn](JSON.parse(q.postData() || '{}'));
      return out?.fail ? json({ code: 'P0001', message: out.fail, details: null, hint: null }, 400) : json(out);
    }
    if (path === '/rest/v1/saves') return q.method() === 'PATCH' ? json([{ updated_at: JSON.parse(q.postData()).updated_at }]) : json([], q.method() === 'POST' ? 201 : 200);
    return json([]);
  });
  await page.route(/accounts\.google\.com|googlesyndication|gstatic/, (route) => route.abort());
  await page.goto(`${process.env.URL || 'http://localhost:5173'}/?lang=ko&room=e2e${uid.slice(0, 6)}`); // (not ?debug: that plays without an account, so no reward ever shows)
  await page.click('#next-btn', { timeout: 60000 });
  await page.fill('#nickname', 'Prize');
  await page.click('#start-btn', { timeout: 60000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  for (let i = 0; i < 5; i++) { if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close').catch(() => {}); await page.waitForTimeout(300); }
  const due = Object.keys(AT).filter((k) => AT[k][0] <= LV);
  if (LV < 10) {
    for (let i = 0; i < 40 && !asked.length; i++) await page.waitForTimeout(500);
    await page.evaluate(() => { window.__skip = 200000; });
    for (let i = 0; i < 80 && !picks.lv1; i++) await page.waitForTimeout(1000);
  } else {
    await page.waitForSelector('.level-prize', { timeout: 90000 });
    for (const row of await page.locator('.lp-row').all()) await row.locator('.lp-pick').first().click();
    await page.click('.lp-take');
    await page.waitForSelector('.level-prize', { state: 'detached', timeout: 15000 });
  }
  await page.waitForTimeout(1500);
  if (SHOT) await page.screenshot({ path: SHOT });
  const got = await page.evaluate(() => ({ items: JSON.parse(localStorage['mk.items'] || '[]').filter((i) => /^(f-lv-|toy-|acc-hiband)/.test(i)), timed: localStorage['mk.timed'] }));
  console.log(JSON.stringify({ LV, picks: Object.keys(picks), got, errors }));
  ok = due.every((k) => picks[k]) && got.items.length === due.filter((k) => k !== 'mat50').length && !errors.length;
} finally { console.log(ok ? 'OK' : 'FAIL', asked.slice(0, 12), errors); await browser.close(); }
process.exit(ok ? 0 : 1);
