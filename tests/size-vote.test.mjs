import './css-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CHOICES, LocalSizeVote, POLL, SupabaseSizeVote, markAsked, onTrial, trialUrl, wasAsked } from '../src/core/size-vote.js';
import { VOTE_TEXT } from '../src/ui/size-vote-text.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
// As supabase/250_size_vote.sql answers.
function fakeServer({ open = true } = {}) {
  const votes = new Map(), calls = [];
  const state = (uid) => { const mine = votes.get(uid) ?? null; return { open, mine, counts: mine == null ? null : CHOICES.map((_, i) => [...votes.values()].filter((v) => v === i).length) }; };
  const cloud = (uid) => ({ client: { rpc: async (fn, a) => {
    calls.push([fn, a]);
    if (fn === 'poll_state') return { data: state(uid), error: null };
    if (!open) return { data: { status: 'closed' }, error: null };
    const had = votes.has(uid);
    if (!had) votes.set(uid, a.p_choice);
    return { data: { status: had ? 'already' : 'ok', ...state(uid) }, error: null };
  } } });
  return { cloud, votes, calls };
}

test('the server\'s poll is the game\'s, closed at first, one vote for each account', () => {
  const sql = readFileSync(new URL('../supabase/250_size_vote.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`values ('${POLL}', ${CHOICES.length})`));
  assert.match(sql, /open boolean not null default false/);
  assert.match(sql, /primary key \(poll, user_id\)/);
  assert.match(sql, /on conflict \(poll, user_id\) do nothing/);
});

test('one vote, no change of mind, counts only after voting', async () => {
  const s = fakeServer();
  const a = new SupabaseSizeVote(s.cloud('a'), memory());
  assert.deepEqual(await a.state(), { open: true, mine: null, counts: null });
  assert.deepEqual(await a.vote(1), { open: true, mine: 1, counts: [0, 1] });
  assert.deepEqual(await a.vote(0), { open: true, mine: 1, counts: [0, 1] });
  // The same account on another device.
  assert.equal((await new SupabaseSizeVote(s.cloud('a'), memory()).vote(0)).mine, 1);
  assert.deepEqual([...s.votes], [['a', 1]]);
});

test('another account in a browser that voted does not vote again', async () => {
  const s = fakeServer(), browser = memory();
  await new SupabaseSizeVote(s.cloud('guest'), browser).vote(0);
  const r = await new SupabaseSizeVote(s.cloud('google'), browser).vote(1);
  assert.equal(r.mine, 0);
  assert.equal(s.votes.size, 1);
});

test('closed, not set up or a bad pick: no vote', async () => {
  assert.deepEqual(await new SupabaseSizeVote(fakeServer({ open: false }).cloud('a'), memory()).vote(0), { error: 'closed' });
  const none = { client: { rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) } };
  assert.deepEqual(await new SupabaseSizeVote(none, memory()).state(), { error: 'missing' });
  assert.deepEqual(await new LocalSizeVote(memory()).vote(2), { error: 'choice' });
});

test('to the new size and back, keeping the rest of the address', () => {
  const there = trialUrl('https://moduseoul.com/?ref=Yozi', true);
  assert.equal(there, 'https://moduseoul.com/?ref=Yozi&scale=quarter&people=25');
  assert.equal(trialUrl(there, false), 'https://moduseoul.com/?ref=Yozi&scale=now&people=40');
  const s = memory();
  s.setItem('mk.sizeTrial', '1');
  assert.equal(onTrial(s, true), true);
  assert.equal(onTrial(s, false), false);
});

test('the card is answered once for the account: its mark is in the save', () => {
  const s = memory();
  assert.equal(wasAsked(s), false);
  markAsked(s);
  assert.equal(wasAsked(s), true);
  assert.equal(s.getItem('mk.sizeVoteAsked'), '1');
});

test('every text is in every language, and every photo is there', () => {
  for (const [k, v] of Object.entries(VOTE_TEXT)) for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'th', 'vi', 'ar']) {
    assert.ok(v[l], `${k}: ${l}`);
    for (const slot of v.en.match(/\{\w+\}/g) || []) assert.ok(v[l].includes(slot), `${k}: ${l} ${slot}`);
  }
  for (const c of CHOICES) for (const i of [1, 2]) assert.ok(existsSync(new URL(`../public/assets/vote/${c}-${i}.webp`, import.meta.url)));
});
