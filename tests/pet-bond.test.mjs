// How close a pet is to its owner, and the tricks it learns (core/pet-bond.js,
// game/pet-bond.js, game/home-pets.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ITEMS } from '../src/core/inventory.js';
import { BOND_STEPS, BOND_DAY_MAX, TRICKS, bondLevel, bondNext, tricksOf, bondLabel, isTrick, nameToCall, parrotSays, greetKey, BOND_GREET } from '../src/core/pet-bond.js';
import { createPetBond } from '../src/game/pet-bond.js';
import { homePets } from '../src/game/home-pets.js';
import { trickMsg, parseVisitMsg } from '../src/game/home-visits.js';
import { STRINGS } from '../src/i18n/strings.js';

const dog = Object.keys(ITEMS).find((id) => ITEMS[id].pet?.kind === 'dog');
const cat = Object.keys(ITEMS).find((id) => ITEMS[id].pet?.kind === 'cat');

test('the first trick takes at least three days of full care, never one', () => {
  assert.ok(BOND_STEPS[0] / BOND_DAY_MAX >= 3 && BOND_STEPS[0] / BOND_DAY_MAX <= 7, 'Yozi: 3 to 7 days');
  assert.deepEqual([...BOND_STEPS].sort((a, b) => a - b), BOND_STEPS);
  assert.deepEqual(BOND_STEPS, [100, 250, 500, 750, 1000], 'Yozi 2026-12-02');
  for (const k of ['dog', 'cat']) assert.equal(TRICKS[k].length, BOND_STEPS.length - 1, 'the last step is the welcome home');
  assert.equal(bondLevel(99), 0); assert.equal(bondLevel(100), 1); assert.equal(bondLevel(9999), 5);
  assert.equal(bondNext(0), 100); assert.equal(bondNext(750), 1000); assert.equal(bondNext(1000), null);
  assert.equal(tricksOf('dog', 9999).length, 4);
  assert.equal(greetKey('dog', 999), ''); assert.equal(greetKey('dog', BOND_GREET), 'pet.greetDog'); assert.equal(greetKey('cat', 1200), 'pet.greetCat'); assert.equal(greetKey('bird', 1200), '');
  assert.deepEqual(tricksOf('dog', 99), []);
  assert.deepEqual(tricksOf('dog', 249), ['sit']); assert.deepEqual(tricksOf('dog', 250), ['sit', 'paw']);
  assert.deepEqual(tricksOf('hamster', 999), []);
  assert.deepEqual(tricksOf('bird', 100), ['dance']);
  assert.equal(bondLabel(37), '♥ 37/100'); assert.equal(bondLabel(712), '♥ 712/750'); assert.equal(bondLabel(1012), '♥ 1012');
  assert.ok(isTrick('cat', 'roll') && !isTrick('dog', 'roll') && !isTrick('cat', 'constructor'));
});

test('every trick has its name in every language', () => {
  for (const [lang, s] of Object.entries(STRINGS)) {
    for (const name of Object.values(TRICKS).flat()) assert.ok(s['trick.' + name], `${lang} trick.${name}`);
    for (const k of ['pet.bondUp', 'pet.bondFull', 'pet.learned', 'parrot.hello', 'pet.greets', 'pet.greetDog', 'pet.greetCat']) assert.ok(s[k], `${lang} ${k}`);
  }
});

function bondGame(server) {
  const toasts = [], calls = [];
  const game = {
    cloud: { call: async (fn, args) => { calls.push([fn, args]); return server(fn, args); } },
    shop: { toast: (s) => toasts.push(s) },
    t: (k, v) => k + (v ? ':' + JSON.stringify(v) : ''),
    petName: () => 'Bori', kindOf: (id) => ITEMS[id].pet.kind,
  };
  return { bond: createPetBond(game), toasts, calls };
}

