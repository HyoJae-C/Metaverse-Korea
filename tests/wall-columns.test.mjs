import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FACADE_WIN, BRICK, GLASS, facadeOf } from '../src/core/facades.js';
import { plainBay, plainColumns } from '../src/core/wall-columns.js';

// The bay over a shop door with a tall sign is plain wall to the roof (Yozi
// 2026-12-24: the sign sat over a window; clearing one floor alone looks odd).

test('a plain bay is drawn only from the wall between two windows', () => {
  for (const win of FACADE_WIN) {
    if (!win) continue;
    const turns = plainBay(win), half = (1 - win / 64) / 2;
    assert.equal(turns[0][0], 0); assert.equal(turns.at(-1)[0], 1);
    assert.equal(turns[0][1], 1); assert.equal(turns.at(-1)[1], 1); // (meets the bays beside it at a whole u)
    for (let i = 1; i < turns.length; i++) {
      assert.ok(Math.abs(turns[i][1] - 1) < half, `win ${win}: u ${turns[i][1]} is over a window`);
      // (not stretched: as far along the texture as along the wall)
      assert.ok(Math.abs(Math.abs(turns[i][1] - turns[i - 1][1]) - (turns[i][0] - turns[i - 1][0])) < 1e-9);
    }
  }
});

function wall(layer, bays, storeys) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, bays * 3, 0, 0, bays * 3, storeys * 3.2, 0, 0, storeys * 3.2, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, bays, 0, bays, storeys, 0, storeys], 2));
  g.setAttribute('facade', new THREE.Uint8BufferAttribute([layer, layer, layer, layer], 1));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return { geometry: g };
}

test('the door\'s bay is cut out of the wall, the rest keeps its windows', () => {
  const w = wall(BRICK, 4, 5);
  assert.equal(plainColumns(w, [{ x: 4.5, z: 0 }]), 1); // (the second bay)
  const pos = w.geometry.attributes.position, uv = w.geometry.attributes.uv, idx = w.geometry.index;
  let area = 0, windows = 0;
  for (let i = 0; i < idx.count; i += 6) {
    const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
    const x0 = pos.getX(a), x1 = pos.getX(b);
    assert.equal(pos.getY(a), 0); assert.equal(pos.getY(c), 16); assert.equal(uv.getY(c), 5);
    area += x1 - x0;
    if (x0 >= 3 - 1e-6 && x1 <= 6 + 1e-6) assert.ok(Math.abs(uv.getX(a) - 1) < 0.2 && Math.abs(uv.getX(b) - 1) < 0.2);
    else { windows += x1 - x0; assert.ok(Math.abs((uv.getX(b) - uv.getX(a)) - (x1 - x0) / 3) < 1e-6); }
  }
  assert.ok(Math.abs(area - 12) < 1e-5, 'the pieces cover the wall once');
  assert.ok(Math.abs(windows - 9) < 1e-5);
});

test('a glass wall and a door off the wall are left alone', () => {
  assert.equal(plainColumns(wall(GLASS, 4, 5), [{ x: 4.5, z: 0 }]), 0);
  assert.equal(plainColumns(wall(BRICK, 4, 5), [{ x: 4.5, z: 2 }]), 0);
});

test('a building keeps its kind and takes one of the kind\'s two windows', () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const f = facadeOf({ d: 'seongsu', h: 13, p: [[i * 7.3, i * 3.1], [i * 7.3 + 9, i * 3.1], [i * 7.3 + 9, i * 3.1 + 9]] });
    assert.ok(f.layer === f.kind || (f.layer > 10 && FACADE_WIN[f.kind] > 0));
    seen.add(f.layer);
  }
  assert.ok(seen.size > 12, `${seen.size} layers in use`);
});
