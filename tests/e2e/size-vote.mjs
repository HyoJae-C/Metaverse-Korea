// End-to-end check: the size vote on Seongsu Square (?sizevote=1: the board
// is up and the vote stays in this browser). At the board: pick, vote once,
// see the counts; and to the new size and back with the button.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/size-vote.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await useFakeRealtime(ctx, 'sizevote');
await ctx.addInitScript(() => { if (localStorage.getItem('mk.made')) return; for (const [k, v] of Object.entries({ 'mk.lang': 'ko', 'mk.made': '1', 'mk.name': 'Tester', 'mk.onboard': '2', 'mk.helpSeen': '1' })) localStorage.setItem(k, v); });
const page = await ctx.newPage();
page.setDefaultTimeout(90000);
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const state = () => page.evaluate(() => __mk.sizeVote());
async function enter() {
  await page.waitForSelector('#next-btn:not([disabled])');
  await page.click('#next-btn');
  await page.waitForSelector('#start-btn:visible, #hud:not([hidden])');
  if (await page.isVisible('#start-btn')) await page.click('#start-btn');
  await page.waitForSelector('#hud:not([hidden])');
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => __mk.sizeVote?.());
  // The day's panel opens by itself, over the street.
  await page.waitForSelector('#daily-panel:not([hidden])', { timeout: 8000 }).then(() => page.click('#daily-panel .sheet-x'), () => {});
}
const card = () => page.evaluate(() => { const b = document.getElementById('info-hint'); return !b.hidden && b.textContent.includes('🗳️'); });
// Two steps in front of the board, facing it.
async function toBoard() {
  const [x, z, ry] = (await state()).at;
  await page.evaluate(([x, z, ry]) => { __mk.goto(x, z, ry + Math.PI); __mk.cam({ yaw: ry, pitch: 0.2 }); }, [x, z, ry]);
  await page.waitForFunction(() => __mk.sizeVote().shown);
  await page.waitForFunction(() => /🗳️/.test(__mk.action() || ''));
}
await page.goto(url + '?debug&weather=clear&hour=13&sizevote=1&room=vote' + Math.random().toString(36).slice(2, 8));
await enter();
// Wherever you are, a card tells about the vote; closed, it stays away.
await page.evaluate(() => __mk.goto(-1745, -831, 2.8));
await page.waitForFunction(() => { const b = document.getElementById('info-hint'); return !b.hidden && b.textContent.includes('🗳️'); });
assert(true, 'the card about the vote comes up far from the square');
await page.waitForTimeout(500);
await shot('0-card');
await page.click('#info-hint .chip:nth-child(3)');
assert(!await card(), 'closed');
await toBoard();
await page.waitForTimeout(1200);
await shot('1-board');
await page.evaluate(() => __mk.act());
await page.waitForSelector('.size-vote:not([hidden])');
assert(await page.locator('.size-vote-bar').count() === 0, 'no counts before voting');
await page.click('.size-vote-card:nth-child(1)');
await page.waitForTimeout(500);
await shot('2-panel');

// Walk the new size: the page loads again, with a button to vote or go back.
await page.click('.size-vote .chip');
await page.waitForURL(/scale=quarter&people=25/);
await enter();
assert((await state()).trial, 'at the new size, the way back is on the screen');
await page.waitForTimeout(1500);
await shot('3-new-size');
await toBoard();
assert(true, 'the board stands on the square at the new size too');
await page.waitForTimeout(800);
await shot('4-new-board');
await page.click('.size-vote-chip');
await page.waitForSelector('.size-vote:not([hidden])');
await page.click('.size-vote-card:nth-child(2)');
await page.click('.size-vote .primary');
await page.waitForSelector('.size-vote-mine');
const st = await state();
assert(st.mine === 1 && st.counts.join() === '0,1', `voted for the new size (${JSON.stringify(st)})`);
assert(await page.locator('.size-vote .primary').count() === 0, 'no second vote');
await page.waitForTimeout(400);
await shot('5-voted');

// And back.
await page.click('.size-vote .chip');
await page.waitForURL(/scale=now/);
await enter();
await toBoard();
await page.waitForTimeout(6000);
assert(!await card(), 'the card does not come again');
const back = await state();
assert(!back.trial && back.mine === 1, `back at the size until now, still voted (${JSON.stringify(back)})`);
assert(errors.length === 0, `no page errors ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