test('the server keeps the points: the game only says what happened', async () => {
  let pts = 98;
  const { bond, toasts, calls } = bondGame((fn) => (fn === 'pet_bonds' ? { data: [{ pet: dog, pts, today: 4 }] } : { data: { pts: (pts += 2), today: 6, added: 2 } }));
  await bond.add(dog, 'poop');
  assert.deepEqual(calls.map((c) => c[0]), ['pet_bonds', 'pet_bond_add']);
  assert.deepEqual(calls[1][1], { p_pet: dog, p_kind: 'poop' }, 'no points in what is sent');
  assert.equal(bond.pts(dog), 100);
  assert.deepEqual(bond.tricks(dog), ['sit']);
  assert.match(toasts[0], /^pet\.learned/, 'the step it crossed is the news');
  await bond.add(dog, 'poop'); // too soon: not even asked
  assert.equal(calls.length, 2);
  await bond.add(dog, 'cheat');
  assert.equal(calls.length, 2);
});

test('no account, no table: nothing counts and nothing is made up', async () => {
  const { bond, toasts } = bondGame(() => ({ error: 'nope' }));
  await bond.add(cat, 'pat');
  assert.equal(bond.pts(cat), 0);
  assert.deepEqual(toasts, []);
});

test('the day\'s points are in: a pat says so and the server is left alone', async () => {
  const { bond, toasts, calls } = bondGame((fn) => (fn === 'pet_bonds' ? { data: [{ pet: cat, pts: 60, today: BOND_DAY_MAX }] } : { data: null }));
  await bond.add(cat, 'pat');
  assert.equal(calls.length, 1);
  assert.match(toasts[0], /^pet\.bondFull/);
});

test('only the tricks it knows are offered, beside my own pet', async () => {
  const sent = [];
  const { bond } = bondGame((fn) => (fn === 'pet_bonds' ? { data: [{ pet: dog, pts: 250, today: 0 }] } : { data: null }));
  await bond.load();
  assert.deepEqual(bond.homeActs({ mine: dog, kind: 'dog' }).map((a) => a.label), ['🎓 trick.sit', '🎓 trick.paw']);
  assert.deepEqual(bond.homeActs({ mine: dog, kind: 'dog', den: {} }), [], 'not while it is in its house');
  assert.deepEqual(bond.homeActs({ kind: 'dog' }), [], 'not somebody else\'s');
  assert.deepEqual(bond.homeActs({ mine: bird, kind: 'bird', den: { phase: 'stay' } }), [], 'a parrot that knows none yet');
  assert.ok(sent.length === 0);
});

test('my pet\'s pat and tricks sit behind one button (Yozi 2026-12-07)', async () => {
  const { bond } = bondGame((fn) => (fn === 'pet_bonds' ? { data: [{ pet: dog, pts: 250, today: 0 }] } : { data: null }));
  await bond.load();
  const pat = { key: 'pet:Bori', label: '🐾 pat', run: () => {} };
  const m = bond.homeMenu({ mine: dog, kind: 'dog' }, pat, 'Bori');
  assert.deepEqual(m.sub.map((a) => a.label), ['🐾 pat', '🎓 trick.sit', '🎓 trick.paw']);
  assert.ok(m.label.startsWith('🐾 Bori') && m.label.endsWith('▸') && m.gid);
  assert.equal(bond.homeMenu({ mine: dog, kind: 'dog', den: {} }, pat, 'Bori'), null, 'in its house: just the pat button');
  assert.equal(bond.homeMenu({ mine: dog, kind: 'dog', trick: {} }, pat, 'Bori'), null, 'mid-trick');
});

