// Food and drinks set out on a table at home, for friends who come round
// (Yozi 2026-12-01: "put food on a table so a visiting friend can eat it").
// Like the fridge (core/fridge.js), each thing moves as it is between my bag
// or hand and the table, so nothing is made here. A visitor eats where they
// stand: a bite or a sip comes off the host's entry, and nothing ever goes
// into the visitor's bag (food has no server receipt, so it must not turn
// into a way to hand things over). Kept in mk.table (it rides in the cloud
// save) as [{ t: table key, e: entry }]. Pure logic: no three.js.
import { cleanEntry } from './bag.js';
import { fridgeable } from './fridge.js';

export const TABLE_MAX = 4; // on one table
export const TABLES_MAX = 6; // tables with food on them
const KEY = 'mk.table';
const BITES = ['coffee', 'glass', 'food']; // (these have sips; a cooked dish is one helping)

export class TableFood {
  constructor(storage = globalThis.localStorage, opts = {}) {
    this.storage = storage;
    this.opts = opts;
    let raw = [];
    try { raw = JSON.parse(storage?.getItem(KEY) || '[]'); } catch { /* broken save */ }
    this.items = [];
    for (const r of Array.isArray(raw) ? raw : []) {
      const e = cleanEntry(r?.e, opts), t = typeof r?.t === 'string' ? r.t.slice(0, 40) : '';
      if (e && fridgeable(e) && t && this.on(t).length < TABLE_MAX && this.items.length < TABLE_MAX * TABLES_MAX) this.items.push({ t, e });
    }
  }
  get empty() { return !this.items.length; }
  on(key) { return this.items.filter((r) => r.t === key).map((r) => r.e); }
  _at(key, i) { return this.items.filter((r) => r.t === key)[i] || null; }
  _room(key) { return this.on(key).length < TABLE_MAX && this.items.length < TABLE_MAX * TABLES_MAX; }
  // Bag slot i → the table. Returns null when done, or why not: 'full', 'kind', 'none'.
  putFromBag(key, bag, i) {
    const e = bag.list()[i];
    if (!e) return 'none';
    if (!fridgeable(e)) return 'kind';
    if (!this._room(key)) return 'full';
    const out = bag.take(i);
    if (!out) return 'none';
    this.items.push({ t: key, e: out });
    this._save();
    return null;
  }
  // The thing in my hand → the table (hand: { held, setHeld }).
  putFromHand(key, hand) {
    const e = hand.held;
    if (!e) return 'none';
    if (!fridgeable(e)) return 'kind';
    if (!this._room(key)) return 'full';
    const clean = cleanEntry(e, this.opts);
    if (!clean) return 'kind';
    this.items.push({ t: key, e: clean });
    hand.setHeld(null);
    this._save();
    return null;
  }
  // The table's entry i → my bag. Returns null when done, or 'bagFull' / 'none'.
  take(key, bag, i) {
    const r = this._at(key, i);
    if (!r) return 'none';
    if (!bag.add(r.e)) return 'bagFull';
    this.items.splice(this.items.indexOf(r), 1);
    this._save();
    return null;
  }
  // A visitor has some of the table's entry i: a bite or a sip of it, or the
  // whole helping. Returns the entry as it was, or null (nothing there).
  bite(key, i) {
    const r = this._at(key, i);
    if (!r) return null;
    const was = { ...r.e };
    if (BITES.includes(r.e.kind) && r.e.sips > 1) r.e = { ...r.e, sips: r.e.sips - 1 };
    else this.items.splice(this.items.indexOf(r), 1);
    this._save();
    return was;
  }
  // The tables now in the room: what stood on one that is gone moves to
  // another with room, or waits (unseen, still mine) until there is one.
  settle(keys) {
    let moved = false;
    for (const r of this.items) {
      if (keys.includes(r.t)) continue;
      const to = keys.find((k) => this.on(k).length < TABLE_MAX);
      if (to) { r.t = to; moved = true; }
    }
    if (moved) this._save();
    return moved;
  }
  _save() { try { this.storage?.setItem(KEY, JSON.stringify(this.items)); } catch { /* storage blocked */ } }
}
