// End-to-end check: home visits. Host opens their home (visits: everyone),
// the guest picks it from the door's list, walks in and sees the host's
// furniture; the host moves a piece and the guest sees it; with the host
// on "Nobody" the guest is sent out; the host leaving sends the guest out.
// The server functions (047_home_visits.sql) are stubbed (__mk.homeStub);
// realtime runs on the fake server (fake-realtime.mjs).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/home-visit.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime, summary, log as rtLog } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const bridge = process.argv.includes('--bridge');
const shotDir = process.argv.slice(3).find((a) => !a.startsWith('--')) || null;
const pages = [];
// Each player gets a browser of their own (as in multiplayer.mjs): two
// contexts in one browser share its GPU process, and with software GL the
// second player's start-up queued behind the first one's frames until the
// HUD wait timed out on CI (from 2026-11-13, as the city grew).
const launch = () => chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const browsers = [];
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const errors = [];
const logs = [];
let step = 'joining';

async function join(name) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 900, height: 640 } });
  if (!bridge) await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  if (bridge) {
    await page.exposeFunction('__bcSend', (ch, data) => {
      for (const p of pages) if (p !== page) p.evaluate(([c, d]) => window.__bcDeliver?.(c, d), [ch, data]).catch(() => {});
    });
    await page.addInitScript(() => {
      const Real = window.BroadcastChannel, open = new Set();
      window.__bcDeliver = (c, d) => { for (const ch of open) if (ch.name === c && !ch.closed) ch._got({ data: d }); };
      window.BroadcastChannel = class extends EventTarget {
        constructor(name) { super(); this.name = name; this.real = new Real(name); this.real.onmessage = (e) => this._got(e); open.add(this); }
        _got(e) { this.onmessage?.(e); this.dispatchEvent(new MessageEvent('message', { data: e.data })); }
        postMessage(d) { this.real.postMessage(d); if (!this.name.includes('active-tab')) window.__bcSend(this.name, JSON.parse(JSON.stringify(d))); }
        close() { this.closed = true; open.delete(this); this.real.close(); }
      };
    });
  }
  pages.push(page);
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  // Warnings and errors are printed if the test fails (a realtime join that
  // timed out, a rate limit); with E2E_LOG=1, every console line as it comes.
  page.on('console', (m) => {
    const line = `${name} ${m.type()}: ${m.text().slice(0, 200)}`;
    if (process.env.E2E_LOG) console.log(line);
    else if (m.type() === 'error' || m.type() === 'warning') logs.push(line);
  });
  if (name.startsWith('Host')) await page.addInitScript(() => { if (!localStorage.getItem('mk.items')) localStorage.setItem('mk.items', JSON.stringify(['pet-shiba', 'pet-cheesecat'])); if (!localStorage.getItem('mk.bag')) localStorage.setItem('mk.bag', JSON.stringify({ cap: 20, items: [{ kind: 'coffee', sips: 1, name: 'Latte' }], vanity: [] })); }); // (the host's pets are at home: game/home-pets.js)
  // Every toast the game shows (gift sent, nobody here, turned down...).
  await page.exposeFunction('__toastSeen', (t) => logs.push(`${name} toast: ${t}`));
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('toast');
    if (el) new MutationObserver(() => { if (!el.hidden && el.textContent) window.__toastSeen(el.textContent); }).observe(el, { childList: true, characterData: true, subtree: true, attributes: true });
  }));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  // Building the world blocks the page, so a plain click can time out
  // waiting for it to come back: press the button from inside the page on
  // the next tick and wait for the HUD, with room for a slow runner.
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 }); // (the test hooks come a moment after the HUD)
  return page;
}


