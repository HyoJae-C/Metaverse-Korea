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

test('a dog house and a cat tower offer the pets places to rest, inside their own footprint', async () => {
  const { petSpots } = await import('../src/game/home-pets.js');
  const { PET_SPOTS } = await import('../src/core/furniture-pets.js');
  const { furnitureById, furnitureCollider } = await import('../src/core/furniture.js');
  for (const [id, def] of Object.entries(PET_SPOTS)) {
    const [w, d] = furnitureById(id).size;
    for (const sp of def.spots) assert.ok(Math.abs(sp.at[0]) < w / 2 && Math.abs(sp.at[2]) < d / 2, id);
    assert.ok(def.door[1] > d / 2 + 0.35, id + ': the door spot is clear of the piece');
    assert.ok(furnitureCollider({ id, x: 0, z: 0, ry: 0 }), id + ' is solid');
  }
  // Turned a quarter: the piece's front (+z) points along the room's +x.
  const spots = petSpots([{ id: 'f-dog-house', x: 2, z: -1, ry: Math.PI / 2 }, { id: 'f-cat-tower', x: -2, z: 0, ry: 0 }, { id: 'sofa', x: 0, z: 0, ry: 0 }]);
  assert.deepEqual(spots.map((s) => s.kind), ['dog', 'cat', 'cat', 'cat']);
  assert.ok(Math.abs(spots[0].door[0] - 2.95) < 1e-9 && Math.abs(spots[0].door[1] + 1) < 1e-9);
  assert.equal(new Set(spots.map((s) => s.key)).size, 4);
  assert.equal(spots[1].nap, true); // the bed on top is for sleeping
});

test('at home a pet walks to a far spot it can reach in a straight line, never through furniture', async () => {
  const { HomePets } = await import('../src/game/home-pets.js');
  const wall = (x, z, r) => Math.abs(x) > 5 - r || Math.abs(z) > 6 - r || (Math.abs(x) < 0.5 + r && z > -4 - r); // a long sofa down the middle
  const pets = new HomePets(new THREE.Scene(), { w: 10, d: 12 }, wall, [{ kind: 'dog', name: 'a', rom: 'a', color: '#e39a4f', accent: '#fff', scale: 1 }], () => []);
  const p = pets.list[0];
  for (let i = 0; i < 200; i++) {
    p.root.position.set(-3, 0, 3);
    const to = pets._reach(p);
    if (!to) continue;
    assert.ok(Math.hypot(to[0] + 3, to[1] - 3) > 1.5, 'worth the walk');
    for (let k = 0; k <= 1; k += 0.02) assert.ok(!wall(-3 + (to[0] + 3) * k, 3 + (to[1] - 3) * k, 0), 'the way is clear');
  }
});

test('a visitor\'s copy of a pet goes where the host\'s is and does what it does', async () => {
  const { petStatesFrom } = await import('../src/game/home-pets.js');
  const { petStateMsg } = await import('../src/game/home-visits.js');
  const room = { w: 8, d: 10 }, game = (has) => ({ inventory: { has }, interior: { room, collision: { blocked: () => false } } });
  const host = homePets(game((id) => id === ids[0] || id === ids[1]), { scene: new THREE.Scene() });
  const guest = homePets(game(() => false), { scene: new THREE.Scene() }, petsToSend(host));
  const [a, b] = host.list;
  a.root.position.set(2, 0, -3); a.state = 'nap'; a.t = 999; a.root.rotation.y = 1;
  b.root.position.set(-2, 0, 1); b.state = 'walk'; b.target = [3, 4]; b.t = 999;
  const sent = parseVisitMsg(petStateMsg(host.snapshot())).ps;
  assert.equal(sent.length, 2);
  guest.follow(sent);
  const [ga, gb] = guest.list;
  assert.deepEqual([ga.root.position.x, ga.root.position.z], [2, -3], 'the first word puts it where the host\'s is');
  for (let i = 0; i < 200; i++) guest.update(0.05, { x: 0, z: 0 });
  assert.equal(ga.state, 'nap', 'asleep where the host\'s sleeps, and it stays so');
  assert.ok(Math.hypot(ga.root.position.x - 2, ga.root.position.z + 3) < 0.05);
  assert.ok(Math.hypot(gb.root.position.x - 3, gb.root.position.z - 4) < 0.4, 'it walked to where the host\'s is walking');
  // The host's pet goes up onto something: the copy rises with it.
  a.root.position.y = 1.4; a.state = 'sit';
  guest.follow(host.snapshot());
  for (let i = 0; i < 40; i++) guest.update(0.05, { x: 0, z: 0 });
  assert.ok(Math.abs(ga.root.position.y - 1.4) < 0.02 && ga.state === 'sit');
  // Junk from the wire is dropped.
  assert.deepEqual(petStatesFrom([[ids[0], 1, 2, 0, 0, 'x', 1, 2], [ids[0], 1, 2, 0, 0, 'i', 1], [ids[0], 1e9, 2, 0, 0, 'i', 1, 2], [ids[0], 1, 2, -1, 0, 'i', 1, 2], 'x', [5, 1, 2, 0, 0, 'i', 1, 2]]), []);
  assert.equal(parseVisitMsg('hv:ps:{}'), null);
});
