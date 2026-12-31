// Escape rooms (방탈출): the rules, and where a game is kept. The first
// room is the Euljiro basement, a closed print shop: "the last print"
// (core/escape-press.js, game/escape-room.js). One to four players, 25
// minutes, three rooms, ten puzzles (bit k of a game's `done`):
//   0 the plate's mirrored digits → the desk drawer
//   1 the page layout's blanks → the filing cabinet
//   2 the key, behind the thing the owner's note shows → the workshop
//   3 the order against the proof: the wrong lines → the toolbox
//   4 the four inks, loaded in the press's order
//   5 the type, set backwards
//   6 the torn order's six pieces: its number → the basement door
//   7 run the press: three steps in the manual's order, then both levers
//   8 the dispatch ledger: the one line that fits → the safe
//   9 the four stamps in the order of the work → the back door, out
// NEED says what each needs first; 3 to 6 can be done in any order. A
// team's clues are dealt out between its members (piece i is member
// i mod n's), so they have to talk.
//
// Signed in, the server makes the answers, deals the clues and judges every
// try (supabase/116_escape.sql: the browser never holds an answer it could
// not see). LocalEscape is the same game with no server: alone, and nothing
// is kept from it (no keepsake, no record).
//
// Not in the first download: it comes with game/escape-room.js.

