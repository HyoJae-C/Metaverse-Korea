import test from 'node:test';
import assert from 'node:assert/strict';
import { Bag, BASE_CAP, MAX_CAP, BAG_KEY, STACK_MAX, stackKey } from '../src/core/bag.js';

const mem = (init = {}) => {
  const d = { ...init };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
};

test('starts empty with 25 slots', () => {
  const b = new Bag(mem());
  assert.equal(b.cap, BASE_CAP);
  assert.equal(b.size, 0);
});

test('holds books, drinks and one umbrella, and saves', () => {
  const s = mem();
  const b = new Bag(s, { isBook: (id) => id === 'hangul' });
  assert.ok(b.add({ kind: 'book', book: 'hangul' }));
  assert.ok(!b.add({ kind: 'book', book: 'nope' }));
  assert.ok(b.add({ kind: 'coffee', sips: 3, name: 'Latte' }));
  assert.ok(b.add({ kind: 'umbrella' }));
  assert.ok(!b.add({ kind: 'umbrella' }), 'one umbrella is enough');
  assert.ok(b.add({ kind: 'umbrella', u: 'rainbow' }), 'a patterned one besides');
  assert.ok(!b.add({ kind: 'umbrella', u: 'rainbow' }), 'one of each');
  assert.ok(b.add({ kind: 'umbrella', u: 'xmas' }), 'the Christmas one (Find Santa reward)');
  assert.deepEqual(b.take(b.items.length - 1), { kind: 'umbrella', u: 'xmas' });
  assert.deepEqual(b.take(b.items.length - 1), { kind: 'umbrella', u: 'rainbow' });
  assert.ok(b.add({ kind: 'umbrella', u: 'nope' }) === false, 'an unknown pattern is the plain one, already there');
  assert.ok(!b.add({ kind: 'rod' }));
  const again = new Bag(s, { isBook: (id) => id === 'hangul' });
  assert.deepEqual(again.list(), b.list());
  assert.ok(again.has('umbrella'));
});

test('full at 20, and expand adds room up to the max', () => {
  const b = new Bag(mem());
  for (let i = 0; i < BASE_CAP; i++) assert.ok(b.add({ kind: 'coffee', sips: 1, name: 'C' + i }));
  assert.ok(b.full);
  assert.ok(!b.add({ kind: 'coffee', sips: 1, name: 'New' }));
  assert.equal(b.expand(10), BASE_CAP + 10);
  assert.ok(b.add({ kind: 'coffee', sips: 1, name: 'New' }));
  assert.equal(b.expand(1000), MAX_CAP);
});

test('take and swap', () => {
  const b = new Bag(mem());
  b.add({ kind: 'coffee', sips: 2, name: 'A' });
  b.add({ kind: 'umbrella' });
  assert.deepEqual(b.swap(0, { kind: 'coffee', sips: 5, name: 'B' }), { kind: 'coffee', sips: 2, name: 'A' });
  assert.equal(b.list()[0].name, 'B');
  assert.deepEqual(b.take(1), { kind: 'umbrella' });
  assert.equal(b.take(5), null);
  assert.equal(b.size, 1);
});

test('a broken save gives an empty bag', () => {
  for (const v of ['nope', 'null', '[]', '{"cap":"x","items":{}}', '{"cap":5,"items":[null,1,{"kind":"coffee","sips":0}]}']) {
    const b = new Bag(mem({ [BAG_KEY]: v }));
    assert.equal(b.size, 0, v);
    assert.equal(b.cap, BASE_CAP, v);
  }
});

test('a Han River ramen bowl stays a ramen bowl in the bag', () => {
  const b = new Bag(mem());
  assert.equal(b.add({ kind: 'food', sips: 3, name: 'Ramen', ramen: true }), true);
  assert.equal(b.list()[0].ramen, true);
  b.add({ kind: 'food', sips: 3, name: 'Box', ramen: true, extra: 1 });
  assert.equal(b.add({ kind: 'coffee', sips: 2, ramen: true }), true);
  assert.equal(b.list()[2].ramen, undefined);
});

