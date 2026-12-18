// Escape room "Night at the Shrine" (신당의 밤): a fortune-teller's house in a
// Bukchon hanok, closed thirty years ago. Horror, 🔥5, for players who read
// Korean and easy Hanja (days of the week, numbers to twelve, the five
// directions and colours, the twelve animals). 35 minutes, three rooms, ten
// puzzles (bit k of a game's `done`):
//   0 the calendar: four notes "Nth <weekday Hanja>" → the four dates written
//     one after another (6, 13, 25, 5 → 613255) → the fortune table's drawer
//   1 today's three clients and their zodiac animals → pull those numbered
//     sticks (一…十二, in the animals' order, 子 = 1) → a key falls from the
//     pot → it opens the wardrobe (act 'use')
//   2 the torn charm's six pieces (five lie about from the start, one is in
//     the wardrobe) → its three Hanja numbers → the shrine door
//   3 the five directional flags: the painting names each general's colour
//     and direction (東方靑帝 …), the compass says which wall is north
//   4 the candles go out; four things have moved since the photo → each hides
//     a piece of the birth slip
//   5 the birth slip (月 日 時 in Hanja) and the twelve-hour table → the chest
//   6 fold the fan: four Hanja numbers → ring the bell that many times each
//     → a bundle of picture cards drops from the bell
// Two fortune boards between them (not numbered puzzles, act 'board'): after the
// flags, the altar drawer's board 길 (吉 by meaning: scholar 士 + mouth 口) gives
// the fan; after the bell, the inner door's board 흉 (凶 by shape: cup 凵 + X).
// Two cards of sixteen each; a wrong pair scatters the cards for 20 s (both boards).
// In the grandmother's room two more (禍福, Yozi 2026-12-12): after the diary's key, the
// tablet is sealed by board 화 (禍 by meaning: altar 礻 + pouting mouth 咼 "입 비뚤어질 와",
// the page of radicals in the mother-of-pearl cabinet tells what each part means); after the
// candles, the paper is sealed by board 복: drag the ink blocks up onto a grid to write 福
// (by shape: 礻 + 一口田), six cells inked already to set its size.
//   7 one pair of shoes too many: the child's → the diary's key
//   8 the diary's riddles (日+月 = 明 …) → the child's name, set in jamo
//   9 light the five candles in the order of mutual generation (木→火→土→金→水),
//     from the element of the weekday the child was born on → the back door
// Then the send-off (not a puzzle): step on the circle in the yard.
//
// Alone or in a team it plays the same: every member sees every clue and no
// move needs two people (Yozi 2026-12-12, after playing Seongsu as two). The
// server makes the answers and judges every try; these are the same rules
// for tests and the local game.
// Facts used (checked 2026-12-11): the five colours and directions (靑 east,
// 赤 south, 黃 centre, 白 west, 黑 north), the five elements in the same
// order, mutual generation, the twelve two-hour periods (子時 from 23:00).

export const STORE = 'bukchon-shrine-escape';
export const ITEM = 'escape-shaman-charm';
export const PUZZLES = 10;
export const NEED = [0, 1, 2, 4, 8, 16, 8, 64, 160, 256];
export const LOCKS = [0, 2, 5]; // the number locks; every other answer is a move (act)

