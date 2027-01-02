// End-to-end check: the operators' 👁 view (game/watch.js). A and B stand on
// the street; an operator's page watches A from a frame, as admin.html does.
// It follows A on the street, alone, and into a shop; it shows nothing once A
// is at home; and nobody can tell: the view never appears in any room or
// sends anything, and A and B keep counting one person near them.
// The server's answer (ops_watch) is played by this script; realtime runs on
// the fake server (fake-realtime.mjs).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/watch.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime, log as rtLog, spoke } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const browsers = [], errors = [], sentByView = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function context(name, size) {
  const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: size });
  await useFakeRealtime(ctx, name);
  return ctx;
}
async function join(name) {
  const page = await (await context(name, { width: 500, height: 360 })).newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`${url}?debug&room=${ROOM}`);
  await page.click('#next-btn');
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible' });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const until = async (what, f, ms = 60000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { const v = await f().catch(() => null); if (v) return v; await wait(200); } throw new Error('never: ' + what); };

let ok = false;
try {
  const a = await join('E2E A'), b = await join('E2E B');
  await a.waitForFunction(() => __mk.near() === 1, null, { timeout: 30000 });
  const netA = (await b.evaluate(() => __mk.peers().find((p) => p.name === 'E2E A'))).id;
  if (!netA) throw new Error('no id for A');
  const [x0, z0] = await a.evaluate(() => __mk.me());

  // The server's answer, as the test sets it.
  let answer = { state: 'here', name: 'E2E A', place: 'street', x: x0, z: z0, age: 1, nets: [netA], run: null }, allow = false;
  const ctx = await context('VIEW', { width: 900, height: 600 });
  await ctx.route('**/rest/v1/rpc/ops_watch', (r) => (allow ? r.fulfill({ json: answer }) : r.fulfill({ status: 403, json: { code: '42501' } })));
  await ctx.route('**/watch-host.html', (r) => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><iframe style="border:0;width:900px;height:600px" src="${url}?watch=1&debug&room=${ROOM}"></iframe><script>
    window.states = [];
    addEventListener('message', (e) => { if (e.data?.type === 'mk-watching') { states.push(e.data.state); if (e.data.state === 'ready') document.querySelector('iframe').contentWindow.postMessage({ type: 'mk-watch', uid: 'someone', token: 'token' }, location.origin); } });
  </script>` }));
  const host = await ctx.newPage();
  host.on('pageerror', (e) => errors.push(`VIEW: ${e.message}`));
  ctx.on('request', (q) => { const u = q.url(); if (/supabase\.co|\/(rest|auth)\/v1\//.test(u) && !/ops_watch/.test(u) && q.method() !== 'OPTIONS') sentByView.push(`${q.method()} ${u.split('?')[0]}`); });
  await host.goto(url + 'watch-host.html');
  const last = () => host.evaluate(() => states.at(-1));
  const view = () => host.frames().find((f) => f.url().includes('watch=1'));
  const me = () => view().evaluate(() => __mk.me());
  const shot = async (n) => { if (shotDir) await host.screenshot({ path: `${shotDir}/watch-${n}.png` }); };

  // Not an operator: no room joined, nobody seen.
  await until('the refusal', async () => (await last()) === 'denied', 180000);
  await wait(3000);
  if (rtLog.some((l) => / VIEW .*room:/.test(l))) throw new Error('a refused view joined a room');

  // An operator: A is followed by A's own movement (B is near, so A sends it).
  allow = true;
  await a.evaluate(([x, z]) => __mk.goto(x + 4, z), [x0, z0]);
  await until('live', async () => (await last()) === 'live');
  await until('the view at A', async () => { const [x, z] = await me(), [ax, az] = await a.evaluate(() => __mk.me()); return Math.hypot(x - ax, z - az) < 2; });
  await shot('1-street');
  if (await a.evaluate(() => __mk.near()) !== 1 || await b.evaluate(() => __mk.near()) !== 1) throw new Error('someone counts the view as a person');

  // A alone, far away: A's game sends nothing, the reports lead the view.
  await a.evaluate(([x, z]) => __mk.goto(x + 700, z), [x0, z0]);
  const far = await a.evaluate(() => __mk.me());
  answer = { ...answer, x: far[0], z: far[1] };
  await until('by report', async () => { const [x, z] = await me(); return (await last()) === 'map' && Math.hypot(x - far[0], z - far[1]) < 3; });
  await wait(3000);
  await shot('2-alone');
  console.log('alone:', JSON.stringify(await view().evaluate(() => ({ me: __mk.me(), peers: __mk.peers(), d: __watch.debug() }))));

  // Into a temple's grounds, B near so that A's game sends movement: the view
  // closes by itself, though the server's last answer is still the street.
  for (const p of [a, b]) await p.evaluate(() => __mk.goto(-1600, -815));
  answer = { ...answer, x: -1600, z: -815 };
  await until('live by the temple', async () => (await last()) === 'live');
  await a.evaluate(() => __mk.goto(-1615, -813));
  await until('the temple closed', async () => (await last()) === 'worship');
  if (await view().evaluate(() => __watch.debug().here) !== null) throw new Error('the view still listens at the temple');
  answer = { state: 'worship', name: 'E2E A', age: 1 };
  await wait(9000);
  if (await last() !== 'worship') throw new Error('the temple opened again');

  // Into a shop, B too: the view comes in after them.
  const shop = 'eulji-press-escape';
  for (const p of [a, b]) { await p.evaluate((id) => { __mk.enter(id); }, shop); }
  answer = { state: 'here', name: 'E2E A', age: 1, x: -1600, z: -815, nets: [netA], run: null, place: shop };
  await until('A in the shop', async () => (await last()) === 'live', 90000);
  await shot('3-room');

  // Home: nothing at all.
  answer = { state: 'home', name: 'E2E A', age: 1 };
  await until('home', async () => (await last()) === 'home');
  await wait(1500);
  if (await view().evaluate(() => __mk.near()) !== 0) throw new Error('the view still sees people at home');

  if (!spoke.get('E2E A')) throw new Error('the fake server counts nobody');
  if (spoke.get('VIEW')) throw new Error(`the view showed itself ${spoke.get('VIEW')} times`);
  const writes = sentByView.filter((q) => !/tag_names|is_operator|live_count|start_crowds/.test(q));
  if (writes.length) throw new Error('the view asked the server for more than it may: ' + [...new Set(writes)].join(', '));
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('watch: ok');
} catch (e) {
  console.error('FAILED', e.message, errors.slice(0, 5));
  console.error(rtLog.filter((l) => / VIEW /.test(l)).slice(-12).join('\n'));
} finally {
  for (const br of browsers) await br.close();
  process.exit(ok ? 0 : 1);
}
