import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAreaNet, CROWD_CAP } from '../src/net/area.js';
import { registerAdapter } from '../src/net/index.js';
import { byReport, runKey } from '../src/game/watch.js';
import { inWorship, WORSHIP_GROUNDS, WORSHIP_ROOMS } from '../src/data/worship.js';
import { watchText } from '../src/admin/watch-panel.js';

const sql = readFileSync(new URL('../supabase/290_ops_watch.sql', import.meta.url), 'utf8');
const noop = () => {};

test('an operator\'s view hears the street but never says a thing', async () => {
  const joins = [], said = [];
  let peers = null;
  registerAdapter('ghost', async (h) => ({
    async connect({ room, listenOnly }) { joins.push([room, listenOnly]); if (room === 'r@0,0') peers = h; },
    sendState: () => said.push('state'), sendEmote: () => said.push('emote'), sendLook: () => said.push('look'), sendChat: () => said.push('chat'),
    setListenOnly: (on) => { if (!on) said.push('appeared'); }, updateSelf() {}, disconnect() {},
  }));
  const states = [];
  const net = await createAreaNet('ghost', { onJoin: noop, onLeave: noop, onState: (id) => states.push(id), onEmote: noop }, {},
    { room: 'r', self: { id: 'me' }, cellSize: 200, x: 10, z: 10, privateChat: false, ghost: () => ['p1'] });
  for (let i = 0; i < CROWD_CAP + 2; i++) peers.onJoin({ id: 'p' + i });
  peers.onState('p1', { x: 1 });
  net.sendState({ x: 1 }); net.sendEmote('wave'); net.sendLook({}); net.sendChat('hi');
  net.update(210, 10); // into the next cell
  await new Promise((r) => setTimeout(r, 20));
  net.update(10, 10); // and back
  await new Promise((r) => setTimeout(r, 20));
  net.disconnect();
  assert.deepEqual(states, ['p1']);
  assert.deepEqual(said, []);
  assert.ok(joins.length >= 9 && joins.every(([, listenOnly]) => listenOnly === true), 'every cell is joined listen-only');
});

test('the server answers operators only, and says nothing of a home but that it is one', () => {
  assert.match(sql, /operators o where o\.user_id = auth\.uid\(\)[\s\S]{0,80}raise exception/);
  assert.match(sql, /revoke all on function public\.ops_watch\(uuid\) from public, anon/);
  const homes = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/homes.json', import.meta.url), 'utf8')).homes;
  const list = /w\.place in \(([^)]*)\)/.exec(sql)[1];
  for (const h of homes) assert.ok(list.includes(`'${h.id}'`), `${h.id}: a home ops_watch would show (add it to a new SQL file)`);
  const home = sql.slice(sql.indexOf('w.place in ('), sql.indexOf("'here'"));
  assert.match(home, /'worship'/); // (the same for the religious places)
  assert.ok(!/'x'|'nets'|'place'/.test(home));
});

test('religious places: the server and the view have the same list, and it covers the halls and grounds on the map', () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../public/regions/another-seoul/${f}.json`, import.meta.url), 'utf8'));
  for (const id of WORSHIP_ROOMS) assert.ok(sql.includes(`'${id}'`), id);
  const boxes = [...sql.matchAll(/w\.x between (-?\d+) and (-?\d+) and w\.z between (-?\d+) and (-?\d+)/g)].map(([, x0, x1, z0, z1]) => [x0, z0, x1, z1].map(Number));
  assert.deepEqual(boxes, WORSHIP_GROUNDS);
  const stores = read('stores').stores;
  assert.deepEqual(stores.filter((s) => ['cathedral', 'dharmahall'].includes(s.workshop)).map((s) => s.id).sort(), [...WORSHIP_ROOMS].sort());
  for (const id of WORSHIP_ROOMS) assert.ok(inWorship(...stores.find((s) => s.id === id).at), `${id}: its door`);
  let n = 0;
  for (const d of read('region').districts) {
    for (const l of read(d.map.replace('.json', '')).landmarks || []) {
      if (!['cathedral', 'cathedralyard', 'jogyesa', 'bongeunsa', 'maitreya'].includes(l.type)) continue;
      n++;
      assert.ok(inWorship(d.offset[0] + l.x, d.offset[1] + l.z), l.type);
    }
  }
  assert.ok(n >= 5);
  assert.ok(!inWorship(0, 0));
});

test('the picture goes by the reports only while the player is not heard', () => {
  const spot = { x: 100, z: 0 };
  assert.equal(byReport(0, null, spot, 9000), true); // alone: never heard
  assert.equal(byReport(8000, { x: 0, z: 0 }, spot, 9000), false); // heard a second ago
  assert.equal(byReport(1000, { x: 0, z: 0 }, spot, 9000), true); // silent, and reported elsewhere since
  assert.equal(byReport(1000, { x: 98, z: 0 }, spot, 9000), false); // silent because standing still
});

test('a team\'s escape room is named as the game names it', () => {
  assert.equal(runKey('12345678-90ab-cdef-1234-567890abcdef'), '1234567890abcdef');
  assert.equal(runKey(null), '');
});

test('every state has its words', () => {
  for (const state of ['live', 'map', 'alone', 'room', 'home', 'worship', 'gone', 'denied', 'setup']) assert.ok(!watchText({ state, place: 'street' }).startsWith('⏳'), state);
});
