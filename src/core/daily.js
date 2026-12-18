// (2026-12-14: the game's daily missions are now 「오늘의 사람 찾기」,
// core/today-people.js. The check-in below is unchanged; the five missions
// here are still counted, quietly, but no longer shown or paid.)
// Daily check-in and five daily missions, so there is a reason to come back
// each day (a stamp tour would end once it is complete): three easy ones and
// two challenge missions that take real effort (about 10-15 minutes). Every
// mission pays ₩30,000 whatever it is, and a visit to a place with a fare
// (the cable car) pays the fare on top (Yozi 2026-11-19). No all-done bonus.
//
// Missions are picked from today's date, so everyone gets the same five on
// the same day. Progress lives in this browser for now (like the wallet);
// before rewards are worth anything, move it to the server.
import { seededRandom } from './geom.js';
import { onceId } from './wallet.js';

const KEY = 'mk.daily';
// Won. The daily check-in is the day's travel support money (여행지원금):
// it grows with the streak, day 1 to day 7, then starts over.
export const CHECK_IN = [10000, 20000, 30000, 40000, 50000, 60000, 70000];
export const checkInPay = (day) => CHECK_IN[(Math.max(1, day) - 1) % CHECK_IN.length];
export const REWARD = { checkIn: CHECK_IN[0], week: CHECK_IN[6], mission: 30000 };
// Challenge missions: [type, how many]. Two different ones a day.
//   fish    catch fish (any kind)
//   job     part-time shifts (convenience store, serving, delivery runs)
//   cook    finish cooking classes
//   square  finish square missions (guide quests)
export const HARD_MISSIONS = [['fish', 30], ['job', 3], ['cook', 2], ['square', 3]]; // (10 fish took 4 minutes: too easy)
export const HARD_PER_DAY = 2;
// Events that count for another mission type: a delivery run is a shift too.
const ALIAS = { delivery: 'job' };
// Places a visit costs money at: the mission pays the fare on top, so going
// there is never a loss (core/cablecar.js CABLE.fare; a test keeps them equal).
export const VISIT_FARE = { 'namsan-sky-cable': 15000, 'dice-and-tea': 5000 }; // (the board game café's pass: core/board-pass.js)

// Local calendar date, YYYY-MM-DD.
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function prevDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

// Small deterministic RNG from a string (same day -> same missions).
const rng = seededRandom;

// pool: { npcs: [name], stores: [{ id, pets }] }
// Mission: { id, type, target?, need, n }
export function missionsFor(day, pool) {
  const r = rng('mk-' + day);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const list = [];
  if (pool.npcs.length) list.push({ type: 'talk', target: pick(pool.npcs), need: 1 });
  if (pool.stores.length) list.push({ type: 'visit', target: pick(pool.stores).id, need: 1 });
  const extra = ['sit', 'bike', 'emote', 'square', 'square']; // square: finish a square mission
  if (pool.stores.some((s) => s.pets)) extra.push('pet', 'pet'); // the pet cafés are popular
  const third = pick(extra);
  list.push({ type: third, need: 1 });
  list.push(...hardFor(day, third));
  for (const m of list) {
    if (m.type === 'emote') m.need = 3;
    m.id = m.type + ':' + (m.target || '');
    m.n = 0;
  }
  return list;
}

// Today's challenge missions; never the same kind as the easy third mission
// (a square mission), so one action doesn't tick two of them.
export function hardFor(day, easyType) {
  const r = rng('mk-hard-' + day);
  const left = HARD_MISSIONS.filter(([type]) => type !== easyType);
  const out = [];
  while (out.length < HARD_PER_DAY && left.length) {
    const [type, need] = left.splice(Math.floor(r() * left.length), 1)[0];
    out.push({ type, need, hard: true });
  }
  return out;
}
// What finishing this mission pays: ₩30,000, plus the fare of a paid place.
export const missionPay = (m) => REWARD.mission + ((m.type === 'visit' && VISIT_FARE[m.target]) || 0);

function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; }
}
function write(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
}

export class Daily {
  // wallet: { add(n) }; pool: see missionsFor; opts.quiet: missions are
  // counted but pay nothing (the game's missions are now today's
  // people, core/today-people.js, which pay in their place; the counting
  // stays for the checks that walking into a place is a visit).
  constructor(wallet, pool, now = () => new Date(), opts = {}) {
    this.quiet = !!opts.quiet;
    this.wallet = wallet;
    this.pool = pool;
    this.now = now;
    this.s = read();
    this.listeners = [];
    this._roll();
  }

  // Start a new day's missions when the date changes.
  _roll() {
    const today = dayKey(this.now());
    if (this.s.day !== today || !Array.isArray(this.s.missions)) {
      this.s.day = today;
      this.s.missions = missionsFor(today, this.pool);
      this.s.bonus = false;
      write(this.s);
    } else if (!this._checked) { this._addHard(today); this._repair(today); }
    this._checked = true;
    return today;
  }

