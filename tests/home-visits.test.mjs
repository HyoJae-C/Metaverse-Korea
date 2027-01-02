// Home visits: the room messages between the host's game and visitors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHomeVisits, homeRoom, kickMsg, layoutMsg, parseVisitMsg, tvFlipMsg, tvVisitMsg } from '../src/game/home-visits.js';
import { homePeople } from '../src/core/home-stages.js';

test('a layout goes over the room and comes back the same (rounded)', () => {
  const m = layoutMsg([['bed', -5.8, -4.25, 0], ['sofa', 0.123456, 1.987654, Math.PI]]);
  assert.deepEqual(parseVisitMsg(m).lay, [['bed', -5.8, -4.25, 0], ['sofa', 0.12, 1.99, 3.14]]);
  assert.ok(m.length < 120);
  const on = parseVisitMsg(layoutMsg([['lamp-moon', 1, 2, 0, 0.65, 1]])).lay; // on a table, switched off
  assert.deepEqual(on, [['lamp-moon', 1, 2, 0, 0.65, 1]]);
  assert.deepEqual(parseVisitMsg(layoutMsg([['f-tv-55-stand', 1, 2, 0, 0, 0, 0, 0, 1]])).lay, [['f-tv-55-stand', 1, 2, 0, 0, 0, 0, 0, 1]], 'a TV that is on reaches the visitors');
  assert.deepEqual(parseVisitMsg(layoutMsg([['f-tv-55-stand', 1, 2, 0, 0, 0, 0, 0, 2]])).lay, [['f-tv-55-stand', 1, 2, 0, 0, 0, 0, 0, 2]], 'and so does its channel');
  const fr = [['f-fridge', 1, 2, 0, 0, 0, [['c', '☕', 'Latte'], ['d', '🍲', 'Stew']]]];
  assert.deepEqual(parseVisitMsg(layoutMsg(fr)).lay, fr, "what's in the fridge reaches the visitors");
  assert.deepEqual(parseVisitMsg(tvVisitMsg([1.234, -2, 3.14159])).tvi, [1.23, -2, 3.14], 'the TV installer walks in on the visitors\' screens too');
  assert.equal(parseVisitMsg('hv:tvi:[1,"x",0]'), null);
});

test('kicks, junk and other emotes', () => {
  assert.deepEqual(parseVisitMsg(kickMsg('abc')), { kick: 'abc' });
  assert.deepEqual(parseVisitMsg(kickMsg('*')), { kick: '*' });
  assert.equal(parseVisitMsg('hv:lay:{not json'), null);
  assert.equal(parseVisitMsg('hv:lay:{"a":1}'), null);
  assert.equal(parseVisitMsg('wave'), null);
  assert.equal(parseVisitMsg(null), null);
});

test('one room per host; 4 / 6 / 8 / 8 people (host included) by home level', () => {
  assert.equal(homeRoom('another-seoul', 'h1'), 'another-seoul-home-h1');
  assert.notEqual(homeRoom('another-seoul', 'h1'), homeRoom('another-seoul', 'h2'));
  assert.deepEqual([1, 2, 3, 4].map(homePeople), [4, 6, 8, 8]);
});

test('a visitor asks the host to switch a TV: which piece and where, nothing else', () => {
  assert.deepEqual(parseVisitMsg(tvFlipMsg({ id: 'f-crt-tv', x: 1.2345, z: -2, ry: 1, on: true })).tv, ['f-crt-tv', 1.23, -2]);
  for (const bad of ['hv:tv:[]', 'hv:tv:["a",1]', 'hv:tv:[1,2,3]', 'hv:tv:["a","b",1]', 'hv:tv:{"id":1}', 'hv:tv:["' + 'x'.repeat(60) + '",1,2]']) assert.equal(parseVisitMsg(bad), null, bad);
  assert.ok(parseVisitMsg(tvVisitMsg([1, 2, 3])).tvi, 'the installer message still reads as its own');
});

test('a visitor whose join is slow is not sent out before they are in the room', async (c) => {
  c.mock.timers.enable({ apis: ['setTimeout'] });
  const settle = () => new Promise((r) => setImmediate(r));
  let joined, left = 0, hostHere = false;
  const hv = createHomeVisits({
    roomId: 'r', myId: 'me', t: (k) => k, shop: { toast() {} }, decor: { openGuest() {} },
    joinRoom: () => new Promise((r) => { joined = r; }), leaveStore: () => { left++; },
    others: { players: new Map(), nameOf: () => (hostHere ? 'Host' : null) },
  });
  const store = { visitHost: { net: 'h1', name: 'Host' } };
  hv.entered(store, { scene: {} });
  c.mock.timers.tick(9000); // still joining
  await settle();
  assert.equal(left, 0, 'still connecting: not sent out');
  joined(); await settle();
  hostHere = true;
  c.mock.timers.tick(7000);
  assert.equal(left, 0, 'the host is home: stays');
  hv.left(); hostHere = false;
  hv.entered(store, { scene: {} });
  joined(); await settle();
  c.mock.timers.tick(7000);
  assert.equal(left, 1, 'nobody home: back out');
  hv.entered(store, { scene: {} });
  hv.left(); joined(); await settle();
  c.mock.timers.tick(7000);
  assert.equal(left, 1, 'left while joining: no second exit');
});
