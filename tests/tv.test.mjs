// Big TVs (core/tv-pieces.js), their news (game/tv.js, data/news.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TV_IDS, TV_SIZES, WALL_Y, hangOnWall, setTvMount, tvMount, tvPieceId, wallId } from '../src/core/tv-pieces.js';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('three big TVs, each a stand piece and a wall piece of the same thing to own', async () => {
  const { FURNITURE, buildFurniture, furnitureById, furnitureCollider } = await import('../src/core/furniture.js');
  await import('../src/core/furniture-shop.js'); // (how the shops' pieces are drawn)
  const { ITEMS, canHaveMany } = await import('../src/core/inventory.js');
  assert.deepEqual(TV_SIZES.map((s) => s[1]), [55, 70, 98]);
  for (const [, n, w, h] of TV_SIZES) assert.ok(Math.abs(Math.hypot(w, h) / 0.0254 - n) < 1 && Math.abs(w / h - 16 / 9) < 0.02, `${n} inch: a real 16:9 screen`);
  let last = 0;
  for (const [id, , w] of TV_SIZES) {
    const stand = furnitureById(id), wall = furnitureById(wallId(id));
    assert.ok(stand.tv && stand.mount === 'stand' && stand.item === id, id);
    assert.ok(wall.tv && wall.mount === 'wall' && wall.wall && wall.item === id, id + ' wall');
    assert.ok(ITEMS[id]?.furniture && !ITEMS[wallId(id)], 'one item, not two');
    assert.ok(!canHaveMany(id), 'one of each size (its mount is kept per size)');
    assert.ok(w > last && w > 1.2, 'bigger than the old TV, each bigger than the last');
    last = w;
    for (const f of [stand, wall]) {
      let screens = 0;
      buildFurniture(f.id).traverse((o) => { if (o.userData.screen) screens++; });
      assert.equal(screens, 1, f.id + ' has one screen');
      assert.ok(f.name.en && f.name.ko && f.name.ja && f.name.zh);
    }
    assert.equal(furnitureCollider({ id: wallId(id), x: 0, z: 0, ry: 0, y: WALL_Y }), null, 'a wall TV never blocks the floor');
  }
  // The old TVs show the news too.
  for (const id of ['tv', 'f-crt-tv']) {
    assert.ok(furnitureById(id).tv, id);
    let screens = 0;
    buildFurniture(id).traverse((o) => { if (o.userData.screen) screens++; });
    assert.equal(screens, 1, id);
  }
  assert.equal(new Set(FURNITURE.map((f) => f.id)).size, FURNITURE.length, 'no id twice');
});

test('a wall TV hangs on the nearest of the back and side walls, never the door wall', () => {
  const room = { w: 9, d: 8 }, size = [1.92, 0.2];
  const back = hangOnWall({ x: 1, z: -3 }, size, room);
  assert.deepEqual([back.x, back.ry, back.y], [1, 0, WALL_Y]);
  assert.ok(back.z > -4 && back.z < -3.8);
  const left = hangOnWall({ x: -4, z: 1 }, size, room);
  assert.ok(left.x < -4.3 && left.ry === Math.PI / 2 && left.z === 1);
  const right = hangOnWall({ x: 4.2, z: 3.9 }, size, room);
  assert.ok(right.x > 4.3 && right.ry === -Math.PI / 2);
  assert.ok(right.z <= 4 - size[0] / 2 - 0.05 + 1e-9, 'kept out of the corner');
  const door = hangOnWall({ x: 0, z: 3.9 }, size, room); // by the door: still not the door wall
  assert.notEqual(door.z, 4 - 0.13);
  assert.ok(door.ry === 0 || Math.abs(door.ry) === Math.PI / 2);
});

test('how a TV is mounted: stand unless set to the wall, kept per size', () => {
  const s = memory();
  assert.equal(tvMount('f-tv-65', s), 'stand');
  setTvMount('f-tv-65', 'wall', s);
  assert.equal(tvMount('f-tv-65', s), 'wall');
  assert.equal(tvPieceId('f-tv-65', s), 'f-tv-65-wall');
  assert.equal(tvPieceId('f-tv-55', s), 'f-tv-55');
  setTvMount('f-tv-65', 'stand', s);
  assert.equal(s.getItem('mk.tvMount'), '{}');
  setTvMount('sofa', 'wall', s);
  assert.equal(s.getItem('mk.tvMount'), '{}', 'only the big TVs');
  s.setItem('mk.tvMount', 'not json');
  assert.equal(tvMount('f-tv-65', s), 'stand');
});

