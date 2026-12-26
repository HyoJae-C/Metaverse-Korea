// Cheonggyecheon at 1/4 (?scale=quarter): quarter/stream.json
// (tools/seoul-city/build_stream.py), core/stream.js `k`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILT, PEOPLE_Q } from '../src/core/world-scale.js';
import { applyQuarter } from '../src/game/quarter-map.js';
import { SITES, withSite } from '../src/game/quarter-sites.js';
import { mergeDistricts } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { frameOf, holesOf, lowBlockers, streetBlockers, streamAt, streamUV, edgeSeats } from '../src/core/stream.js';
import { paradeRoutes, along } from '../src/core/lantern-parade.js';
import { BOSINGAK, BOSINGAK_NOW, smallBosingak } from '../src/data/bosingak.js';

const R = 0.35 * PEOPLE_Q, root = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const region = read('region.json'), offsetOf = (id) => region.districts.find((d) => d.id === id).offset;
const today = mergeDistricts([{ id: 'gyeongbokgung', offset: offsetOf('gyeongbokgung'), map: read('districts/gyeongbokgung.json') }]);
const ids = ['gyeongbokgung', 'euljiro', 'myeongdong', 'dongmyo'];
const map = mergeDistricts(ids.map((id) => ({ id, offset: offsetOf(id), map: SITES[id] ? withSite(read(`districts/${id}.json`), read(`quarter/${SITES[id]}${SITES[id] === 'stream' ? BUILT : ''}.json`)) : read(`districts/${id}.json`) })));
for (const id of ids) applyQuarter(map, id, read(`quarter/${id}.json`), offsetOf(id));
const was = today.streams[0], s = map.streams[0], F = frameOf(s), k = s.k;
const street = new CollisionMap(map.buildings.concat(map.blockers, streetBlockers(s))), low = new CollisionMap(lowBlockers(s));

test('one stream, 5.5 m wide on the same line, every bridge and stair where it was along it', () => {
  assert.equal(map.streams.length, 1);
  const F0 = frameOf(was), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.ok(Math.abs(d(F.toWorld(100, -s.w / 2), F.toWorld(100, s.w / 2)) - 5.5) < 0.05);
  for (const n of ['bridges', 'stairs', 'stones']) s[n].forEach((b, i) => assert.ok(d(F.toWorld(b.u, 0), F0.toWorld(was[n][i].u, 0)) < 0.1, `${n} ${i}`));
  for (const [u, v] of [[50, 3], [700, -4], [2000, 1]]) { const [a, b] = streamUV(s, ...F.toWorld(u, v)); assert.ok(Math.abs(a - u) < 0.01 && Math.abs(b - v) < 0.01); }
  assert.ok(holesOf(s)[0].every(([x, z]) => Math.abs(streamUV(s, x, z)[1]) * k < 4.2));
});

test('every stair takes you down to the water and every bridge across', () => {
  for (const [i, st] of s.stairs.entries()) {
    const v = st.side * (s.w / 2 + 1.2);
    assert.ok(!street.blocked(...F.toWorld(st.u - st.dir * 1, v), R), `the way to stair ${i}`);
    let y = 0;
    for (let q = 0.2; q < 11.4; q += 0.3) {
      const p = F.toWorld(st.u + st.dir * q, v), at = streamAt([s], ...p, q > 5);
      assert.ok(at?.stair && at.y <= y + 1e-9, `stair ${i} at ${q.toFixed(1)}`); y = at.y;
      assert.ok(!(at.low ? low : street).blocked(...p, R), `stair ${i} blocked at ${q.toFixed(1)}`);
    }
    assert.ok(Math.abs(y + s.depth * k) < 1e-6);
    const bank = F.toWorld(st.u + st.dir * 10.5, st.side * (s.w / 2 - 1.2));
    assert.ok(!low.blocked(...bank, R) && streamAt([s], ...bank, true).low, `off stair ${i} onto the walk`);
  }
  for (const b of s.bridges) for (let v = -5.5; v <= 5.5; v += 0.25) {
    const p = F.toWorld(b.u, v / k);
    assert.ok(!street.blocked(...p, R), `${b.name.en} at ${v}`);
    assert.equal(streamAt([s], ...p, false)?.y || 0, 0);
  }
});

test('the road each side is clear of the channel, the stairs and the houses', () => {
  for (const r of map.roads.filter((o) => o.cg && o.k === 'tertiary')) for (let i = 1; i < r.p.length; i++) for (let t = 0; t <= 1; t += 0.02) {
    const p = [0, 1].map((j) => r.p[i - 1][j] + (r.p[i][j] - r.p[i - 1][j]) * t);
    assert.ok(!street.blocked(...p, 1), `road at ${p.map((n) => n.toFixed(1))}`);
  }
  for (const e of edgeSeats([s]).slice(0, 200)) assert.ok(!low.blocked(...e.stand, R));
});

test('the lantern parade keeps to the walkway, the stairs and the streets', () => {
  const off = offsetOf('gyeongbokgung'), P = paradeRoutes(s, off);
  assert.ok(P.meet.w > 0 && P.meet.f > 0);
  for (const [n, r] of [['walkers', P.walkers], ['floats', P.floats]]) for (let q = 0; q < r.len; q += 0.4) {
    const [x, y, z] = along(r, q);
    if (z - off[1] < 142) break; // (Jong-ro on: the streets to the temple)
    assert.ok(!(y < -0.8 * k * s.depth / 2 ? low : street).blocked(x, z, R), `${n} at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('Bosingak stands on its real spot at its real size, and you can walk up to the bell', () => {
  const b = smallBosingak({ ...BOSINGAK }), off = offsetOf('gyeongbokgung'), l = map.landmarks.filter((o) => o.type === 'bosingak'), at = ([x, z]) => [x + off[0], z + off[1]];
  assert.equal(l.length, 1);
  assert.deepEqual([l[0].x, l[0].z], at(b.at));
  assert.deepEqual(l[0].sc, [BOSINGAK_NOW.k, BOSINGAK_NOW.up]);
  assert.ok(Math.hypot(l[0].x + 1589.2, l[0].z + 701) < 0.5, 'the real spot (OSM)');
  const way = [[l[0].x + l[0].go[0], l[0].z + l[0].go[1]], at(b.ring.at), ...b.people.map(at)];
  for (const p of way) assert.ok(!street.blocked(...p, R), `${p}`);
  assert.ok(street.blocked(...at(b.at), R));
  const sq = map.areas.filter((a) => a.why?.startsWith('Bosingak'));
  assert.equal(sq.length, 1);
  assert.deepEqual([sq[0].p[0], sq[0].p[2]], [at(b.plaza.slice(0, 2)), at(b.plaza.slice(2))]);
});