export const DAYS = ['日', '月', '火', '水', '木', '金', '土']; // Sunday first
export const NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
// Each two-hour period by its first hour: 子時 23:00, 丑時 01:00 … 亥時 21:00.
export const SI_START = BRANCHES.map((_, i) => (23 + 2 * i) % 24);
// The five: colour, element, direction. Mutual generation runs down this list.
export const FIVE = [
  { color: 'blue', hanja: '靑', element: '木', dir: 'E' },
  { color: 'red', hanja: '赤', element: '火', dir: 'S' },
  { color: 'yellow', hanja: '黃', element: '土', dir: 'C' },
  { color: 'white', hanja: '白', element: '金', dir: 'W' },
  { color: 'black', hanja: '黑', element: '水', dir: 'N' },
];
export const GENERALS = { E: '東方靑帝', S: '南方赤帝', C: '中央黃帝', W: '西方白帝', N: '北方黑帝' };
export const SLOTS = ['wall0', 'wall1', 'wall2', 'wall3', 'centre']; // walls clockwise from the door's
export const CHARM_PROPS = ['cushions', 'riceTray', 'coins', 'tv', 'phone', 'lamp', 'shoeShelf', 'kettle']; // (five hide a piece; the sixth is in the wardrobe)
// The fortune boards' cards (in the order they lie) and the one right pair of each.
export const BOARDS = {
  gil: { after: 3, opens: 'altar', cards: ['king', 'swordsman', 'scholar', 'farmer', 'musician', 'baby', 'ear', 'eye', 'mouth', 'nose', 'mountain', 'river', 'moon', 'star', 'sun', 'fire'], ans: ['scholar', 'mouth'] },
  hwa: { after: 7, opens: 'hwa', cards: ['pout', 'smile', 'cry', 'yawn', 'surprise', 'blank', 'jesa', 'candle', 'incense', 'wineCup', 'slow', 'pit', 'larva', 'stare', 'hill', 'mud'], ans: ['jesa', 'pout'] },
  hyung: { after: 6, opens: 'inner', cards: ['cup', 'bowlDown', 'boxSide', 'jar', 'kettle', 'spoon', 'cross', 'signpost', 'triangle', 'circle', 'peak', 'wave', 'bolt', 'drops', 'tree', 'cloud'], ans: ['cup', 'cross'] },
};
export const BOARD_LOCK_MS = 20000;
// Board 복: a 15 × 11 grid; 福 is these cells ("x,y"), six of them inked from the start.
// 福 in its real proportions (Yozi 2026-12-18: "the equal lengths are wrong"): 礻 = a short top
// stroke, a long one, the stem and a short stroke on each side; 畐 = 一 over a narrow 口 over a wide 田.
// The two side strokes may sit a little higher or lower (Yozi: "more leeway up and down"):
// two cells, one above the other, anywhere in rows 4…8 of their column.
export const BOK = (() => {
  const c = new Set();
  const add = (x, y) => c.add(x + ',' + y);
  for (let x = 2; x <= 4; x++) add(x, 0); // 示: the short stroke
  for (let x = 0; x <= 6; x++) add(x, 2); // the long one
  for (let y = 3; y <= 10; y++) add(3, y); // its stem
  [[1, 5], [1, 6], [5, 5], [5, 6]].forEach(([x, y]) => add(x, y)); // its side strokes (where they sit best)
  for (let x = 8; x < 15; x++) for (const y of [0, 6, 8, 10]) add(x, y); // 一 and 田's three bars
  for (let x = 9; x <= 13; x++) { add(x, 2); add(x, 4); } // 口, narrower
  add(9, 3); add(13, 3);
  for (let y = 6; y <= 10; y++) { add(8, y); add(11, y); add(14, y); }
  return { w: 15, h: 11, cells: [...c], inked: ['3,0', '0,2', '3,10', '8,0', '13,4', '8,10', '14,6'], side: { cols: [1, 5], from: 4, to: 8 } };
})();
const bokSide = (k) => { const [x, y] = String(k).split(',').map(Number); return BOK.side.cols.includes(x) && y >= BOK.side.from && y <= BOK.side.to; };
// A piece may stay on the paper after a wrong try when every cell of it lies on a stroke.
export const bokOnStroke = (cells) => { const at = new Set(BOK.cells); return cells.every((k) => at.has(String(k)) || bokSide(k)); };
// Is this 福? Everything but the side strokes exactly; each side stroke two cells, touching, in its column.
export const bokRight = (cells) => {
  if (!Array.isArray(cells)) return false;
  const all = [...new Set(cells.map(String))];
  const rest = (a) => a.filter((k) => !bokSide(k)).sort().join(';');
  const side = (x) => { const ys = all.filter((k) => bokSide(k) && k.startsWith(x + ',')).map((k) => +k.split(',')[1]).sort((p, q) => p - q); return ys.length === 2 && ys[1] === ys[0] + 1; };
  return rest(all) === rest(BOK.cells) && BOK.side.cols.every(side);
};
export const MOVE_PROPS = ['incense', 'fruit', 'riceCakes', 'gong', 'knives', 'drum', 'janggu', 'hanji', 'radio', 'candleBox', 'bowl', 'mat'];
export const SHOE_SPOTS = ['step0', 'step1', 'step2', 'step3', 'step4', 'step5'];
// Names made only of easy Hanja, each with its riddle (game/escape-shaman-ui.js has the words).
export const NAMES = [
  { name: '명월', hanja: ['明', '月'] },
  { name: '금옥', hanja: ['金', '玉'] },
  { name: '옥수', hanja: ['玉', '水'] },
  { name: '수월', hanja: ['水', '月'] },
];
export const JAMO_DECOYS = ['ㄴ', 'ㅏ', 'ㄱ', 'ㅎ', 'ㅣ', 'ㅂ'];
export const CLIENT_NAMES = ['김순자', '이영철', '박말순', '최동수', '정옥희', '강만복', '윤복례', '한철호'];

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
export const has = (done, k) => ((done >> k) & 1) === 1;
const pad = (n) => String(n).padStart(2, '0');