const h = await join('Host H');
const g = await join('Guest G');
const state = (p) => p.evaluate(() => __mk.homeVisit());
let ok = false;
try {
  step = 'host opens the home';
  await h.evaluate(() => { __mk.homeStub(); localStorage.setItem('mk.homeVisit', 'all'); });
  await h.evaluate(() => __mk.enter('forest-lane-apt'));
  await h.waitForFunction(() => __mk.homeVisit().hosting, null, { timeout: 30000 });
  const hostId = (await state(h)).me;
  const pieces = await h.evaluate(() => __mk.decor());
  if (pieces < 6) throw new Error('no starter room: ' + pieces);
  const hostSize = await h.evaluate(() => __mk.roomSize()); // a new player's home: level 1 (core/home-stages.js)
  if (String(hostSize) !== '9,8') throw new Error('a new home is not 9×8: ' + hostSize);

  step = 'guest picks it at the door';
  await g.evaluate((id) => __mk.homeStub([{ net_id: id, name: 'Host H', friend: false, level: 1 }]), hostId);
  await g.evaluate(() => __mk.openHomes());
  await g.waitForSelector('#visit-panel .visit-list button', { timeout: 10000 });
  if (shotDir) await g.screenshot({ path: shotDir + '/visit-list.png' });
  await g.click('#visit-panel .visit-list button');
  await g.waitForFunction((id) => __mk.homeVisit().guest === id, hostId, { timeout: 30000 });
  step = 'guest sees the furniture';
  await g.waitForFunction((n) => __mk.decor() === n, pieces, { timeout: 20000 });
  if (await g.isVisible('#decor-btn')) throw new Error('a guest can decorate');
  step = 'the host\'s two pets are at home, on both screens';
  await h.waitForFunction(() => __mk.roomPets().length === 2, null, { timeout: 15000 });
  await g.waitForFunction(() => __mk.roomPets().map((q) => q[0]).sort().join() === 'pet-cheesecat,pet-shiba', null, { timeout: 15000 });
  if (String(await g.evaluate(() => __mk.roomSize())) !== String(hostSize)) throw new Error('the guest\'s room is not the host\'s size');
  // (Yozi 2026-12-01: the same pet in the same place on both screens. The host's game says where they are, once a second.)
  let apart = 99;
  for (let i = 0; i < 12 && apart > 1.5; i++) {
    await g.waitForTimeout(1000);
    const [hp, gp] = await Promise.all([h.evaluate(() => __mk.roomPets()), g.evaluate(() => __mk.roomPets())]);
    apart = Math.max(...hp.map(([id, x, z]) => { const o = gp.find((q) => q[0] === id); return o ? Math.hypot(o[1] - x, o[2] - z) : 99; }));
  }
  if (apart > 1.5) throw new Error('the pets are not where the host\'s are: ' + apart.toFixed(1) + ' m apart');
  if (shotDir) { await g.waitForTimeout(1500); await g.screenshot({ path: shotDir + '/visit-inside.png' }); }

  step = 'a guest switches the host\'s TV on: it comes on on both screens';
  // (Yozi 2026-12-01: friends may switch the TV too. The guest's game asks, the host's switches it and sends the room back.)
  const tvOn = (p) => p.evaluate(() => __mk.decorAt().find((i) => i[0] === 'tv')[5]);
  if (await tvOn(h) || await tvOn(g)) throw new Error('the TV starts on');
  await g.evaluate(() => { const [, x, z] = __mk.decorAt().find((i) => i[0] === 'tv'); __mk.goto(x, z + 1, Math.PI); });
  await g.waitForFunction(() => [__mk.action(), ...(__mk.choices() || [])].some((c) => c && c.startsWith('📺')), null, { timeout: 8000 });
  await g.evaluate(() => { const c = __mk.choices(); if (c) __mk.pick(c.findIndex((l) => l.startsWith('📺'))); else document.getElementById('action-btn').click(); });
  await h.waitForFunction(() => __mk.decorAt().find((i) => i[0] === 'tv')[5], null, { timeout: 8000 });
  await g.waitForFunction(() => __mk.decorAt().find((i) => i[0] === 'tv')[5], null, { timeout: 8000 });
  if ((await g.evaluate(() => __mk.choices() || [__mk.action()])).some((c) => c && c.startsWith('🔧'))) throw new Error('a guest can call the installer');

  step = 'the host switches the room lights off: dark for the guest too, and no switch for the guest';
  // (Yozi 2026-12-06: a friend sees the room as its owner has it.)
  const atSwitch = (p) => p.evaluate(() => { const [, d] = __mk.roomSize(); __mk.goto(2.1, d / 2 - 0.7, 0); });
  const flip = async (mark) => {
    await atSwitch(h);
    await h.waitForFunction((m) => [__mk.action(), ...(__mk.choices() || [])].some((c) => c && c.startsWith(m)), mark, { timeout: 8000 });
    await h.evaluate((m) => { const c = __mk.choices(); if (c) __mk.pick(c.findIndex((l) => l.startsWith(m))); else document.getElementById('action-btn').click(); }, mark);
  };
  await g.waitForFunction(() => __mk.roomLit() > 0.5, null, { timeout: 8000 });
  await flip('🌙');
  await h.waitForFunction(() => __mk.roomLit() < 0.2, null, { timeout: 8000 });
  await g.waitForFunction(() => __mk.roomLit() >= 0 && __mk.roomLit() < 0.2, null, { timeout: 8000 });
  if (shotDir) { await g.waitForTimeout(600); await g.screenshot({ path: shotDir + '/visit-dark.png' }); }
  await atSwitch(g);
  await g.waitForTimeout(800);
  if ((await g.evaluate(() => __mk.choices() || [__mk.action()])).some((c) => c && /^(💡|🌙)/.test(c))) throw new Error('a guest can switch the room lights');
  await flip('💡');
  await g.waitForFunction(() => __mk.roomLit() > 0.5, null, { timeout: 8000 });
  await h.evaluate(() => { __mk.goto(0, 2, 0); }); await g.evaluate(() => { __mk.goto(0.5, 2, 0); });

  step = 'the host sets a coffee out on the table; the guest drinks it there';
  // (Yozi 2026-12-01: food on a table for a visiting friend. It comes off the host's table and never goes into the guest's bag.)
  const atTable = async (p) => {
    await p.evaluate(() => { const [, x, z] = __mk.decorAt().find((i) => i[0] === 'table'); __mk.goto(x - 1.1, z, Math.PI / 2); });
    await p.waitForFunction(() => [__mk.action(), ...(__mk.choices() || [])].some((c) => c && c.startsWith('🍽️')), null, { timeout: 8000 });
    await p.evaluate(() => { const c = __mk.choices(); if (c) __mk.pick(c.findIndex((l) => l.startsWith('🍽️'))); else document.getElementById('action-btn').click(); });
    await p.waitForSelector('.fridge-panel:not([hidden]) button.chip', { timeout: 8000 });
    await p.click('.fridge-panel:not([hidden]) button.chip');
  };
  const guestBag = await g.evaluate(() => localStorage.getItem('mk.bag'));
  await atTable(h);
  await h.waitForFunction(() => __mk.tableFood() === 1, null, { timeout: 8000 });
  await g.waitForFunction(() => __mk.tableFood() === 1, null, { timeout: 8000 });
  await atTable(g);
  await h.waitForFunction(() => __mk.tableFood() === 0, null, { timeout: 8000 });
  await g.waitForFunction(() => __mk.tableFood() === 0, null, { timeout: 8000 });
  if (await g.evaluate(() => localStorage.getItem('mk.bag')) !== guestBag) throw new Error('the guest\'s bag changed');
  if (await h.evaluate(() => JSON.parse(localStorage.getItem('mk.table') || '[]').length + JSON.parse(localStorage.getItem('mk.bag')).items.length)) throw new Error('the coffee is still the host\'s');
  await h.evaluate(() => { __mk.goto(0, 2, 0); }); await g.evaluate(() => { __mk.goto(0.5, 2, 0); });

  step = 'host carries a piece straight from the room (no Decorate)';
  // Standing by a piece: "Carry" and "Remove" are on the action list
  // (game/decor.js pieceActs); a guest by the same piece gets neither.
  const by = (p, id) => p.evaluate((k) => { const [, x, z] = __mk.decorAt().find((i) => i[0] === k); __mk.goto(x + 0.9, z, -Math.PI / 2); return [x, z]; }, id);
  const choices = (p) => p.evaluate(() => __mk.choices() || [__mk.action()]);
  const plantAt = await by(h, 'plant');
  await h.waitForFunction(() => (__mk.choices() || []).some((c) => c.startsWith('✋')), null, { timeout: 5000 });
  await by(g, 'plant');
  await g.waitForTimeout(800);
  if ((await choices(g)).some((c) => c && /^(✋|🗑️)/.test(c))) throw new Error('a guest can move furniture: ' + (await choices(g)));
  const pick = (p, mark) => p.evaluate((m) => { const i = (__mk.choices() || []).findIndex((c) => c.startsWith(m)); if (i < 0) throw new Error('no ' + m + ' in ' + __mk.choices()); __mk.pick(i); }, mark);
  await pick(h, '✋');
  if (!(await h.evaluate(() => __mk.decorAt().some((i) => i[0] === 'plant' && i[3])))) throw new Error('not carrying the plant');
  if (await h.isVisible('#decor-bar')) throw new Error('the catalogue opened while carrying');
  step = 'carried piece: squares on the floor, green where it fits, red over the sofa';
  await h.waitForFunction(() => __mk.carrySpot().footprint, null, { timeout: 10000 });
  if (!(await h.evaluate(() => __mk.carrySpot().grid))) throw new Error('no floor squares while carrying');
  // (It keeps the side of me it was picked up on, 0.85 m away: its half plus a step. Turning doesn't move it, Yozi 2026-12-06.)
  const side = await h.evaluate(() => { const [mx, mz] = __mk.me(), p = __mk.decorAt().find((i) => i[0] === 'plant'), dx = p[1] - mx, dz = p[2] - mz; return Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) * 0.85, 0] : [0, Math.sign(dz) * 0.85]; });
  const carryTo = (x, z) => h.evaluate(([x, z, ox, oz]) => __mk.goto(x - ox, z - oz, __mk.me()[2] + 1), [x, z, ...side]); // (turned a little each time, too)
  await carryTo(...(await h.evaluate(() => __mk.decorAt().find((i) => i[0] === 'sofa').slice(1, 3))));
  await h.waitForFunction(() => __mk.carrySpot().footprint === 'red', null, { timeout: 10000 });
  if (shotDir) { await h.evaluate(() => __mk.cam({ dist: 6, pitch: 0.9, yaw: __mk.camYaw() + 0.9 })); await h.waitForTimeout(600); await h.screenshot({ path: shotDir + '/carry-red.png' }); }
  step = 'carried piece goes right up against a wall, green';
  const [rw, rd] = await h.evaluate(() => __mk.roomSize());
  await carryTo(rw / 2 + 0.25, 0); // into the east wall
  await h.waitForFunction(() => { const [w] = __mk.roomSize(), p = __mk.decorAt().find((i) => i[0] === 'plant'); return Math.abs(p[1] - (w / 2 - 0.28)) < 0.02 && __mk.carrySpot().footprint === 'green'; }, null, { timeout: 10000 })
    .catch(async () => { throw new Error('not flush with the wall: ' + JSON.stringify(await h.evaluate(() => [__mk.roomSize(), __mk.decorAt().find((i) => i[0] === 'plant'), __mk.carrySpot()]))); });
  step = 'flush with the door wall too, but not in front of the door';
  await carryTo(rw / 2 - 1, rd / 2 + 0.25); // into the door wall, away from the door
  await h.waitForFunction(() => { const [, d] = __mk.roomSize(), p = __mk.decorAt().find((i) => i[0] === 'plant'); return Math.abs(p[2] - (d / 2 - 0.28)) < 0.02 && __mk.carrySpot().footprint === 'green'; }, null, { timeout: 10000 })
    .catch(async () => { throw new Error('not flush with the door wall: ' + JSON.stringify(await h.evaluate(() => [__mk.roomSize(), __mk.decorAt().find((i) => i[0] === 'plant')]))); });
  await carryTo(0, rd / 2 + 0.25); // at the door
  await h.waitForFunction(() => { const [, d] = __mk.roomSize(), p = __mk.decorAt().find((i) => i[0] === 'plant'); return p[2] < d / 2 - 1.6; }, null, { timeout: 10000 })
    .catch(async () => { throw new Error('in front of the door: ' + JSON.stringify(await h.evaluate(() => __mk.decorAt().find((i) => i[0] === 'plant')))); });
  await carryTo(plantAt[0] + 0.05, plantAt[1] + 1.2);
  await h.waitForFunction(() => __mk.action()?.startsWith('📍'), null, { timeout: 5000 });
  await h.waitForFunction(() => __mk.carrySpot().footprint === 'green', null, { timeout: 10000 });
  if (shotDir) { await h.evaluate(() => __mk.cam({ dist: 6, pitch: 0.9, yaw: __mk.camYaw() + 0.9 })); await h.waitForTimeout(600); await h.screenshot({ path: shotDir + '/carry-green.png' }); }
  await h.evaluate(() => __mk.act());
  const moved = await h.evaluate(() => __mk.decorAt().find((i) => i[0] === 'plant'));
  if (moved[3] || Math.hypot(moved[1] - plantAt[0], moved[2] - plantAt[1]) < 0.5) throw new Error('plant not put down somewhere new: ' + moved + ' was ' + plantAt);
  if (await h.isVisible('#piece-bar')) throw new Error('piece bar still open after putting down');
  if (Object.values(await h.evaluate(() => __mk.carrySpot())).some(Boolean)) throw new Error('squares or footprint left after putting down');
  // (Yozi 2026-12-05: a carried piece goes one floor square at a time, its edge on the floor's lines; against a wall it stands 3 cm clear.)
  const room = await h.evaluate(() => __mk.roomSize());
  if ([[moved[1], room[0]], [moved[2], room[1]]].some(([v, len]) => { const e = (v - 0.25 + len / 2) * 2; return Math.abs(e - Math.round(e)) > 0.07; })) throw new Error('its edge is not on the floor squares: ' + moved);
  if (shotDir) await h.screenshot({ path: shotDir + '/piece-moved.png' });

  step = 'host removes a piece from the room, the guest sees it';
  await by(h, 'plant');
  await h.waitForFunction(() => (__mk.choices() || []).some((c) => c.startsWith('🗑️')), null, { timeout: 5000 });
  if (shotDir) { await h.evaluate(() => __mk.act()); await h.waitForTimeout(300); await h.screenshot({ path: shotDir + '/piece-choices.png' }); }
  await pick(h, '🗑️');
  if (await h.evaluate(() => __mk.decorAt().some((i) => i[0] === 'plant'))) throw new Error('plant not removed');
  await g.waitForFunction((n) => __mk.decor() === n, pieces - 1, { timeout: 10000 });
  const tap = (p, sel) => p.evaluate((q) => document.querySelector(q).click(), sel); // (the pinned notice can sit over the Decorate button)

  step = 'host closes the home: the guest goes out';
  await tap(h, '#visit-row [data-visit="none"]');
  await g.waitForFunction(() => !__mk.homeVisit().guest, null, { timeout: 15000 });
  if (!(await h.evaluate(() => __mk.solo()))) throw new Error('host not alone after closing');

  step = 'host opens again, guest back in, host leaves: guest goes out';
  await tap(h, '#visit-row [data-visit="all"]');
  await h.waitForFunction(() => __mk.homeVisit().hosting, null, { timeout: 30000 });
  await g.evaluate(() => __mk.openHomes());
  await g.waitForSelector('#visit-panel .visit-list button', { timeout: 10000 });
  await g.click('#visit-panel .visit-list button');
  await g.waitForFunction((id) => __mk.homeVisit().guest === id, hostId, { timeout: 30000 });
  await g.waitForFunction(() => __mk.near() === 1, null, { timeout: 20000 });
  await h.evaluate(() => __mk.leave());
  await g.waitForFunction(() => !__mk.homeVisit().guest, null, { timeout: 15000 });
  ok = true;
  console.log('home visits ok');
} catch (e) {
  console.error('FAILED at', step, '-', e.message);
  console.error(logs.slice(-30).join('\n'));
  console.error(rtLog.slice(-30).join('\n'));
} finally {
  if (errors.length) { console.error(errors.join('\n')); ok = false; }
  console.log(summary());
  for (const b of browsers) await b.close();
  process.exit(ok ? 0 : 1);
}