export const ESCAPE = { fee: 5000, mins: 25, hints: 6, max: 4, waitMs: 2000, leverMs: 3000, soloLeverMs: 15000 };
// The Seongsu room's words: English and the language in use only (zht reads zh).
const SEONGSU_LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar'];
function seongsuWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/seongsu/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The second Gangnam room's words, the same way.
const JEWEL_LANGS = SEONGSU_LANGS;
function jewelWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/jewel/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && JEWEL_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The rooms: the store each is in and its keepsake. Any room but the first
// also has load(): () => import() of its own part, { rules, createUi }
// (rules: see LocalRoomEscape; createUi: see roomApi in game/escape-room.js),
// and its builder in core/interior.js (ESCAPE_BUILD).
// The secret study's words, the same way.
function studyWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/study/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// Seoul Station's last train's words, the same way.
function trainWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/train/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// Steel Prison's words, the same way.
function prisonWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/prison/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The masquerade's words, the same way.
function masqueWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/masque/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The hotel's words, the same way.
function doubleWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/double/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The clothes mall's words, the same way.
function mannequinWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/mannequin/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
// The tea house's words, the same way (a language without its file yet reads English).
function cheshireWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/escape/cheshire/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && SEONGSU_LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => (mine ? { en, [l]: mine } : { en }));
}
export const ESCAPE_ROOMS = {
  press: { store: 'eulji-press-escape', item: 'escape-press-proof' },
  shaman: { store: 'bukchon-shrine-escape', item: 'escape-shaman-charm', load: () => Promise.all([import('./escape-shaman-rules.js'), import('../game/escape-shaman-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: a.strings })) },
  hongdae: { store: 'hongdae-club-escape', item: 'escape-hongdae-setlist', load: () => Promise.all([import('./escape-hongdae-rules.js'), import('../game/escape-hongdae-ui.js'), import('../i18n/escape/hongdae.js')]).then(([a, b, c]) => ({ rules: a.rules, createUi: b.createUi, strings: c.strings })) },
  seongsu: { store: 'seongsu-popup-escape', item: 'escape-golden-bori', load: () => Promise.all([import('./escape-seongsu-rules.js'), import('../game/escape-seongsu-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: seongsuWords })) },
  gangnam: { store: 'gangnam-gallery-escape', item: 'escape-gangnam-frame', load: () => Promise.all([import('./escape-gangnam-rules.js'), import('../game/escape-gangnam-ui.js'), import('../i18n/escape/gangnam.js')]).then(([a, b, c]) => ({ rules: a.rules, createUi: b.createUi, strings: c.strings })) },
  jewel: { store: 'gangnam-gallery-jewel', item: 'escape-jewel-case', load: () => Promise.all([import('./escape-jewel-rules.js'), import('../game/escape-jewel-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: jewelWords })) },
  study: { store: 'myeongdong-study-escape', item: 'escape-study-bookcase', load: () => Promise.all([import('./escape-study-rules.js'), import('../game/escape-study-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: studyWords })) },
  train: { store: 'seoul-last-train-escape', item: 'escape-train-board', load: () => Promise.all([import('./escape-train-rules.js'), import('../game/escape-train-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: trainWords })) }, // (entered from the station's route map: game/last-train-entry.js)
  prison: { store: 'itaewon-prison-escape', item: 'escape-prison-spoon', load: () => Promise.all([import('./escape-prison-rules.js'), import('../game/escape-prison-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: prisonWords })) },
  masque: { store: 'jamsil-masque-escape', item: 'escape-masque-mask', load: () => Promise.all([import('./escape-masque-rules.js'), import('../game/escape-masque-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: masqueWords })) },
  double: { store: 'myeongdong-double-escape', item: 'escape-double-turtle', load: () => Promise.all([import('./escape-double-rules.js'), import('../game/escape-double-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: doubleWords })) },
  mannequin: { store: 'dongdaemun-mannequin-escape', item: 'escape-mannequin-doll', load: () => Promise.all([import('./escape-mannequin-rules.js'), import('../game/escape-mannequin-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: mannequinWords })) },
  // Chapter 1, open to all: no keepsake yet, so not in the notebook's list.
  cheshire: { store: 'cheshire-tea-escape', item: null, trial: true, load: () => Promise.all([import('./escape-cheshire-rules.js'), import('../game/escape-cheshire-ui.js')]).then(([a, b]) => ({ rules: a.rules, createUi: b.createUi, strings: cheshireWords })) },
};
export const PUZZLES = 10;
export const NEED = [0, 1, 2, 4, 4, 4, 4, 56, 64, 384];
export const LOCKS = [0, 1, 3, 4, 5, 6, 8, 9];
export const INKS = ['C', 'M', 'Y', 'K'];
export const INK_COLOR = { C: '#22b8cf', M: '#e64980', Y: '#fcc419', K: '#2a2d31' };
export const KEY_PROPS = ['calendar', 'apron', 'radio', 'phone', 'trash']; // (the office: where the key may be)
export const PIECE_PROPS = ['machine', 'inks', 'fuse', 'rolls', 'cutter', 'workbench', 'cart', 'lunch']; // (the workshop: six hide a piece)
export const STEPS = ['power', 'paper', 'forme'];
export const WORDS = ['SEOUL', 'EULJI', 'PRINT', 'HANOK', 'MODU'];
const POOLS = [['100', '250', '300', '500', '750'], ['A4', 'A5', 'A6', 'B5'], ['12.08', '12.16', '12.18', '12.24'], ['1', '2', '4'], ['8', '12', '16'], ['80', '100', '120']];

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
export const has = (done, k) => ((done >> k) & 1) === 1;
// Open to work on: not done, and what it needs is.
export const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// The same for any room: need[k] = the bits puzzle k needs done first.
export const readyIn = (need, done, k) => !has(done, k) && (done & need[k]) === need[k];
// Presses that must come close together (a room's rules.act; the server's
// escape_together): extra[key] keeps when each spot was pressed and by
// whom. → { extra, open, ms }: open when all `spots` were pressed within
// teamMs of each other by different members, or, alone, within soloMs.
export function together(extra, key, spot, me, n, spots, teamMs, soloMs, now) {
  const a = { ...(extra?.[key] || {}), [spot]: { at: now, by: me } };
  const ms = n <= 1 ? soloMs : teamMs;
  const live = Object.entries(a).filter(([i, v]) => +i >= 0 && +i < spots && v.at >= now - ms);
  const open = live.length === spots && (n <= 1 || new Set(live.map(([, v]) => v.by)).size === Math.min(spots, n));
  return { extra: { ...(extra || {}), [key]: a }, open, ms };
}

// A team's answers (the server's are made the same way: escape_make).
export function makePuzzle(rnd = Math.random) {
  const digit = () => Math.floor(rnd() * 10);
  const plate = [digit(), digit(), digit(), digit()];
  const stamps = [digit(), digit(), digit(), digit()];
  // A sheet of N pages: the two numbers side by side add up to N + 1.
  const pagesN = pick([8, 12, 16], rnd);
  const rows = [[pagesN, 1], [2, pagesN - 1], [pagesN - 2, 3], [4, pagesN - 3]];
  let a1 = '';
  for (const i of shuffle([0, 1, 2, 3], rnd).slice(0, 2).sort()) {
    const j = Math.floor(rnd() * 2);
    a1 += rows[i][j];
    rows[i][j] = 0;
  }
  const wrong = shuffle([0, 1, 2, 3, 4, 5], rnd).slice(0, 2 + Math.floor(rnd() * 2)).sort();
  const order = POOLS.map((pool, i) => (i === 4 ? String(pagesN) : pick(pool, rnd)));
  const proof = order.map((v, i) => (wrong.includes(i) ? pick(POOLS[i].filter((x) => x !== v), rnd) : v));
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);
  const tins = shuffle(INKS, rnd).map((ink, i) => ({ ink, num: nums[i] }));
  const inkSeq = shuffle(INKS, rnd);
  const word = pick(WORDS, rnd);
  const no = 100 + Math.floor(rnd() * 900), no2 = no > 500 ? no - 2 : no + 2;
  const qty2 = pick(POOLS[0].filter((x) => x !== order[0]), rnd), size2 = pick(POOLS[1].filter((x) => x !== order[1]), rnd);
  const memo = pick(KEY_PROPS, rnd);
  const stores = shuffle(Array.from({ length: 900 }, (_, i) => 100 + i), rnd).slice(0, 6);
  const ledger = shuffle([[no, order[0], order[1]], [no2, order[0], order[1]], [no, qty2, order[1]], [no, order[0], size2], [no2, qty2, order[1]], [no, qty2, size2]]
    .map(([n, qty, size], i) => ({ no: n, qty, size, store: stores[i] })), rnd);
  return {
    plate, pagesN, rows, stamps, memo, order, proof, tins,
    seq: inkSeq.map((ink) => tins.find((x) => x.ink === ink).num),
    word, tiles: shuffle(word.split(''), rnd), hide: shuffle(PIECE_PROPS, rnd).slice(0, 6), manual: shuffle(STEPS, rnd), ledger,
    ans: [plate.join(''), a1, memo, wrong.map((i) => i + 1).join(''), inkSeq.join(''), word.split('').reverse().join(''), String(no), null, String(stores[0]), stamps.join('')],
  };
}

// My pieces of the clues of every puzzle reached: member `me` of n (away:
// members whose pieces everyone sees). A piece that is not mine is null.
export function cluesFor(p, done, me, n, { away = [], found = [] } = {}) {
  const mine = (i) => i % n === me || away.includes(i % n);
  const deal = (a) => a.map((x, i) => (mine(i) ? x : null));
  const out = { plate: deal(p.plate), stamps: {} };
  if (has(done, 0)) { out.pages = { n: p.pagesN, rows: deal(p.rows) }; out.stamps.in = p.stamps[0]; }
  if (has(done, 1)) { out.memo = p.memo; out.stamps.set = p.stamps[1]; }
  if (has(done, 2)) {
    const got = (i) => found.includes(p.hide[i]);
    Object.assign(out, {
      order: mine(0) ? p.order : null, proof: mine(1) ? p.proof : null, tins: deal(p.tins), seq: mine(n - 1) ? p.seq : null,
      word: mine(0) ? p.word : null, tiles: p.tiles, found: [...found],
      slip: { no: [0, 1, 2].map((i) => (got(i) ? p.ans[6][i] : null)), qty: got(3) ? p.order[0] : null, size: got(4) ? p.order[1] : null },
    });
  }
  if (has(done, 3)) { out.manual = p.manual; out.stamps.proof = p.stamps[2]; }
  if (has(done, 6)) out.ledger = deal(p.ledger);
  if (has(done, 7)) out.stamps.print = p.stamps[3];
  return out;
}

export const starsFor = (hints) => (hints === 0 ? 3 : hints <= 3 ? 2 : 1);
export const clockText = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// A game with no server: alone, in this browser. The same answers come
// back as the server's would (the shape of escape_state's reply).
export class LocalEscape {
  constructor(wallet, { now = () => Date.now(), rnd = Math.random } = {}) {
    Object.assign(this, { wallet, now, rnd });
    this.shared = false;
    this.run = null;
  }
  _view() {
    const r = this.run;
    if (!r) return null;
    if (r.state === 'playing' && this.now() >= r.endsAt) r.state = 'fail';
    const on = r.state === 'playing';
    return {
      id: r.id, room: r.room, state: r.state, leader: true, me: 0, quit: false, paid: true, names: [''], n: 1,
      done: r.done, unlocked: !!r.unlocked, lens: on ? r.puz.ans.map((x, k) => (LOCKS.includes(k) ? String(x).length : null)) : null, step: r.step, tries: r.tries, hints: r.hints, hint_max: ESCAPE.hints, hint_lv: [...r.hintLv], ends_at: r.endsAt,
      wait_ms: Math.max(0, r.waitUntil - this.now()),
      levers: r.leverAt.map((at) => at != null && this.now() - at < ESCAPE.soloLeverMs),
      clue: on ? cluesFor(r.puz, r.done, 0, 1, { found: r.found }) : null,
      reveal: on ? Object.fromEntries(r.hintLv.map((lv, k) => [k, lv >= 3 ? (k === 7 ? r.puz.manual : r.puz.ans[k]) : null]).filter(([, v]) => v != null)) : null,
      result: r.state === 'clear' ? { ms: r.ms, stars: starsFor(r.hints), hints: r.hints, team: 1, tries: r.tries, first: false } : null,
    };
  }
  // The lobby's record board: nothing to show without the server.
  async board() { return { status: 'ok', local: true, teams: 0, top: [], mine: null }; }
  async state() {
    return { open: true, local: true, fee: ESCAPE.fee, mins: ESCAPE.mins, now: this.now(), cleared: false, best_ms: null, lobbies: [], run: this._view() };
  }
  _fresh(room) {
    return { id: 'local', room, state: 'lobby', done: 0, step: 0, found: [], tries: 0, hints: 0, hintLv: Array(PUZZLES).fill(0), endsAt: 0, waitUntil: 0, leverAt: [null, null] };
  }
  async open(room) {
    this.run = this._fresh(room);
    return { run: 'local' };
  }
  async join() { return { error: 'gone' }; }
  async leave() {
    if (this.run?.state === 'playing') this.run.state = 'fail';
    else this.run = null;
    return {};
  }
  async begin(_op, _run, note) {
    const r = this.run;
    if (!r || r.state !== 'lobby') return { error: 'gone' };
    if (this.wallet.coins < ESCAPE.fee) return { error: 'poor' };
    this.wallet.take(ESCAPE.fee, note);
    Object.assign(r, this._fresh(r.room), { state: 'playing', puz: makePuzzle(this.rnd), startedAt: this.now(), endsAt: this.now() + ESCAPE.mins * 60000 });
    return { run: r.id, price: ESCAPE.fee };
  }
  async enter() { return { price: 0 }; }
  _playing() {
    const r = this.run;
    if (!r || r.state !== 'playing') return null;
    if (this.now() >= r.endsAt) { r.state = 'fail'; return null; }
    return r;
  }
  async tryLock(_run, k, answer) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (!LOCKS.includes(k)) return { error: 'bad' };
    if (!ready(r.done, k)) return { error: 'stage', done: r.done };
    if (this.now() < r.waitUntil) return { error: 'wait', wait_ms: r.waitUntil - this.now() };
    if (String(answer) === r.puz.ans[k]) {
      r.done |= 1 << k;
      if (k === 9) { r.state = 'clear'; r.ms = this.now() - r.startedAt; }
      return { right: true, done: r.done };
    }
    r.tries += 1;
    const wait = r.tries % 5 === 0 ? 10000 : ESCAPE.waitMs;
    r.waitUntil = this.now() + wait;
    return { right: false, done: r.done, wait_ms: wait };
  }
  // (operators' master key, supabase/127: the next puzzle opened without its answer; here, a game on this device only)
  async master() {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    const k = [...Array(PUZZLES).keys()].find((i) => !has(r.done, i) && ready(r.done, i));
    if (k == null) return { error: 'stage', done: r.done };
    r.done |= 1 << k;
    if (k === 2) r.unlocked = true;
    if (k === 7) r.step = 3;
    if (r.done === (1 << PUZZLES) - 1) { r.state = 'clear'; r.ms = this.now() - r.startedAt; }
    return { k, done: r.done };
  }
  async search(_run, prop) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    let key = false, piece = false;
    if ((r.done & 6) === 2 && prop === r.puz.memo) { key = true; r.done |= 4; }
    else if (has(r.done, 2) && r.puz.hide.includes(prop) && !r.found.includes(prop)) { piece = true; r.found.push(prop); }
    return { key, piece, found: r.found.length, done: r.done };
  }
  // Use something from the bag: the key, on the workshop door.
  async use(_run, item) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (item !== 'key' || !has(r.done, 2)) return { error: 'stage', done: r.done };
    r.unlocked = true;
    return { used: true, done: r.done };
  }
  async step(_run, what) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if ((r.done & 56) !== 56 || has(r.done, 7)) return { error: 'stage', done: r.done };
    if (r.step >= 3) return { right: true, step: 3 };
    if (what === r.puz.manual[r.step]) { r.step += 1; return { right: true, step: r.step }; }
    r.step = 0;
    return { right: false, step: 0 };
  }
  async lever(_run, i) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (r.step < 3 || has(r.done, 7)) return { error: 'stage', done: r.done };
    r.leverAt[i] = this.now();
    const open = r.leverAt.every((at) => at != null) && Math.abs(r.leverAt[0] - r.leverAt[1]) <= ESCAPE.soloLeverMs;
    if (open) r.done |= 128;
    return { open, done: r.done, ms: ESCAPE.soloLeverMs, two: false };
  }
  async act() { return { error: 'bad' }; } // (the first room's moves have their own names)
  async hint(_run, k) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (!(k >= 0 && k < PUZZLES)) return { error: 'bad' };
    if (!ready(r.done, k)) return { error: 'stage', done: r.done };
    if (r.hintLv[k] >= 3) return { k, level: 3, hints: r.hints };
    if (r.hints >= ESCAPE.hints) return { error: 'none', level: r.hintLv[k] };
    r.hints += 1;
    r.hintLv[k] += 1;
    return { k, level: r.hintLv[k], hints: r.hints };
  }
}

// A game of any room but the first with no server: alone, in this browser.
// rules (the room's own module; the server's functions do the same, see
// supabase/120_escape_rooms.sql):
//   { id, puzzles, need[], locks[], mins, minsSolo?, hints?, fee?, fire?,
//     makePuzzle(rnd) → p ({ ans: [...], reveal?: [...], ... }),
//     cluesFor(p, done, me, n, { away, extra }) → what member `me` may see,
//     check?(p, k, answer, { extra, n }) → true | false | { right, penalty_ms?, lock_ms?, extra? },
//     act?(p, { done, extra, me, n, now }, what, arg) → { status?, set_done?, extra?, wrong?, penalty_ms?, lock_ms?, ... } }
// check and act change nothing themselves: what they answer is kept here.
export class LocalRoomEscape extends LocalEscape {
  constructor(wallet, rules, opts) {
    super(wallet, opts);
    this.rules = rules;
  }
  get _fee() { return this.rules.fee ?? ESCAPE.fee; }
  get _mins() { return this.rules.minsSolo ?? this.rules.mins ?? ESCAPE.mins; }
  get _all() { return (1 << this.rules.puzzles) - 1; }
  _view() {
    const r = this.run, R = this.rules;
    if (!r) return null;
    if (r.state === 'playing' && this.now() >= r.endsAt) r.state = 'fail';
    const on = r.state === 'playing';
    return {
      id: r.id, room: r.room, state: r.state, leader: true, me: 0, quit: false, paid: true, names: [''], n: 1,
      done: r.done, tries: r.tries, hints: r.hints, hint_max: R.hints ?? ESCAPE.hints, hint_lv: [...r.hintLv], ends_at: r.endsAt,
      lens: on ? r.puz.ans.map((x, k) => (R.locks.includes(k) && typeof x === 'string' ? x.length : null)) : null,
      wait_ms: Math.max(0, r.waitUntil - this.now()),
      clue: on ? R.cluesFor(r.puz, r.done, 0, 1, { away: [], extra: r.extra }) : null,
      reveal: on ? Object.fromEntries(r.hintLv.map((lv, k) => [k, lv >= 3 ? (r.puz.reveal?.[k] ?? r.puz.ans[k]) : null]).filter(([, v]) => v != null)) : null,
      result: r.state === 'clear' ? { ms: r.ms, stars: starsFor(r.hints), hints: r.hints, team: 1, tries: r.tries, first: false } : null,
    };
  }
  async state() {
    return { open: true, local: true, fee: this._fee, mins: this._mins, now: this.now(), cleared: false, best_ms: null, lobbies: [], run: this._view() };
  }
  _fresh(room) {
    return { id: 'local', room, state: 'lobby', done: 0, extra: {}, tries: 0, hints: 0, hintLv: Array(this.rules.puzzles).fill(0), endsAt: 0, waitUntil: 0 };
  }
  async begin(_op, _run, note) {
    const r = this.run;
    if (!r || r.state !== 'lobby') return { error: 'gone' };
    if (this.wallet.coins < this._fee) return { error: 'poor' };
    this.wallet.take(this._fee, note);
    Object.assign(r, this._fresh(r.room), { state: 'playing', puz: this.rules.makePuzzle(this.rnd), startedAt: this.now(), endsAt: this.now() + this._mins * 60000 });
    return { run: r.id, price: this._fee };
  }
  // What a check or a move answered, kept: the puzzles done, the room's own state, the clock, the tries.
  _keep(r, j, bits) {
    if (j.extra) r.extra = j.extra;
    r.done |= bits & this._all;
    if (j.penalty_ms > 0) r.endsAt -= Math.min(j.penalty_ms, 600000);
    if (j.ends_ms > 0) r.endsAt = this.now() + Math.min(j.ends_ms, 600000); // (a room's own last countdown: 「서울의 달」's alarm; on the server the room's function sets it)
    if (r.done === this._all && r.state === 'playing') { r.state = 'clear'; r.ms = this.now() - r.startedAt; }
  }
  async master() {
    const r = this._playing(), R = this.rules;
    if (!r) return { error: 'gone' };
    const k = [...Array(R.puzzles).keys()].find((i) => !has(r.done, i) && readyIn(R.need, r.done, i));
    if (k == null) return { error: 'stage', done: r.done };
    this._keep(r, {}, 1 << k);
    return { k, done: r.done };
  }
  async tryLock(_run, k, answer) {
    const r = this._playing(), R = this.rules;
    if (!r) return { error: 'gone' };
    if (!R.locks.includes(k) || answer == null || String(answer).length > 64) return { error: 'bad' };
    if (!readyIn(R.need, r.done, k)) return { error: 'stage', done: r.done };
    if (this.now() < r.waitUntil) return { error: 'wait', wait_ms: r.waitUntil - this.now() };
    let j = R.check ? R.check(r.puz, k, String(answer), { extra: r.extra, n: 1 }) : String(answer) === r.puz.ans[k];
    if (typeof j !== 'object' || !j) j = { right: !!j };
    if (j.right) { this._keep(r, { extra: j.extra }, 1 << k); return { right: true, done: r.done }; }
    r.tries += 1;
    const wait = Math.max(r.tries % 5 === 0 ? 10000 : ESCAPE.waitMs, Math.min(j.lock_ms || 0, 600000));
    r.waitUntil = this.now() + wait;
    this._keep(r, j, 0);
    return { right: false, done: r.done, wait_ms: wait, penalty_ms: Math.max(0, Math.min(j.penalty_ms || 0, 600000)) };
  }
  async act(_run, what, arg = {}) {
    const r = this._playing(), R = this.rules;
    if (!r) return { error: 'gone' };
    if (!R.act) return { error: 'bad' };
    const j = R.act(r.puz, { done: r.done, extra: r.extra, me: 0, n: 1, now: this.now() }, what, arg);
    if (!j) return { error: 'bad' };
    const { extra, set_done: bits = 0, status = 'ok', ...out } = j;
    if (status !== 'ok') return { ...out, error: status, done: r.done };
    if (j.wrong) r.tries += 1;
    if (j.lock_ms > 0) r.waitUntil = this.now() + Math.min(j.lock_ms, 600000);
    this._keep(r, { extra, penalty_ms: j.penalty_ms, ends_ms: j.ends_ms }, bits);
    return { ...out, done: r.done };
  }
  async hint(_run, k) {
    const r = this._playing(), R = this.rules;
    if (!r) return { error: 'gone' };
    if (!(k >= 0 && k < R.puzzles)) return { error: 'bad' };
    if (!readyIn(R.need, r.done, k)) return { error: 'stage', done: r.done };
    if (r.hintLv[k] >= 3) return { k, level: 3, hints: r.hints };
    if (r.hints >= (R.hints ?? ESCAPE.hints)) return { error: 'none', level: r.hintLv[k] };
    r.hints += 1;
    r.hintLv[k] += 1;
    return { k, level: r.hintLv[k], hints: r.hints };
  }
  async search() { return { error: 'bad' }; }
  async use() { return { error: 'bad' }; }
  async step() { return { error: 'bad' }; }
  async lever() { return { error: 'bad' }; }
}

// The server's game (supabase/116_escape.sql).
export class SupabaseEscape {
  constructor(cloud, wallet) {
    Object.assign(this, { cloud, wallet });
    this.shared = true;
  }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  async _call(fn, args) {
    try {
      const { data, error } = await this.cloud.client.rpc(fn, args);
      if (error) return { error: error.code === 'PGRST202' || error.code === '42P01' || /does not exist|schema cache|could not find/i.test(error.message || '') ? 'missing' : 'network' };
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  async state(room, run = null) {
    const d = await this._call('escape_state', { p_room: room, p_run: run });
    if (d.error) return d;
    return { ...d, fee: (Number(d.fee) || 0) * this._sf() };
  }
  open(room) { return this._call('escape_open', { p_room: room }); }
  join(run) { return this._call('escape_join', { p_run: run }); }
  leave(run) { return this._call('escape_leave', { p_run: run }); }
  async _paid(fn, op, run, note) {
    if (this.wallet.server && !(await this.wallet.flush())) return { error: 'network' }; // (what I earned or spent just now reaches the server first)
    const d = await this._call(fn, { p_op: op, p_run: run });
    if (d.error) return d;
    const price = (Number(d.price) || 0) * this._sf();
    if (price > 0) {
      if (this.wallet.server && d.ver != null) this.wallet.charged(price, d, note);
      else this.wallet.take?.(price, note);
    }
    return { ...d, price };
  }
  begin(op, run, note) { return this._paid('escape_begin', op, run, note); }
  enter(op, run, note) { return this._paid('escape_enter', op, run, note); }
  tryLock(run, k, answer) { return this._call('escape_try', { p_run: run, p_k: k, p_answer: String(answer) }); }
  search(run, prop) { return this._call('escape_search', { p_run: run, p_prop: prop }); }
  use(run, item) { return this._call('escape_use', { p_run: run, p_item: item }); }
  step(run, what) { return this._call('escape_step', { p_run: run, p_what: what }); }
  lever(run, i) { return this._call('escape_lever', { p_run: run, p_i: i }); }
  hint(run, k) { return this._call('escape_hint', { p_run: run, p_k: k }); }
  // The three fastest teams of a room and my own rank (supabase/125_escape_board.sql).
  board(room) { return this._call('escape_board', { p_room: room }); }
  // Operators: open the next puzzle without its answer (supabase/127_escape_master.sql; the server asks who I am).
  master(run) { return this._call('escape_master', { p_run: run }); }
  // Any other move of a room but the first (supabase/120_escape_rooms.sql).
  act(run, what, arg = {}) { return this._call('escape_act', { p_run: run, p_what: what, p_arg: arg }); }
}
