// Two panels wired to each other: one card each, the last one agreed on, and
// the one who invited picks when the time to agree runs out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TarotUI, TAROT_UI_TEXT, AGREE_MS } from '../src/ui/tarot-ui.js';
import { parseTarot, tarotMsg } from '../src/core/tarot-queue.js';

function table(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1000 });
  const wallet = { spend: () => true, confirm: (n, note, yes) => yes(), refund() {} };
  const make = (id, other, otherName) => {
    const ui = new TarotUI({
      root: { hidden: false, querySelector: () => null }, wallet, myName: () => id,
      partner: () => ({ id: other, name: otherName }),
      send: (verb, to, a, b) => { const m = parseTarot(tarotMsg(verb, to, a, b)); assert.ok(m, verb); ui.peer.heard(id, id, m); },
    });
    ui.render = () => {};
    return ui;
  };
  const host = make('Mina', 'Juno', 'Juno'), guest = make('Juno', 'Mina', 'Mina');
  host.peer = guest; guest.peer = host;
  host.invite('friend');
  guest.accept();
  const turn = () => t.mock.timers.tick(2400);
  guest.pick(3); assert.equal(host.state.picked.length, 0, 'the friend waits for the host\'s own card');
  host.pick(3); turn();
  host.pick(4); assert.equal(host.state.picked.length, 1, 'the second card is the friend\'s own');
  guest.pick(5); turn();
  assert.ok(host.choosing() && guest.choosing());
  return { host, guest, turn, tick: (ms) => t.mock.timers.tick(ms) };
}

test('tarot together: the last card turns over when both want the same one', (t) => {
  const { host, guest } = table(t);
  host.pick(7); guest.pick(7);
  assert.equal(host.state.picked.length, 2, 'nobody picks it alone');
  host.want(7); guest.want(8); guest.want(3); // (3 is taken already)
  assert.equal(guest.state.pair.theirs, 7);
  assert.equal(host.state.pair.theirs, 8);
  assert.equal(host.state.picked.length, 2);
  host.want(8);
  assert.deepEqual(host.state.taken, [3, 5, 8]);
  assert.deepEqual(guest.state.taken, [3, 5, 8]);
  assert.deepEqual(guest.state.picked, host.state.picked);
});

test('tarot together: not agreed in time, the one who invited picks', (t) => {
  const { host, guest, tick } = table(t);
  host.want(7); guest.want(8);
  tick(AGREE_MS + 500);
  assert.ok(!host.choosing() && !guest.choosing());
  guest.pick(8);
  assert.equal(guest.state.picked.length, 2);
  host.pick(9);
  assert.deepEqual(guest.state.taken, [3, 5, 9]);
  assert.deepEqual(guest.state.picked, host.state.picked);
});

test('tarot together: when one leaves, the other picks the last card', (t) => {
  const { host, guest } = table(t);
  host.close();
  assert.ok(guest.myTurn() && !guest.choosing());
  guest.pick(9);
  assert.equal(guest.state.picked.length, 3);
});

test('tarot together: the new words come in all eleven languages', () => {
  for (const k of ['agree', 'agreeWho', 'agreeRule', 'hostPick', 'hostPicking']) {
    for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar']) assert.ok(TAROT_UI_TEXT[k][l], k + ' ' + l);
  }
});
