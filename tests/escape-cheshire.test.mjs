// The rules of 「웃음이 남은 자리」's first part (core/escape-cheshire-rules.js):
// the way through, and every wrong way that must not work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEAM_LOOKS } from '../src/game/escape-cheshire-ui.js';
import { sanitizeLook, PALETTES } from '../src/data/appearance.js';
import { rules, act, flow, angleOf, trayY, BOWLS, TRAY, POUR } from '../src/core/escape-cheshire-rules.js';
import { LocalRoomEscape } from '../src/core/escape-rules.js';

const pour = (bowl, after = 0) => {
  let s = { bowl, w: 0, open: POUR.secs }, top = 0;
  for (let t = 0; t < POUR.secs + after; t += 0.05) { s = flow(s, 0.05); top = Math.max(top, s.w); }
  return { ...s, top };
};

test('only the sound, large bowl brings the far end down, and keeps it there', () => {
  for (const id of Object.keys(BOWLS)) {
    const { w } = pour(id, 10);
    const far = trayY(TRAY.half, angleOf(w));
    if (id === 'brass') assert.ok(far < 0.2, `${id}: ${far}`);
    else assert.ok(far > 2, `${id}: ${far}`);
  }
});

test('the cracked bowl levels the tray for a moment, then leaks', () => {
  const s = pour('cracked', 10);
  assert.ok(Math.abs(angleOf(s.top)) < 1e-9);
  assert.equal(s.w, 0);
});

test('weight first lifts the near end out of reach', () => {
  assert.ok(trayY(-TRAY.half, angleOf(0)) < 0.2);
  assert.ok(trayY(-TRAY.half, angleOf(1)) > 2.5);
});

test('played through, and no step can be skipped', async () => {
  const g = new LocalRoomEscape({ coins: 20000, take(n) { this.coins -= n; } }, rules);
  await g.open('cheshire');
  assert.equal((await g.begin('op', 'local')).price, 20000);
  const go = (what, arg) => g.act('local', what, arg);
  assert.equal((await go('climb')).error, 'stage'); // the chair is asked for first
  await go('tidy');
  assert.equal((await go('prop', { thing: 'cup' })).error, 'stage');
  assert.ok((await go('climb')).right);
  assert.equal((await go('through', { small: true })).error, 'stage');
  assert.equal((await go('prop', { thing: 'saucer' })).right, false);
  assert.ok((await go('prop', { thing: 'cup' })).right);
  assert.equal((await go('through', {})).error, 'stage'); // a big body does not fit
  assert.equal((await go('cross', { small: true })).error, 'stage');
  assert.ok((await go('through', { small: true })).right);
  for (const id of ['cracked', 'cup', 'basket']) {
    await go('bowl', { id }); await go('pull');
    assert.equal((await go('cross', { small: true })).error, 'stage', id);
  }
  await go('bowl', { id: 'brass' });
  assert.equal((await go('cross', { small: true })).error, 'stage');
  await go('pull'); await go('empty');
  assert.equal((await go('cross', { small: true })).error, 'stage');
  await go('pull');
  assert.equal((await go('cross', {})).error, 'stage');
  assert.ok((await go('cross', { small: true })).right);
  const { run } = await g.state();
  assert.equal(run.state, 'playing'); // (chapter 2 goes on in the same game: escape-cheshire-garden.test.mjs)
  assert.equal(run.done, 7);
});

test('a move of no name is refused', () => {
  assert.equal(act(rules.makePuzzle(), { done: 0, extra: {} }, 'fly'), null);
});

test('a team wears one dress and hair of four colours, in the order they came', () => {
  assert.deepEqual(TEAM_LOOKS.map((l) => l.dye), ['team-yellow', 'team-green', 'team-pink', 'team-blue']);
  for (const l of TEAM_LOOKS) { // (what the others are sent keeps it)
    const s = sanitizeLook({ ...l });
    assert.equal(s.model, 'dress-teahouse');
    assert.equal(s.dye, l.dye);
    assert.equal(s.hairStyle, 'bob');
    assert.ok(!Object.hasOwn(PALETTES.dye, l.dye), 'the salon does not sell it');
  }
});

test('the server file has the same numbers and knows every move and every clue', () => {
  const sql = readFileSync(new URL('../supabase/160_escape_cheshire_chapters.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`values ('cheshire', ${rules.puzzles}, array[${rules.need.join(', ')}], array[]::int[], ${rules.mins}, ${rules.mins}, ${rules.hints}, ${rules.fee}, true, false)`));
  for (const f of ['escape_make_cheshire()', 'escape_clue_cheshire(r public.escape_runs, me int, away int[])', 'escape_act_cheshire(r public.escape_runs, me int, what text, arg jsonb)']) assert.ok(sql.includes('function public.' + f), f);
  for (const what of ['tidy', 'climb', 'prop', 'through', 'bowl', 'empty', 'pull', 'cross', 'ring', 'cup', 'putcup', 'wash', 'shove', 'gate', 'strike', 'call', 'shade', 'dance', 'find', 'verdict', 'measure', 'stair', 'clock', 'drawers', 'sash', 'pullout', 'serve']) assert.ok(sql.includes(`when '${what}' then`), what);
  for (const key of Object.keys(rules.cluesFor(rules.makePuzzle(), 0, 0, 1))) assert.ok(sql.includes(`'${key}', `), key);
  const { white, dance, watch, ...fixed } = rules.makePuzzle();
  assert.equal(dance.length, 5);
  assert.ok(watch >= 8 && watch <= 136);
  assert.ok(white >= 1 && white <= 3);
  assert.deepEqual(JSON.parse(/return '(\{"ans".*\})'::jsonb/.exec(sql)[1]), fixed);
  for (const id of Object.keys(BOWLS)) assert.ok(sql.includes(`'${id}'`), id);
});

test('every pull of the cord is counted, so a teammate sees the kettle run', () => {
  const p = rules.makePuzzle();
  let extra = { tidy: true, prop: true };
  for (const n of [1, 2, 3]) { extra = act(p, { done: 3, extra }, 'pull').extra; assert.equal(rules.cluesFor(p, 3, 0, 1, { extra }).pulls, n); }
  extra = act(p, { done: 3, extra }, 'bowl', { id: 'brass' }).extra;
  assert.equal(rules.cluesFor(p, 3, 0, 1, { extra }).full, false);
});