// Hangul syllable → its jamo (initial, medial, final).
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export function jamo(syllable) {
  const c = syllable.charCodeAt(0) - 0xac00;
  if (c < 0 || c > 11171) return [syllable];
  const out = [CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)]];
  if (c % 28) out.push(JONG[c % 28]);
  return out;
}
export function compose([cho, jung, jong = '']) {
  const a = CHO.indexOf(cho), b = JUNG.indexOf(jung), c = JONG.indexOf(jong);
  if (!cho || !jung || a < 0 || b < 0 || c < 0) return null;
  return String.fromCharCode(0xac00 + a * 588 + b * 28 + c);
}

// The date of the nth (1–4) weekday wd in a month whose 1st falls on `start`.
export const nthDate = (start, wd, nth) => 1 + ((wd - start + 7) % 7) + 7 * (nth - 1);
// Which direction wall w (clockwise from the door's) faces when wall `north` is north.
export const wallDir = (w, north) => ['N', 'E', 'S', 'W'][(w - north + 4) % 4];

// A team's answers (the server's are made the same way: escape_make_shaman).
export function makePuzzle(rnd = Math.random) {
  // 0: the calendar.
  const monthStart = int(0, 6, rnd);
  const notes = Array.from({ length: 4 }, () => ({ nth: int(1, 4, rnd), wd: int(0, 6, rnd) }));
  const a0 = notes.map((x) => nthDate(monthStart, x.wd, x.nth)).join(''); // (the dates as they are, one after another: 4 to 8 digits; Yozi 2026-12-11)
  // 1: three clients, three different animals, in the order they came.
  const clients = shuffle(CLIENT_NAMES, rnd).slice(0, 3).map((name) => ({ name, animal: 0 }));
  shuffle(ANIMALS.map((_, i) => i), rnd).slice(0, 3).forEach((a, i) => { clients[i].animal = a; });
  // 2: the charm.
  const charm = [int(1, 9, rnd), int(1, 9, rnd), int(1, 9, rnd)];
  const charmHide = shuffle(CHARM_PROPS, rnd).slice(0, 5);
  const charmTurn = Array.from({ length: 6 }, () => int(0, 3, rnd));
  // 3: which wall is north.
  const north = int(0, 3, rnd);
  const flags = FIVE.map((f) => (f.dir === 'C' ? 4 : [0, 1, 2, 3].find((w) => wallDir(w, north) === f.dir)));
  // 4: four things move in the dark.
  const moved = shuffle(MOVE_PROPS, rnd).slice(0, 4);
  // 5: the birth slip.
  const month = int(1, 12, rnd), day = int(1, 28, rnd), si = int(0, 11, rnd);
  const stem = int(0, 9, rnd), branch = (stem % 2) + 2 * int(0, 5, rnd); // a real pair of the sixty
  // 6: the fan's four numbers.
  const fan = Array.from({ length: 4 }, () => int(1, 5, rnd));
  // 7: the shoes.
  const shoe = pick(SHOE_SPOTS, rnd);
  // 8: the name, and the jamo blocks to set it with.
  const named = pick(NAMES, rnd);
  const tiles = shuffle([...[...named.name].flatMap(jamo), ...shuffle(JAMO_DECOYS, rnd).slice(0, 3)], rnd);
  // 9: born on one of 火水木金土; light from that element on.
  const born = int(2, 6, rnd);
  const from = FIVE.findIndex((f) => f.element === DAYS[born]);
  const candles = Array.from({ length: 5 }, (_, i) => FIVE[(from + i) % 5].color);
  return {
    monthStart, notes, clients, charm, charmHide, charmTurn, north, moved,
    slip: { stem, branch, month, day, si }, fan, shoe, name: named.name, nameHanja: named.hanja, tiles, born,
    ans: [
      a0,
      clients.map((c) => c.animal + 1), // the sticks, 1–12, in order
      charm.join(''),
      flags, // slot of each colour, in FIVE's order
      moved,
      pad(month) + pad(day) + pad(SI_START[si]),
      fan,
      shoe,
      named.name,
      candles,
    ],
  };
}