  // Today's missions were saved before there were challenge missions: add
  // today's two at the end (their op ids use the list position, 3 and 4).
  _addHard(today) {
    if (this.s.missions.some((m) => m.hard)) return;
    const fresh = missionsFor(today, this.pool).filter((m) => m.hard && !this.s.missions.some((x) => x.type === m.type));
    if (!fresh.length) return;
    this.s.missions.push(...fresh);
    write(this.s);
  }

  // Today's missions were saved before the map changed: a person or shop
  // they name may be gone (renamed, moved away). Swap an unfinished one
  // like that for today's fresh pick of the same kind, so it can be done.
  _repair(today) {
    const has = { talk: (t) => this.pool.npcs.includes(t), visit: (t) => this.pool.stores.some((s) => s.id === t) };
    const fresh = missionsFor(today, this.pool);
    let changed = false;
    this.s.missions = this.s.missions.map((m) => {
      if (!has[m.type] || m.n >= m.need || has[m.type](m.target)) return m;
      const f = fresh.find((x) => x.type === m.type);
      changed = true;
      return f ? { ...f } : { ...m, n: m.need }; // nothing left to pick: count it as done
    });
    if (changed) write(this.s);
  }

  get missions() { this._roll(); return this.s.missions; }
  get streak() { return this.s.streak || 0; }
  checkedInToday() { return this.s.last === this._roll(); }
  // Day in the 7-day row that today's check-in is (or would be): 1..7.
  weekDay() {
    const today = this._roll();
    const cont = this.s.last === today || this.s.last === prevDay(today);
    const streak = cont ? this.streak : 0;
    const n = this.s.last === today ? streak : streak + 1;
    return ((n - 1) % 7) + 1;
  }
  allDone() { return this.missions.every((m) => m.n >= m.need); }
  // Something to see: no check-in yet today.
  hasNews() { return !this.checkedInToday(); }

  // Returns the coins earned (0 if already checked in today).
  checkIn() {
    const today = this._roll();
    if (this.s.last === today) return 0;
    this.s.streak = this.s.last === prevDay(today) ? (this.s.streak || 0) + 1 : 1;
    this.s.last = today;
    this.s.total = (this.s.total || 0) + 1;
    write(this.s);
    const coins = checkInPay(this.s.streak);
    this.wallet.add(coins, { k: 'ledger.checkIn' }, { r: 'checkin', once: 'checkin:' + today });
    this._emit();
    return coins;
  }

  // Report something the player did; returns { mission, coins, bonus } when
  // that finished a mission, else null. type: talk|visit|pet|sit|bike|emote|square|fish|job|delivery|cook
  record(type, target = '') {
    this._roll();
    const types = ALIAS[type] ? [type, ALIAS[type]] : [type];
    const m = this.s.missions.find((x) => types.includes(x.type) && x.n < x.need && (!x.target || x.target === target));
    if (!m) return null;
    m.n += 1;
    if (m.n < m.need) { write(this.s); this._emit(); return null; }
    const coins = missionPay(m), bonus = false; // (no all-done bonus since 2026-11-19)
    write(this.s);
    if (!this.quiet) this.wallet.add(coins, { k: 'ledger.mission' }, { r: 'mission', once: 'mission:' + this.s.day + ':' + this.s.missions.indexOf(m) });
    this._emit();
    return { mission: m, coins, bonus };
  }

  // The fixed op ids today's check-in and missions are paid with
  // (see checkIn and record): the server pays each once.
  paidIds() {
    const today = this._roll();
    return { checkIn: onceId('checkin:' + today), missions: this.s.missions.map((_, i) => onceId('mission:' + today + ':' + i)) };
  }
  // What the server already paid today (op ids, from another device or
  // before this device's copy of the save caught up): count those as done
  // here, so the game never pays them again on screen only to take the
  // money back when the server says no (쀼쀼 2026-12-14: +70,000, then
  // -70,000 "balance matched"). Returns true if anything changed.
  fromServer(paid) {
    const ids = this.paidIds(), today = this._roll();
    let changed = false;
    if (paid.has(ids.checkIn) && this.s.last !== today) {
      this.s.streak = this.s.last === prevDay(today) ? (this.s.streak || 0) + 1 : 1;
      this.s.last = today;
      this.s.total = (this.s.total || 0) + 1;
      changed = true;
    }
    this.s.missions.forEach((m, i) => {
      if (m.n < m.need && paid.has(ids.missions[i])) { m.n = m.need; changed = true; }
    });
    if (changed) { write(this.s); this._emit(); }
    return changed;
  }

  onChange(f) { this.listeners.push(f); }
  _emit() { this.listeners.forEach((f) => f()); }
}