test('a trick plays and ends with the pet back on the floor; a wrong one is refused', () => {
  const scene = new THREE.Scene();
  const game = { inventory: { has: (id) => id === dog || id === cat }, interior: { room: { w: 8, d: 10 }, collision: { blocked: () => false } } };
  const pets = homePets(game, { scene });
  const d = pets.list.find((p) => p.kind === 'dog'), c = pets.list.find((p) => p.kind === 'cat');
  const who = () => ({ x: 1, y: 0, z: 1, ry: 0 });
  assert.equal(pets.trick(d, 'roll', who), false, 'a dog doesn\'t know a cat\'s trick');
  for (const [p, names] of [[d, TRICKS.dog], [c, TRICKS.cat]]) for (const name of names) {
    assert.equal(pets.trick(p, name, who), true, name);
    assert.equal(pets.trick(p, name, who), false, 'one at a time');
    let top = 0;
    for (let i = 0; i < 400 && p.trick; i++) { pets.update(0.05, { x: 1, z: 1 }); top = Math.max(top, p.root.position.y); }
    assert.equal(p.trick, null, name + ' ends');
    assert.equal(p.root.position.y, 0, name + ' lands');
    assert.ok(Number.isFinite(p.root.position.x + p.root.position.z + p.root.rotation.y));
    if (name === 'shoulder') assert.ok(top > 0.9, 'up on the shoulder');
  }
});

test('a cat rolls over above the floor, never through it', () => {
  const game = { inventory: { has: (id) => id === cat }, interior: { room: { w: 8, d: 10 }, collision: { blocked: () => false } } };
  const scene = new THREE.Scene();
  const pets = homePets(game, { scene });
  const c = pets.list.find((p) => p.kind === 'cat');
  c.root.position.set(0, 0, 0);
  assert.equal(pets.trick(c, 'roll', () => ({ x: 1, y: 0, z: 1, ry: 0 })), true);
  const box = new THREE.Box3();
  let low = Infinity;
  for (let i = 0; i < 200 && c.trick; i++) {
    pets.update(0.03, { x: 1, z: 1 });
    c.root.updateMatrixWorld(true);
    low = Math.min(low, box.setFromObject(c.body, true).min.y);
  }
  assert.equal(c.trick, null);
  assert.ok(low > -0.01, 'lowest point ' + low.toFixed(3) + ' m');
  assert.equal(c.body.position.x, 0); assert.equal(c.body.position.y, 0);
});

test('at 1000 a dog bows and a cat waves a paw at the door, then each is back on its feet', () => {
  const game = { inventory: { has: (id) => id === dog || id === cat }, interior: { room: { w: 8, d: 10 }, collision: { blocked: () => false } } };
  const pets = homePets(game, { scene: new THREE.Scene() });
  for (const [kind, move] of [['dog', 'bow'], ['cat', 'wave']]) {
    const p = pets.list.find((q) => q.kind === kind);
    p.root.position.set(-1, 0, -2);
    pets.welcome(p, 'hi', { x: 2, y: 0, z: 2 }, Math.PI);
    assert.equal(p.trick?.name, move, kind);
    assert.ok(!p.says, 'its words come once it is over by its owner');
    assert.deepEqual(TRICKS[kind].filter((n) => n !== move), TRICKS[kind], 'not one of the tricks on the buttons');
    let low = 0;
    for (let i = 0; i < 200 && p.trick; i++) { pets.update(0.05, { x: 2, z: 2 }); low = Math.max(low, p.head.rotation.x); }
    assert.equal(p.trick, null, move + ' ends');
    assert.equal(p.root.position.y, 0);
    assert.equal(p.legs[1].rotation.z, 0, 'paw back down');
    assert.ok(Math.hypot(2 - p.root.position.x, 2 - p.root.position.z) < 2, 'it came over to its owner');
    if (move === 'bow') assert.ok(low > 0.25, 'a real bow');
  }
});

test('visitors are told which pet does which trick, and junk is dropped', () => {
  assert.deepEqual(parseVisitMsg(trickMsg(dog, 'sit')), { trk: [dog, 'sit', ''] });
  assert.deepEqual(parseVisitMsg('hv:trk:["a","sit"]'), { trk: ['a', 'sit'] }, 'an older game\'s');
  assert.equal(parseVisitMsg('hv:trk:[1,2]'), null);
  assert.equal(parseVisitMsg('hv:trk:{"a":1}'), null);
  assert.equal(parseVisitMsg('hv:trk:["a","b","c","d"]'), null);
  assert.equal(parseVisitMsg('hv:trk:' + JSON.stringify(['a', 'name', 'x'.repeat(40)])), null);
});

