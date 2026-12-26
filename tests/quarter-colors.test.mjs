// More colour in the all-1/4 city, and hills that wear their wood's colours
// (Yozi 2026-12-26: too many cream and grey buildings read as a grey city;
// the hills' trees were dots).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.location = { search: '?scale=quarter' };
globalThis.sessionStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { QUARTER, PEOPLE_Q } = await import('../src/core/world-scale.js');
const { facadesFor, roofOf, PLAIN } = await import('../src/core/facades.js');
const { paintWood } = await import('../src/core/wood-colors.js');

const houses = (d) => Array.from({ length: 1600 }, (_, i) => { const x = (i % 40) * 4, z = Math.floor(i / 40) * 4; return { d, h: 2, h0: 8, p: [[x, z], [x + 3, z], [x + 3, z + 3], [x, z + 3]] }; });

test('the switch is on for this file, with people at 40%', () => { assert.ok(QUARTER); assert.equal(PEOPLE_Q, 0.57); });

test('roofs are of many colours, no one colour over a quarter of them', () => {
  const list = houses('fill'), n = new Map();
  facadesFor(list).forEach((f, i) => { assert.notEqual(f.kind, PLAIN); const c = roofOf(list[i], f); n.set(c, (n.get(c) || 0) + 1); });
  assert.ok(n.size >= 10); assert.ok(Math.max(...n.values()) < list.length / 4);
});

test('strongly coloured buildings stay apart, and none stand by the palaces', () => {
  const list = houses('fill'), loud = facadesFor(list).map((f, i) => f.loud && list[i].p[0]).filter(Boolean);
  assert.ok(loud.length > 20);
  loud.forEach((a, i) => loud.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 12)));
  assert.ok(!facadesFor(houses('gyeongbokgung')).some((f) => f.loud));
});

test('a hill has a colour a corner, and its lawn where it is open', () => {
  const geo = new THREE.PlaneGeometry(200, 200, 20, 20).rotateX(-Math.PI / 2);
  paintWood(geo, '#86b56f', (x) => (x < 0 ? 1 : 0));
  const c = geo.attributes.color, p = geo.attributes.position, lawn = new THREE.Color('#86b56f'), seen = new Set();
  for (let i = 0; i < c.count; i++) if (p.getX(i) < 0) assert.ok(Math.abs(c.getX(i) - lawn.r) < 1e-5); else seen.add(c.getX(i).toFixed(3));
  assert.ok(seen.size > 30); assert.equal(geo.attributes.uv.count, c.count);
});