test('one library book at a time: a second is refused, removeKind returns them, old piles shrink to one', () => {
  const s = mem();
  const b = new Bag(s);
  assert.ok(b.add({ kind: 'book', book: 'hangul' }));
  assert.ok(!b.add({ kind: 'book', book: 'idioms' }), 'only one book out');
  assert.ok(b.add({ kind: 'coffee', sips: 2, name: 'Latte' }));
  assert.equal(b.removeKind('book'), 1);
  assert.ok(!b.has('book'));
  assert.equal(b.size, 1);
  const pile = mem({ [BAG_KEY]: JSON.stringify({ items: [{ kind: 'book', book: 'a' }, { kind: 'umbrella' }, { kind: 'book', book: 'b' }, { kind: 'book', book: 'c' }] }) });
  assert.deepEqual(new Bag(pile).list(), [{ kind: 'book', book: 'a' }, { kind: 'umbrella' }]);
});

test('dishes go in their own food bag, one slot per kind', async () => {
  const { DISH_CAP, STACK_MAX } = await import('../src/core/bag.js');
  const m = new Map(), s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const b = new Bag(s);
  for (let i = 0; i < b.cap; i++) assert.ok(b.add({ kind: 'umbrella' }) || b.add({ kind: 'gift', name: 'x' + i, icon: '🛍️' }));
  assert.ok(b.full);
  const kimbap = { kind: 'gift', name: 'Kimbap', icon: '🍙', g: 'kimbap', q: 90 };
  assert.ok(b.add(kimbap), 'a dish still fits with the slots full');
  assert.ok(b.add({ ...kimbap, q: 40 }), 'another medal goes in the same slot');
  assert.equal(b.size, b.cap);
  assert.equal(b.dishes, 2);
  assert.equal(b.dishCounts().size, 1);
  assert.deepEqual(b.slotsFor(kimbap), { n: 1, cap: DISH_CAP });
  assert.equal(b.add({ kind: 'gift', name: 'y', icon: '🛍️' }), false);
  for (let i = 2; i < STACK_MAX; i++) assert.ok(b.add(kimbap));
  assert.equal(b.add(kimbap), false, 'a slot holds STACK_MAX');
  assert.ok(b.add({ kind: 'gift', name: 'Japchae', icon: '🍝', g: 'japchae', q: 90 }), 'a new kind still fits');
  assert.equal(b.dishCounts().size, 2);
  // swapping a thing into a dish's place needs a free slot
  const di = b.list().findIndex((e) => e.g === 'kimbap');
  assert.equal(b.swap(di, { kind: 'gift', name: 'z', icon: '🛍️' }), null);
  // a full stack can swap one dish of its kind for another
  assert.ok(b.swap(di, { ...kimbap, q: 99 }));
  assert.equal(b.dishes, STACK_MAX + 1);
  // saved and loaded back whole
  const again = new Bag(s);
  assert.equal(again.size, again.cap);
  assert.equal(again.dishes, STACK_MAX + 1);
});

test('the food bag fits DISH_CAP kinds', async () => {
  const { DISH_CAP } = await import('../src/core/bag.js');
  const { RECIPES } = await import('../src/core/recipe-book.js');
  const b = new Bag(null);
  const ids = RECIPES.flatMap((r) => r.variants || [r.id]).filter((id) => id !== 'kimchi');
  assert.ok(ids.length + 1 <= DISH_CAP, 'every dish in the recipe book has a slot');
  for (const g of ids) assert.ok(b.add({ kind: 'gift', name: g, icon: '🍽️', g, q: 50 }), g);
  assert.equal(b.dishCounts().size, ids.length);
});

test('an upgraded dish has its own slot in the food bag', async () => {
  const { dishSlot } = await import('../src/core/bag.js');
  const b = new Bag(mem());
  const kb = (lv) => ({ kind: 'gift', sips: 1, name: 'Kimbap', icon: '🍙', g: 'kimbap', q: 50, ...(lv ? { lv } : {}) });
  b.add(kb(0)); b.add(kb(0)); b.add(kb(12)); b.add(kb(12)); b.add(kb(5));
  assert.equal(b.dishCounts().size, 3);
  assert.equal(dishSlot(kb(12)), 'kimbap+12');
  assert.equal(dishSlot(kb(0)), 'kimbap');
});

