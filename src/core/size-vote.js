// The vote on Seongsu Square: the city's size until now, or the new one (all
// at 1/4 of real, core/world-scale.js). One vote for each account, kept and
// checked by the server (supabase/250_size_vote.sql); it can't be changed.
// The counts come only once you have voted.
//
// This browser also remembers that it voted, so a guest who then signs in
// with another account doesn't vote twice by accident.
import { QUARTER } from './world-scale.js';

export const POLL = 'size-2026-12';
export const CHOICES = ['before', 'new']; // by index, as the server keeps them

const DONE = 'mksizevote.done'; // my choice (not "mk.": stays out of the cloud save)
const TRIED = 'mksizevote.tried'; // this browser has walked the new size
const ASKED = 'mk.sizeVoteAsked'; // answered the card about the vote (goes with the account's save)
const TRIAL = 'mk.sizeTrial'; // (sessionStorage) came to the new size from the vote
const get = (s, k) => { try { return s?.getItem(k) ?? null; } catch { return null; } };
const set = (s, k, v) => { try { if (v == null) s?.removeItem(k); else s?.setItem(k, v); } catch { /* storage blocked */ } };

const doneHere = (storage) => { const v = get(storage, DONE); return v === '0' || v === '1' ? +v : null; };
export const markTried = (storage = globalThis.localStorage) => set(storage, TRIED, '1');
export const hasTried = (storage = globalThis.localStorage) => get(storage, TRIED) === '1';

export const markAsked = (storage = globalThis.localStorage) => set(storage, ASKED, '1');
export const wasAsked = (storage = globalThis.localStorage) => get(storage, ASKED) === '1';

// Going to walk the new size, and back: the page loads again at that size.
export const onTrial = (session = globalThis.sessionStorage, quarter = QUARTER) => quarter && get(session, TRIAL) === '1';
export function trialUrl(href, on) {
  const u = new URL(href);
  u.searchParams.set('scale', on ? 'quarter' : 'now');
  u.searchParams.set('people', on ? '25' : '40');
  return u.href;
}
export function goTrial(on, loc = globalThis.location, session = globalThis.sessionStorage) {
  set(session, TRIAL, on ? '1' : null);
  loc.assign(trialUrl(loc.href, on));
}

// Every backend: state() and vote(choice) → { open, mine, counts } (counts
// null until I have voted) or { error }: 'missing' | 'network' | 'closed' | …

// In this browser only (?sizevote=1, to look at the board before it opens).
export class LocalSizeVote {
  constructor(storage = globalThis.localStorage) { this.storage = storage; }
  async state() {
    const mine = doneHere(this.storage);
    return { open: true, mine, counts: mine == null ? null : CHOICES.map((_, i) => +(i === mine)) };
  }
  async vote(choice) {
    if (!CHOICES[choice]) return { error: 'choice' };
    if (doneHere(this.storage) == null) set(this.storage, DONE, String(choice));
    return this.state();
  }
}

// On the server. cloud: the game's CloudSave (signed in, guests too).
export class SupabaseSizeVote {
  constructor(cloud, storage = globalThis.localStorage) { this.cloud = cloud; this.storage = storage; }
  _read({ data, error }) {
    if (error) return { error: error.code === 'PGRST202' || error.code === '42883' ? 'missing' : 'network' };
    if (!data) return { error: 'network' };
    if (data.status && data.status !== 'ok' && data.status !== 'already') return { error: data.status };
    return { open: !!data.open, mine: data.mine ?? doneHere(this.storage), counts: data.counts ?? null };
  }
  async state() { return this._read(await this.cloud.client.rpc('poll_state', { p_poll: POLL })); }
  async vote(choice) {
    if (!CHOICES[choice]) return { error: 'choice' };
    if (doneHere(this.storage) != null) return this.state(); // (voted from this browser, with another account)
    const r = this._read(await this.cloud.client.rpc('poll_vote', { p_poll: POLL, p_choice: choice, p_tried: hasTried(this.storage) }));
    if (!r.error && r.mine != null) set(this.storage, DONE, String(r.mine));
    return r;
  }
}
