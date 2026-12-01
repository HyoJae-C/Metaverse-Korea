// My pets at home (game/home-pets.js): every pet I own is in my home's room.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ITEMS } from '../src/core/inventory.js';
import { myPets, homePets, petsToSend, petsFrom } from '../src/game/home-pets.js';
import { petsMsg, parseVisitMsg } from '../src/game/home-visits.js';
import { Pets } from '../src/core/pets.js';

const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].pet);

test('the pets I own, under the names I gave them; none of the others', () => {
  assert.ok(ids.length >= 2);
  const [a, b] = ids;
  const list = myPets((id) => id === a || id === b, (id) => (id === b ? 'Bori' : null));
  assert.deepEqual(list.map((p) => p.mine), [a, b]);
  assert.equal(list[0].name, ITEMS[a].pet.name);
  assert.equal(list[1].name, 'Bori');
  assert.equal(Pets.label(list[1]), 'Bori', 'a name of my own is shown as it is');
  assert.ok(list.every((p) => !p.adopt), 'never offered for adoption');
});

test('they stand in the room, off the furniture; no pets, nobody', () => {
  const scene = new THREE.Scene();
  const game = { inventory: { has: (id) => id === ids[0] }, interior: { room: { w: 8, d: 10 }, collision: { blocked: (x) => x < 0 } } };
  const pets = homePets(game, { scene });
  assert.equal(pets.list.length, 1);
  assert.ok(pets.list[0].root.parent === scene && pets.list[0].root.position.x >= 0);
  pets.update(0.1, { x: 0, z: 0 });
  assert.equal(homePets({ ...game, inventory: { has: () => false } }, { scene }), null);
});

test('visitors get the host\'s pets and their names, and nothing that is not a pet', () => {
  const scene = new THREE.Scene();
  const game = { inventory: { has: (id) => id === ids[0] || id === ids[1] }, interior: { room: { w: 8, d: 10 }, collision: { blocked: () => false } } };
  const out = petsToSend(homePets(game, { scene }));
  assert.deepEqual(out, [[ids[0], 0], [ids[1], 0]]);
  const got = parseVisitMsg(petsMsg([[ids[0], 'Bori<b>'], [ids[0], 'twice'], ['rug', 0], 'x', [ids[1], 0]])).pets;
  const list = petsFrom(got);
  assert.deepEqual(list.map((p) => [p.mine, p.name]), [[ids[0], 'Borib'], [ids[1], ITEMS[ids[1]].pet.name]]);
  const theirs = homePets({ ...game, inventory: { has: () => false } }, { scene }, got);
  assert.equal(theirs.list.length, 2);
  assert.equal(homePets(game, { scene }, []), null, 'a host with no pets: none here either');
});