const bird = Object.keys(ITEMS).find((id) => ITEMS[id].pet?.kind === 'bird');

test('a parrot calls a visiting friend first, else its owner mostly, a friend now and then', () => {
  const here = [{ id: 'n1', name: 'Mina' }];
  assert.deepEqual(nameToCall('Yozi', here, ['Jun'], () => 0.1), here[0]);
  assert.deepEqual(nameToCall('Yozi', here, ['Jun'], () => 0.9), { id: '', name: 'Yozi' }, 'never an absent friend while someone is here');
  assert.deepEqual(nameToCall('Yozi', [], ['Jun'], () => 0.1), { id: '', name: 'Jun' });
  assert.deepEqual(nameToCall('Yozi', [], ['Jun'], () => 0.5), { id: '', name: 'Yozi' });
  assert.deepEqual(nameToCall('Yozi', [], [], () => 0), { id: '', name: 'Yozi' });
});

test('a parrot only says a greeting or a name: no words travel between games', () => {
  const t = (k) => k;
  assert.equal(parrotSays(t, 'hello'), 'parrot.hello');
  assert.equal(parrotSays(t, 'name', 'Mina'), 'Mina! Mina!');
  assert.equal(parrotSays(t, 'dance', 'Mina'), '');
  assert.equal(parrotSays(t, 'name'), '');
  assert.deepEqual(parseVisitMsg(trickMsg(bird, 'name', 'n1')), { trk: [bird, 'name', 'n1'] });
});

test('a parrot does its tricks on the floor and up on its perch, and stays at its height', () => {
  const scene = new THREE.Scene();
  const game = { inventory: { has: (id) => id === bird }, interior: { room: { w: 8, d: 10 }, collision: { blocked: () => false } } };
  const pets = homePets(game, { scene });
  const p = pets.list[0], who = () => ({ x: 1, y: 0, z: 1, ry: 0 });
  assert.equal(pets.trick(p, 'sit', who), false);
  for (const y0 of [0, 1.2]) for (const name of TRICKS.bird) {
    p.root.position.y = y0;
    p.den = y0 ? { phase: 'stay', t: 0, stay: 1, pose: 'sit', spot: { key: 'k', ry: 0, at: [0, y0, 0], door: [0, 1] } } : null;
    if (y0) { p.den.phase = 'go'; assert.equal(pets.trick(p, name, who), false, 'not on its way there'); p.den.phase = 'stay'; }
    assert.equal(pets.trick(p, name, who, 'hi'), true, name);
    for (let i = 0; i < 400 && p.trick; i++) { p.trick.t += 0; pets._trick(p, 0.05); assert.ok(p.root.position.y >= y0 - 1e-9 && p.root.position.y < y0 + 0.1); }
    assert.equal(p.trick, null, name + ' ends');
    assert.equal(p.root.position.y, y0);
  }
});

test('at 1000 a dog and a cat welcome their owner home, each in its own words; others stay quiet', async () => {
  const { bond, toasts } = bondGame((fn) => (fn === 'pet_bonds' ? { data: [{ pet: dog, pts: 1000, today: 0 }, { pet: cat, pts: 998, today: 0 }, { pet: bird, pts: 2000, today: 0 }] } : { data: { pts: 1000, today: 2, added: 2 } }));
  const said = [];
  const pets = { list: [{ mine: dog, kind: 'dog' }, { mine: cat, kind: 'cat' }, { mine: bird, kind: 'bird' }, { kind: 'dog' }], welcome: (p, text) => said.push([p.mine, text]) };
  await bond.greet(pets);
  assert.deepEqual(said, [[dog, 'pet.greetDog']]);
  await bond.add(cat, 'poop');
  assert.match(toasts.at(-1), /^pet\.greets/);
  said.length = 0; await bond.greet(pets);
  assert.deepEqual(said, [[dog, 'pet.greetDog'], [cat, 'pet.greetCat']]);
});