// Yozi 2026-12-09: three picnic mats took three slots.
test('things that are the same share one slot', () => {
  const b = new Bag(mem());
  const mat = { kind: 'gift', sips: 1, name: 'Picnic mat', icon: '🧺', g: 'mat' };
  for (let i = 0; i < 3; i++) assert.ok(b.add(mat));
  b.add({ kind: 'coffee', sips: 3, name: 'Latte' });
  b.add({ kind: 'coffee', sips: 1, name: 'Latte' }); // (sips left differ: still the same drink)
  b.add({ kind: 'duckmold' });
  b.add({ kind: 'duckmold' }); // (one of a kind: each its own slot, like a wrapped gift or a photo)
  assert.equal(b.list().length, 7);
  assert.equal(b.size, 4);
  assert.equal(stackKey({ kind: 'umbrella' }), null);
  assert.notEqual(stackKey({ kind: 'gift', name: 'Frisbee', icon: '🥏', g: 'frisbee', q: 0 }), stackKey({ kind: 'gift', name: 'Frisbee', icon: '🥏', g: 'frisbee', q: 1 }), 'frisbees of another colour');
});

test('a full bag still takes one more of something it has, up to the stack size', () => {
  const b = new Bag(mem());
  for (let i = 0; i < BASE_CAP; i++) b.add({ kind: 'coffee', sips: 1, name: 'C' + i });
  assert.ok(b.full);
  assert.ok(!b.fullFor({ kind: 'coffee', sips: 2, name: 'C0' }));
  assert.ok(b.fullFor({ kind: 'coffee', sips: 2, name: 'Other' }));
  for (let i = 1; i < STACK_MAX; i++) assert.ok(b.add({ kind: 'coffee', sips: 1, name: 'C0' }));
  assert.ok(!b.add({ kind: 'coffee', sips: 1, name: 'C0' }), 'a slot holds STACK_MAX');
});

test('swapping one out of a stack frees no slot', () => {
  const b = new Bag(mem());
  b.add({ kind: 'coffee', sips: 1, name: 'A' });
  b.add({ kind: 'coffee', sips: 1, name: 'A' });
  for (let i = 1; i < BASE_CAP; i++) b.add({ kind: 'coffee', sips: 1, name: 'C' + i });
  assert.ok(b.full);
  assert.equal(b.swap(0, { kind: 'umbrella' }), null, 'no room for the umbrella');
  assert.equal(b.list().length, BASE_CAP + 1);
  assert.deepEqual(b.swap(0, { kind: 'coffee', sips: 4, name: 'C1' }), { kind: 'coffee', sips: 1, name: 'A' });
});

test('an old save with the same thing in many slots loads them into one', () => {
  const items = [...Array(25)].map(() => ({ kind: 'gift', sips: 1, name: 'Picnic mat', icon: '🧺', g: 'mat' }));
  const b = new Bag(mem({ [BAG_KEY]: JSON.stringify({ items }) }));
  assert.equal(b.list().length, 25);
  assert.equal(b.size, 1);
});

test('market produce: counted by kind and handed over a few at a time (a Seoul Outing errand)', () => {
  const b = new Bag(mem());
  for (let i = 0; i < 6; i++) b.add({ kind: 'gift', name: 'Carrot', icon: '🥕', g: 'carrot' });
  b.add({ kind: 'gift', name: 'Korean radish (mu)', icon: '🥬', g: 'radish' });
  b.add({ kind: 'gift', name: 'Soy candle', icon: '🕯️' });
  assert.equal(b.countGifts('carrot'), 6);
  assert.equal(b.countGifts('radish'), 1);
  assert.equal(b.takeGifts('carrot', 5), 5);
  assert.equal(b.countGifts('carrot'), 1);
  assert.equal(b.takeGifts('radish', 3), 1, 'no more than there is');
  assert.equal(b.items.length, 2, 'the candle and one carrot stay');
});