// The clues of every puzzle reached (the same for every member).
export function cluesFor(p, done, _me, _n, { extra = {} } = {}) {
  const found = extra.found || [];
  const deal = (a) => [...a];
  const out = { calendar: { start: p.monthStart }, notes: deal(p.notes), found: [...found] };
  if (has(done, 0)) out.clients = p.clients;
  // What is open: the wardrobe (the stick pot's key), the altar drawer (board 길), the inner house (board 흉).
  const used = extra.used || {};
  out.used = { wardrobe: !!used.wardrobe, altar: !!used.altar, inner: !!used.inner, hwa: !!used.hwa, bok: !!used.bok };
  {
    // Five charm pieces lie about from the start (search the room any time); the sixth is
    // in the wardrobe. The numbers show only when all six are in hand.
    const pieces = p.charmHide.filter((x) => found.includes(x)).length + (used.wardrobe ? 1 : 0);
    out.charm = { pieces, turn: p.charmTurn, digits: pieces === 6 || has(done, 2) ? p.charm : null };
  }
  if (has(done, 2)) out.shrine = { generals: GENERALS, north: p.north, flags: extra.flags || {} };
  if (has(done, 3)) {
    // The photo in three parts (left, middle, right); each moved thing hides a piece of the slip: year, month, day, hour.
    out.photo = deal([0, 1, 2]);
    out.movedIds = p.moved; // (what moved is plain to see in the room: the photo says where each stood)
    const got = (i) => has(done, 4) || found.includes(p.moved[i]);
    const { stem, branch, month, day, si } = p.slip;
    out.slip = { year: got(0) ? [stem, branch] : null, month: got(1) ? month : null, day: got(2) ? day : null, si: got(3) ? si : null };
    out.fan = used.altar ? p.fan : null; // (the fan lies in the altar drawer)
  }
  if (has(done, 6)) out.shoes = { step: extra.shoeStep || 0, spot: p.shoe }; // (the shoes are there to count)
  if (has(done, 5) && has(done, 7)) out.diary = { pages: deal([p.nameHanja[0], p.nameHanja[1], 'story']), tiles: p.tiles };
  if (has(done, 8)) out.born = { day: p.born, lines: deal([0, 1, 2, 3, 4]), lit: !!extra.lit };
  return out;
}

const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const nameOf = (blocks) => (Array.isArray(blocks) ? blocks.map((b) => (Array.isArray(b) ? compose(b) : null) || '?').join('') : String(blocks ?? ''));

