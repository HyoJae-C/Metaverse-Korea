import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOUR_STEPS, tourSeen, visibleSteps, runButtonTour } from '../src/game/button-tour.js';
import { STRINGS } from '../src/i18n/strings.js';

const store = (v) => ({ m: new Map(v ? [['mk.tour', v]] : []), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, x) { this.m.set(k, x); } });

test('three buttons, map then ride then bag, each with its words in every language', () => {
  assert.deepEqual(TOUR_STEPS.map((s) => s.btn), ['map-btn', 'bike-btn', 'bag-btn']);
  const keys = ['next', 'done', 'skip', ...TOUR_STEPS.flatMap((s) => [s.k, s.k + 'Body'])].map((k) => 'tour.' + k);
  for (const [lang, strings] of Object.entries(STRINGS)) for (const k of keys) assert.ok(strings[k], `${k} in ${lang}`);
});

test('shown once: a device that saw it, or a button that is hidden, is skipped', async () => {
  assert.equal(tourSeen(store('1')), true);
  assert.equal(tourSeen(store()), false);
  assert.equal(await runButtonTour({ t: (k) => k, storage: store('1') }), false);
  const box = (w) => ({ hidden: false, getBoundingClientRect: () => ({ width: w, height: w }) });
  const els = { 'map-btn': box(40), 'bike-btn': { hidden: true }, 'bag-btn': box(0) };
  assert.deepEqual(visibleSteps(TOUR_STEPS, (id) => els[id]).map((s) => s.k), ['map']);
});

test('the guide waits for the tour, which loads only at the high five', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /^import .*button-tour/m, 'not in the first download');
  assert.match(main, /import\('\.\/game\/button-tour\.js'\)[\s\S]{0,120}\.then\(next\)/);
});
