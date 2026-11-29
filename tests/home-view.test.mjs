// The view from the home's windows (core/home-view.js): real directions from
// the Modumodu Foret towers, and nothing of it in the first download.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FORET_SITE, FORET_VIEW, PANES } from '../src/core/home-view.js';
import { viewPixel } from '../src/core/sky-deck.js';

const bearing = ([x, y]) => (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
const inPane = (b) => PANES.findIndex((p) => b >= p.from && b <= p.to);

test('the Han runs south of the towers, Seoul Forest lies to the west', () => {
  // (Really: the river bank is about 600 m south of Acro Seoul Forest, and
  // Seongsu Bridge crosses just south-west of it.)
  const near = FORET_SITE.river.reduce((a, p) => (Math.hypot(...p) < Math.hypot(...a) ? p : a));
  assert.ok(near[1] < 0, 'the nearest reach of the river is to the south');
  assert.ok(Math.hypot(...near) > 300 && Math.hypot(...near) < 1500, `river ${Math.hypot(...near) | 0} m away`);
  const [forest] = FORET_SITE.parks[0];
  assert.ok(bearing(forest) > 225 && bearing(forest) < 290, `forest at ${bearing(forest) | 0}°`);
  assert.ok(Math.hypot(...forest) < 800);
});

test('Namsan is 4.9 km to the west, a little north, with its tower on top', () => {
  const namsan = FORET_SITE.parks[1][0];
  assert.ok(Math.abs(bearing(namsan) - FORET_VIEW.namsan) < 2, `Namsan at ${bearing(namsan).toFixed(1)}°`);
  assert.ok(Math.abs(Math.hypot(...namsan) - 4940) < 150);
  assert.ok(FORET_SITE.marks.some((m) => m.red && Math.abs(m.b - FORET_VIEW.namsan) < 1));
});

test('the left window has the river and Gangnam, the right one the forest and Namsan', () => {
  assert.equal(inPane(FORET_VIEW.river), 0);
  assert.equal(inPane(200), 0); // Gangnam's towers
  assert.equal(inPane(FORET_VIEW.forest), 1);
  assert.equal(inPane(FORET_VIEW.namsan - 0.5), 1);
  for (const p of PANES) assert.equal(p.to - p.from, PANES[0].to - PANES[0].from, 'both windows the same width of view');
});

test('viewPixel: bearing 0 in the middle of the painting, the horizon between top and bottom', () => {
  const px = viewPixel(4096);
  assert.equal(px.col(0), 2048);
  assert.ok(px.col(190) < px.col(200));
  assert.ok(px.row(5) < px.row(0) && px.row(0) < px.row(-20));
  assert.ok(px.row(0) > 0 && px.row(0) < 512);
});

test('the view loads with the room, not in the first download', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const boot = readFileSync(new URL('../src/boot.js', import.meta.url), 'utf8');
  assert.ok(!/home-view/.test(main) && !/home-view/.test(boot));
  const loader = readFileSync(new URL('../src/game/interior-loader.js', import.meta.url), 'utf8');
  assert.match(loader, /import\('\.\.\/core\/interior\.js'\)/);
});
