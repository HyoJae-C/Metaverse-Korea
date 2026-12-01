// How close a pet is to its owner, and the tricks it learns (core/pet-bond.js,
// game/pet-bond.js, game/home-pets.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ITEMS } from '../src/core/inventory.js';
import { BOND_STEPS, BOND_DAY_MAX, TRICKS, bondLevel, bondNext, tricksOf, bondLabel, isTrick } from '../src/core/pet-bond.js';
import { createPetBond } from '../src/game/pet-bond.js';
import { homePets } from '../src/game/home-pets.js';
import { trickMsg, parseVisitMsg } from '../src/game/home-visits.js';
import { STRINGS } from '../src/i18n/strings.js';

const dog = Object.keys(ITEMS).find((id) => ITEMS[id].pet?.kind === 'dog');
const cat = Object.keys(ITEMS).find((id) => ITEMS[id].pet?.kind === 'cat');

test('the first trick takes at least three days of full care, never one', () => {
  assert.ok(BOND_STEPS[0] / BOND_DAY_MAX >= 3 && BOND_STEPS[0] / BOND_DAY_MAX <= 7, 'Yozi: 3 to 7 days');
  assert.deepEqual([...BOND_STEPS].sort((a, b) => a - b), BOND_STEPS);
  for (const k of ['dog', 'cat']) assert.equal(TRICKS[k].length, BOND_STEPS.length);
  assert.equal(bondLevel(99), 0); assert.equal(bondLevel(100), 1); assert.equal(bondLevel(9999), 4);
  assert.equal(bondNext(0), 100); assert.equal(bondNext(700), null);
  assert.deepEqual(tricksOf('dog', 99), []);
  assert.deepEqual(tricksOf('dog', 240), ['sit', 'paw']);
  assert.deepEqual(tricksOf('bird', 999), []);
  assert.equal(bondLabel(37), '♥ 37/100'); assert.equal(bondLabel(712), '♥ 712');
  assert.ok(isTrick('cat', 'roll') && !isTrick('dog', 'roll') && !isTrick('cat', 'constructor'));
});

test('every trick has its name in every language', () => {
  for (const [lang, s] of Object.entries(STRINGS)) {
    for (const name of [...TRICKS.dog, ...TRICKS.cat]) assert.ok(s['trick.' + name], `${lang} trick.${name}`);
    for (const k of ['pet.bondUp', 'pet.bondFull', 'pet.learned']) assert.ok(s[k], `${lang} ${k}`);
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
  assert.ok(sent.length === 0);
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

test('visitors are told which pet does which trick, and junk is dropped', () => {
  assert.deepEqual(parseVisitMsg(trickMsg(dog, 'sit')), { trk: [dog, 'sit'] });
  assert.equal(parseVisitMsg('hv:trk:[1,2]'), null);
  assert.equal(parseVisitMsg('hv:trk:{"a":1}'), null);
  assert.equal(parseVisitMsg('hv:trk:["a","b","c"]'), null);
});