test('sold at Teheran TV Gallery, dearer by size', () => {
  const shop = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores.find((s) => s.id === 'teheran-tv');
  const price = TV_IDS.map((id) => shop.products.find((p) => p.furniture === id)?.price);
  assert.ok(price.every((p) => p > 0) && price[0] < price[1] && price[1] < price[2], String(price));
  assert.equal(shop.products.length, 3);
});

test('the news: a headline in every language, pinned notices first, wrapped to the screen', async () => {
  const { NEWS } = await import('../src/data/news.js');
  const { LANGUAGES } = await import('../src/i18n/languages.js');
  const { slidesOf, wrapLines } = await import('../src/game/tv.js');
  assert.ok(NEWS.length >= 3 && NEWS.length <= 12);
  for (const n of NEWS) {
    assert.match(n.d, /^\d{4}-\d\d-\d\d$/);
    assert.ok(n.e);
    for (const { code } of LANGUAGES) if (code !== 'zht') assert.ok(n.t[code]?.length > 5 && n.t[code].length <= 110, `${n.d} ${code}`);
  }
  const list = slidesOf([{ id: 3, body: ' Server check at 6 ' }, { id: 9, body: 'Welcome!' }, { id: 4, body: '   ' }], NEWS, 'ko');
  assert.deepEqual(list.slice(0, 2).map((s) => s.text), ['Welcome!', 'Server check at 6']);
  assert.ok(list[0].notice && !list[2].notice);
  assert.equal(list.length, NEWS.length + 2);
  for (let i = 3; i < list.length; i++) assert.ok(list[i - 1].d >= list[i].d, 'newest first');
  const measure = (s) => s.length * 10;
  assert.deepEqual(wrapLines(measure, 'one two three four', 90), ['one two', 'three', 'four']);
  assert.deepEqual(wrapLines(measure, '가나다라마바사', 30), ['가나다', '라마바', '사']);
  assert.deepEqual(wrapLines(measure, 'short', 300), ['short']);
});

test('channel 2, MODU ECON: the market\'s news, the sectors that moved most and the indexes', async () => {
  const { econSlides } = await import('../src/game/tv.js');
  const K = await import('../src/ui/invest-ui.js');
  const { STOCKS } = await import('../src/core/invest.js');
  const themes = [{ id: 'all', price: 2544.18, change: 0.0177 }, { id: 'inv', price: 4901.1, change: -0.0198 },
    ...STOCKS.map((id, i) => ({ id, sector: id.slice(0, -1), price: 10000 + i * 1000, change: id.startsWith('beauty') ? 0.08 : id.startsWith('bank') ? -0.05 : 0.001 * (i % 3) }))];
  const items = [{ at: '2026-12-02 12:00', theme: 'beauty2', dir: 1, n: 1, truth: null }, { at: '2026-12-02 10:30', theme: 'semi1', dir: 1, n: 1, truth: false }];
  const list = econSlides({ status: 'ok', themes }, items, K);
  assert.equal(list.length, 4);
  assert.ok(list[0].text.includes(K.themeName('beauty2')) && list[0].d === '12.02 12:00' && list[0].dir === 0);
  assert.equal(list[1].dir, -1, 'a false good rumour pushed the price down');
  const sectors = list[2];
  assert.equal(sectors.board, 'sectors');
  assert.equal(sectors.rows.length, 5);
  assert.ok(sectors.rows[0].name.includes(K.themeName('beauty')) && sectors.rows[0].pct === '+8.0%');
  assert.ok(sectors.rows[1].name.includes(K.themeName('bank')) && sectors.rows[1].change < 0);
  assert.deepEqual(list[3].rows.map((r) => r.price), ['2,544.18', '4,901.10']);
  assert.deepEqual(econSlides({ themes: [] }, items, K), []);
  assert.deepEqual(econSlides(null, [], K), []);
  const decor = readFileSync(new URL('../src/game/decor.js', import.meta.url), 'utf8');
  assert.match(decor, /on: on === 2 \? 2 : true/, 'the channel is kept with the room');
  assert.match(decor, /a\[8\] = i\.on === 2 \? 2 : 1/, 'and shown to visitors');
  assert.match(decor, /if \(!it\?\.on \|\| decor\.guest\) return \[\];/, 'the owner\'s remote only');
  const { LANGUAGES } = await import('../src/i18n/languages.js');
  for (const { code } of LANGUAGES) {
    if (code === 'zht') continue;
    const mod = await import(`../src/i18n/${code}.js`), m = Object.values(mod).find((v) => v && typeof v === 'object' && v['tv.ticker']);
    for (const k of ['tv.channel', 'tv.econTicker', 'tv.econOff', 'tv.econSectors', 'tv.econIndex']) assert.ok(m[k], `${code} ${k}`);
    assert.ok(m['tv.channel'].includes('{n}') && m['tv.channel'].includes('{name}'), code);
  }
});
