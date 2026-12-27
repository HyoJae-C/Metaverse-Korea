import test from 'node:test';
import assert from 'node:assert/strict';
import { barMarks, createCamZoom, fromBar, STREET_DIST, STREET_FAR, STREET_NEAR, toBar } from '../src/core/cam-zoom.js';
import { distAt } from '../src/game/zoom-bar.js';

const street = { near: STREET_NEAR, far: STREET_FAR, base: STREET_DIST };

test('the bar goes from nearest at the top to furthest at the bottom, and back to the same distance', () => {
  assert.equal(fromBar(0, street), STREET_NEAR);
  assert.ok(Math.abs(fromBar(1, street) - STREET_FAR) < 1e-9);
  for (const d of [3, 5.2, 9, 20]) assert.ok(Math.abs(fromBar(toBar(d, street), street) - d) < 1e-9);
  assert.equal(toBar(90, street), 1); // (further than the bar goes: at its end)
});

test('one mark is 1x, and all of them are on the bar', () => {
  for (const r of [street, { near: 4, far: 9, base: 9 }, { near: 4, far: 6.5, base: 6.5 }]) {
    const m = barMarks(r);
    assert.equal(m.filter((x) => x.base).length, 1);
    assert.ok(m.length >= 2 && m.every((x) => x.at >= 0 && x.at <= 1));
  }
});

test('the handle settles on 1x close by, and nowhere else', () => {
  const at = toBar(STREET_DIST, street);
  assert.equal(distAt(at + 0.03, street), STREET_DIST);
  assert.notEqual(distAt(at + 0.1, street), STREET_DIST);
});

test('a ride may step back; the street has the player\'s distance again after it', () => {
  const cam = { dist: 5.2 }, z = createCamZoom(cam);
  const step = (o) => z.update({ onStreet: true, plain: true, zoomed: false, ...o });
  step();
  cam.dist = 7; step({ zoomed: true }); // the player's choice
  cam.dist = 16; step({ plain: false }); // the helicopter
  step();
  assert.equal(cam.dist, 7);
  cam.dist = 9; step({ onStreet: false, zoomed: true }); // zooming in a room is not the street's
  cam.dist = 16; step({ plain: false }); step();
  assert.equal(cam.dist, 7);
});