// A move (the server's escape_act_shaman does the same): it changes nothing
// itself, it answers what to keep.
export function act(p, { done, extra = {}, now = Date.now() }, what, arg = {}) {
  const stage = { status: 'stage' };
  const answer = (k, right, more = {}) => (right ? { right: true, set_done: 1 << k, ...more } : { right: false, wrong: true, ...more });
  switch (what) {
    case 'search': { // look into a thing: a charm piece, a moved thing, the extra shoes
      const prop = String(arg.prop || '');
      const found = extra.found || [];
      const add = (more = {}) => ({ extra: { ...extra, found: found.includes(prop) ? found : [...found, prop] }, got: true, ...more });
      if (p.charmHide.includes(prop)) return add({ piece: 'charm' });
      if (p.moved.includes(prop) && has(done, 3)) {
        const all = p.moved.every((x) => x === prop || found.includes(x));
        return add({ piece: 'slip', set_done: all && ready(done, 4) ? 1 << 4 : 0 });
      }
      if (prop === p.shoe && ready(done, 7)) return add({ key: 'diary', set_done: 1 << 7 });
      return { got: false };
    }
    case 'use': // the stick pot's key at the wardrobe
      if (arg.what !== 'wardrobe' || !has(done, 1)) return stage;
      return { extra: { ...extra, used: { ...(extra.used || {}), wardrobe: true } }, got: true };
    case 'board': { // two cards on a fortune board
      const b = BOARDS[arg.board];
      if (!b || !has(done, b.after) || (extra.used || {})[b.opens]) return stage;
      const cards = Array.isArray(arg.cards) ? arg.cards.map(String) : [];
      if (cards.length !== 2 || cards.some((c) => !b.cards.includes(c))) return null;
      if (now < (extra.boardUntil || 0)) return { status: 'wait', wait_ms: extra.boardUntil - now }; // (the cards are still scattered)
      const right = [...cards].sort().join() === [...b.ans].sort().join();
      return right ? { extra: { ...extra, used: { ...(extra.used || {}), [b.opens]: true } }, got: true } : { right: false, wrong: true, extra: { ...extra, boardUntil: now + BOARD_LOCK_MS }, wait_ms: BOARD_LOCK_MS };
    }
    case 'sticks': // pull three sticks, 1–12, in the clients' order
      if (!ready(done, 1)) return stage;
      return answer(1, same((arg.pull || []).map(Number), p.ans[1]));
    case 'flag': { // put flag (colour i) in slot; a wrong one knocks them all down
      if (!ready(done, 3)) return stage;
      const i = Number(arg.i), slot = Number(arg.slot);
      if (!(i >= 0 && i < 5)) return null;
      if (p.ans[3][i] !== slot) return { right: false, wrong: true, fell: true, extra: { ...extra, flags: {} } };
      const flags = { ...(extra.flags || {}), [i]: slot };
      const open = Object.keys(flags).length === 5;
      return { extra: { ...extra, flags }, open, set_done: open ? 1 << 3 : 0 };
    }
    case 'bell': // ring the bell: four counts, the fan's numbers
      if (!ready(done, 6)) return stage;
      return answer(6, same((arg.counts || []).map(Number), p.ans[6]));
    case 'shoe': // the shoes came one step closer (nobody was looking)
      if (!has(done, 6) || has(done, 7)) return stage;
      return { extra: { ...extra, shoeStep: Math.min(6, (extra.shoeStep || 0) + 1) } };
    case 'bok': { // board 복: the inked cells on the grid
      if (!ready(done, 9) || !extra.lit || (extra.used || {}).bok) return stage;
      if (!Array.isArray(arg.cells) || arg.cells.length > BOK.w * BOK.h) return null;
      if (now < (extra.boardUntil || 0)) return { status: 'wait', wait_ms: extra.boardUntil - now };
      return bokRight(arg.cells)
        ? { extra: { ...extra, used: { ...(extra.used || {}), bok: true } }, got: true }
        : { right: false, wrong: true, extra: { ...extra, boardUntil: now + BOARD_LOCK_MS }, wait_ms: BOARD_LOCK_MS };
    }
    case 'name': // set the name in jamo blocks on the tablet (board 화 first)
      if (!ready(done, 8) || !(extra.used || {}).hwa) return stage;
      return answer(8, nameOf(arg.blocks) === p.ans[8]);
    case 'candles': { // light the five, in order; then the send-off
      if (!ready(done, 9)) return stage;
      const ok = same(arg.order || [], p.ans[9]);
      return ok ? { right: true, extra: { ...extra, lit: true } } : { right: false, wrong: true, extra: { ...extra, lit: false, shoeStep: Math.min(6, (extra.shoeStep || 0) + 1) } };
    }
    case 'stand': // on the circle in the yard: the paper burns and the gate opens
      if (!ready(done, 9) || !extra.lit || !(extra.used || {}).bok) return stage;
      return { open: true, set_done: 1 << 9 };
    default:
      return null;
  }
}

export const check = (p, k, answer) => LOCKS.includes(k) && String(answer ?? '') === p.ans[k];

export const rules = {
  id: 'shaman', puzzles: PUZZLES, need: NEED, locks: LOCKS, mins: 35, fire: 5,
  makePuzzle, cluesFor, check, act,
};

// The room's words (src/i18n/escape/shaman/<lang>.js): only English and the
// language in use come down (繁體 gets the simplified text; the frame turns it).
const WORD_LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'id', 'ar', 'vi', 'fr', 'th', 'pt'];
export async function strings(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const load = (x) => import(`../i18n/escape/shaman/${x}.js`).then((m) => m.default);
  const [en, mine] = await Promise.all([load('en'), WORD_LANGS.includes(l) && l !== 'en' ? load(l) : null]);
  return mine ? { en, [l]: mine } : { en };
}
