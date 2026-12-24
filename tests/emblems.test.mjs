import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMBLEMS, NAME_COLORS, TIERS, EmblemCollection, priceOf } from '../src/core/emblems.js';
import { sanitizeLook } from '../src/data/appearance.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const walletOf = (coins) => ({ coins, spend(n) { if (n > this.coins) return false; this.coins -= n; return true; } });

test('20 emblems in three tiers, unique ids', () => {
  assert.equal(EMBLEMS.length, 20);
  for (const tier of Object.keys(TIERS)) assert.ok(EMBLEMS.some((e) => e.tier === tier) && NAME_COLORS.some((c) => c.tier === tier), tier);
  assert.equal(new Set(EMBLEMS.map((e) => e.id)).size, 20);
  assert.equal(new Set(NAME_COLORS.map((e) => e.id)).size, NAME_COLORS.length);
  assert.ok(TIERS.basic.price < TIERS.fancy.price && TIERS.fancy.price < TIERS.dazzling.price);
});

test('buying spends money once and is remembered; emblems are no longer sold', () => {
  const st = memory();
  const w = walletOf(250000);
  const c = new EmblemCollection(st);
  assert.equal(c.buy('emblem', 'crown', w), 'poor'); // (Yozi 2026-12-24: the level's mark took their place)
  assert.equal(w.coins, 250000);
  assert.equal(c.buy('color', 'gold', w), 'bought');
  assert.equal(w.coins, 250000 - priceOf(NAME_COLORS.find((e) => e.id === 'gold')));
  assert.equal(c.buy('color', 'gold', w), 'owned');
  assert.equal(c.buy('color', 'rainbow', w), 'poor');
  const again = new EmblemCollection(st);
  assert.ok(again.has('color', 'gold') && !again.has('color', 'rainbow') && !again.has('emblem', 'crown'));
});

test('looks keep valid emblem and name colour only', () => {
  assert.equal(sanitizeLook({ emblem: 'heart', nameColor: 'gold' }).emblem, 'heart');
  assert.equal(sanitizeLook({ emblem: 'heart', nameColor: 'gold' }).nameColor, 'gold');
  const bad = sanitizeLook({ emblem: '<img>', nameColor: 'url(x)' });
  assert.equal(bad.emblem, undefined);
  assert.equal(bad.nameColor, undefined);
});

test('the Angler emblem is no longer sold, but still shows for anyone who has it', () => {
  const fish = EMBLEMS.find((e) => e.id === 'fish');
  assert.equal(fish.retired, true);
  assert.equal(EMBLEMS.filter((e) => e.retired).length, 1);
});
