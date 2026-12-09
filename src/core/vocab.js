// Word study at the academy (단어 외우기): the rules and the keepers. No DOM.
// game/word-study.js shows it; supabase/092_vocab.sql has the same rules on
// the server, which decides everything when signed in.
//
// A word goes: new → (right) step 1 → right again a day later → step 2 →
// 2 days later → step 3 → 4 days later → step 4: memorised (외움), paid
// once. A wrong review sends it back to step 1 from today. So a word is
// right four times over at least 7 days (1, 3 and 7 days after it was
// first learned).
//
// Who studies what: playing in Korean → English, Japanese or Chinese (with
// Korean meanings); any other language → Korean (with meanings in that
// language, English where the list has none). Nobody studies their own
// country's language (by the time zone, like the server's player_country_days).
import { s2t } from '../i18n/hant.js';
import { guessCountry, kstDay } from './country.js';

export const STUDY_LANGS = ['ko', 'en', 'ja', 'zh'];
export const PAY = 5000; // won for each word memorised (vocab_settings.pay)
export const NEW_PER_DAY = 20; // new words a day in each language (vocab_settings.new_per_day)
export const DONE_STEP = 4;
// Study streak (연속 공부, Yozi 2026-12-04): a Korean day counts once NEED
// questions are answered (any language or level, right or wrong); days in a
// row make the streak and a missed day starts it again; every EVERY days in a
// row pays PAY. Same rule on the server (vocab_settings.streak_*, supabase/101).
export const STREAK = { need: 10, every: 7, pay: 30000 };
const STREAK_NOTE = { k: 'ledger.vocabStreak' };
// The streak as shown now from the kept { day, days, best, today, n }.
export function streakNow(st, today, rule = STREAK) {
  const t = st || {};
  return { days: t.day && t.day >= dayAdd(today, -1) ? t.days || 0 : 0, best: t.best || 0, today_n: t.today === today ? t.n || 0 : 0,
    done: t.day === today, need: rule.need, every: rule.every, pay: rule.pay };
}
// One more answer today: the new kept streak, and what it did ({ up, bonus }).
export function streakStep(st, today, rule = STREAK) {
  const t = { day: null, days: 0, best: 0, today: null, n: 0, ...(st || {}) };
  if (t.today !== today) { t.today = today; t.n = 0; }
  t.n++;
  let up = false, bonus = 0;
  if (t.n >= rule.need && t.day !== today) {
    t.days = t.day === dayAdd(today, -1) ? t.days + 1 : 1;
    t.day = today;
    t.best = Math.max(t.best, t.days);
    up = true;
    if (rule.every > 0 && t.days % rule.every === 0) bonus = rule.pay;
  }
  return { st: t, up, bonus };
}
export const GAP = { 1: 1, 2: 2, 3: 4 }; // days after step s before the next right answer counts
export const SPEECH = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' };
export const FLAG = { ko: '🇰🇷', en: '🇺🇸', ja: '🇯🇵', zh: '🇨🇳' };

const OWN = { ko: ['KR'], ja: ['JP'], zh: ['CN', 'TW', 'HK', 'MO'], en: ['US', 'GB', 'CA', 'AU', 'NZ', 'IE'] };
export const isOwnLanguage = (book, country) => !!OWN[langOf(book)]?.includes(country);

// The languages someone playing in uiLang can study.
export const studyChoices = (uiLang) => (uiLang === 'ko' ? ['en', 'ja', 'zh'] : ['ko']);

// Levels (단계): 0 입문 starter, 1 초급 beginner, 2 중급 intermediate, 3 고급
// advanced. Any level is open from the start. Each level of a language is a
// book of its own, with its own list and its own word numbers: the starter
// book keeps the language's name ('ko'), the others add the level ('ko1').
// The server knows the same names (vocab_langs, supabase/094_vocab_levels.sql);
// new words a day (NEW_PER_DAY) count all the books of a language together.
export const LEVELS = [0, 1, 2, 3];
export const bookOf = (lang, level = 0) => (level ? lang + level : lang);
export const langOf = (book) => String(book).slice(0, 2);
export const levelOf = (book) => Number(String(book).slice(2)) || 0;
const LOADERS = {
  ko: () => import('../data/words/ko.js'),
  en: () => import('../data/words/en.js'),
  ja: () => import('../data/words/ja.js'),
  zh: () => import('../data/words/zh.js'),
  ko1: () => import('../data/words/ko1.js'),
  en1: () => import('../data/words/en1.js'),
  ja1: () => import('../data/words/ja1.js'),
  zh1: () => import('../data/words/zh1.js'),
};
// How many words each book has (for play in this browser; the server keeps its own).
export const SIZES = { ko: 500, en: 500, ja: 500, zh: 500, ko1: 1000, en1: 1000, ja1: 1000, zh1: 1000 };
export const hasBook = (book) => !!LOADERS[book];
export const loadWords = (book) => LOADERS[book]().then((m) => m.WORDS);

// What a word means, in the player's language.
export function meaning(book, entry, uiLang) {
  const lang = langOf(book);
  if (!entry) return '';
  if (lang !== 'ko') return entry[entry.length - 1];
  if (uiLang === 'ja') return entry[2];
  if (uiLang === 'zh') return entry[3];
  if (uiLang === 'zht') return s2t(entry[3]);
  return entry[1];
}
// The word as shown, and the help under it (a reading or a romanisation).
export function shown(book, entry) {
  const lang = langOf(book);
  if (!entry) return { word: '', help: '' };
  if (lang === 'ko') return { word: entry[0], help: romanize(entry[0]) };
  if (lang === 'ja') return { word: entry[0], help: entry[1] !== entry[0] ? entry[1] : '' };
  if (lang === 'zh') return { word: entry[0], help: entry[1] };
  return { word: entry[0], help: '' };
}

// Revised Romanization, a syllable at a time with the most common linking
// rules (a final consonant moves on to a following ㅇ; ㄱ ㄷ ㅂ before ㄴ ㅁ
// sound ng n m): a reading aid, not a
// full pronunciation guide.
const INI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MED = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FIN = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
// A final consonant read before a vowel: its initial sound (ㄱ→g, ㄹ→r…).
const FIN_LINK = ['', 'g', 'kk', 'ks', 'n', 'nj', 'nh', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'];
const NASAL = { k: 'ng', t: 'n', p: 'm' };
export function romanize(text) {
  const parts = [...String(text)].map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c >= 0 && c <= 11171 ? { ini: Math.floor(c / 588), med: Math.floor((c % 588) / 28), fin: c % 28 } : ch;
  });
  let out = '', carry = '';
  parts.forEach((p, i) => {
    if (typeof p === 'string') { out += p; carry = ''; return; }
    const next = parts[i + 1];
    const link = p.fin && p.fin !== 21 && typeof next === 'object' && next.ini === 11; // ㅇ next: the final moves on
    let fin = link ? '' : FIN[p.fin];
    if (typeof next === 'object' && (next.ini === 2 || next.ini === 6)) fin = NASAL[fin] ?? fin; // 합니다 → hamnida
    out += (carry || INI[p.ini]) + MED[p.med] + fin;
    carry = link ? FIN_LINK[p.fin] : '';
  });
  return out;
}

export const dayAdd = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const isDue = (w, today) => w.step < DONE_STEP && dayAdd(w.last, GAP[w.step]) <= today;

// Counts for a language from info().words: { learned, learning, due }.
export function tally(words, today) {
  let learned = 0, learning = 0, due = 0;
  for (const w of words) {
    if (w.step >= DONE_STEP) learned++;
    else { learning++; if (isDue(w, today)) due++; }
  }
  return { learned, learning, due };
}

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);

// Four choices: the word and three others, shuffled.
export function pickChoices(word, n, rand = Math.random) {
  const set = new Set([word]);
  while (set.size < Math.min(4, n)) set.add(Math.floor(rand() * n));
  const a = [...set];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Every keeper answers the same (lang is a book: 'ko', 'ko1'…):
//   info(lang)                       → { n, pay, cap, today, due, own, words: [{ word, step, last }] } or { error }
//   next(lang)                       → { word, choices, kind: 'new' | 'review', step } or { error }
//   answer({ requestId, lang, pick }, note) → { right, word, step, next, paid } or { error }
// error: 'signin' | 'lang' | 'closed' | 'own' | 'nosave' | 'cap' | 'done' |
//   'none' | 'fast' | 'missing' | 'network'

// In this browser only (not signed in, tests). Same rules as the server.
const LOCAL_KEY = 'mkvocab.local'; // not "mk.": stays out of the cloud save
export class LocalVocab {
  constructor(wallet, sizes, { storage = globalThis.localStorage, country = () => guessCountry().country, now = () => Date.now() } = {}) {
    Object.assign(this, { wallet, sizes, storage, country, now });
    this.shared = false;
  }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage?.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return s && typeof s === 'object' ? { w: s.w || {}, q: s.q || null, st: s.st || null } : { w: {}, q: null, st: null };
  }
  _save(s) { try { this.storage?.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
  _today(s, lang, today) { // new words learned today in every book of this language
    let n = 0;
    for (const [book, ws] of Object.entries(s.w)) if (langOf(book) === langOf(lang)) for (const v of Object.values(ws)) if (v[1] === today) n++;
    return n;
  }
  _list(s, lang) { return Object.entries(s.w[lang] || {}).map(([k, v]) => ({ word: Number(k), step: v[0], first: v[1], last: v[2] })).sort((a, b) => a.word - b.word); }
  async info(lang) {
    const n = this.sizes[lang];
    if (!n) return { error: 'lang' };
    const s = this._load(), today = kstDay(this.now()), words = this._list(s, lang);
    return { n, pay: PAY, cap: NEW_PER_DAY, own: isOwnLanguage(lang, this.country()), today: this._today(s, lang, today), streak: streakNow(s.st, today), due: words.filter((w) => w.word < n && isDue(w, today)).length, words };
  }
  async next(lang) {
    const n = this.sizes[lang];
    if (!(n >= 4)) return { error: 'lang' };
    if (isOwnLanguage(lang, this.country())) return { error: 'own' };
    const s = this._load(), today = kstDay(this.now()), words = this._list(s, lang);
    const due = words.filter((w) => w.word < n && isDue(w, today)).sort((a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : a.word - b.word))[0];
    let word, kind = 'review', step = due?.step || 0;
    if (due) word = due.word;
    else {
      if (this._today(s, lang, today) >= NEW_PER_DAY) return { error: 'cap' };
      const known = new Set(words.map((w) => w.word));
      for (let i = 0; i < n; i++) if (!known.has(i)) { word = i; break; }
      if (word == null) return { error: words.some((w) => w.step < DONE_STEP) ? 'cap' : 'done' };
      kind = 'new'; step = 0;
    }
    const choices = pickChoices(word, n);
    s.q = { lang, word, choices, at: this.now() };
    this._save(s);
    return { word, choices, kind, step };
  }
  async answer({ requestId, lang, pick }, note) {
    const s = this._load(), q = s.q;
    if (!q || q.lang !== lang) return q?.req === requestId && q.res ? q.res : { error: 'none' };
    if (q.req) return q.req === requestId ? q.res : { error: 'none' };
    const today = kstDay(this.now()), right = pick === q.word;
    const book = (s.w[lang] ||= {}), had = book[q.word];
    let step = 0, last = today, paid = 0;
    if (!had) {
      if (right) { book[q.word] = [1, today, today]; step = 1; }
    } else if (had[0] < DONE_STEP) {
      const due = dayAdd(had[2], GAP[had[0]]) <= today;
      step = right ? (due ? had[0] + 1 : had[0]) : 1;
      if (right && !due) last = had[2];
      book[q.word] = [step, had[1], last];
      if (step === DONE_STEP) { paid = PAY; this.wallet?.add(PAY, note); }
    } else step = DONE_STEP;
    const k = streakStep(s.st, today);
    s.st = k.st;
    if (k.bonus) this.wallet?.add(k.bonus, STREAK_NOTE);
    const res = { right, word: q.word, step, next: step >= 1 && step < DONE_STEP ? dayAdd(last, GAP[step]) : null, paid,
      bonus: k.bonus, streak: k.st.days, up: k.up, today_n: k.st.n };
    s.q = { ...q, req: requestId, res };
    this._save(s);
    return res;
  }
}

// In Supabase (signed in): the server picks, checks and pays.
export class SupabaseVocab {
  constructor(cloud, wallet) {
    Object.assign(this, { cloud, wallet });
    this.applied = new Set(); // request ids already shown in the local wallet
    this.shared = true;
  }
  get client() { return this.cloud.client; }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  async _call(fn, args) {
    try {
      const { data, error } = await this.client.rpc(fn, args);
      if (error) return { error: error.code === 'PGRST202' || error.code === '42P01' || /does not exist|schema cache|could not find/i.test(error.message || '') ? 'missing' : 'network' };
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  async info(lang) {
    const d = await this._call('vocab_info', { p_lang: lang });
    if (d.error) return d;
    return { n: Number(d.n) || 0, pay: (Number(d.pay) || 0) * this._sf(), cap: Number(d.cap) || 0, today: Number(d.today) || 0, due: Number(d.due) || 0,
      own: !!d.own, closed: d.open === false, streak: this._streak(d.streak), words: (d.words || []).map(([word, step, last]) => ({ word, step, last })) };
  }
  _streak(t) { // (no streak from a server before 101: the local rule, nothing done)
    if (!t) return streakNow(null, '', STREAK);
    return { days: Number(t.days) || 0, best: Number(t.best) || 0, today_n: Number(t.today_n) || 0, done: !!t.done,
      need: Number(t.need) || STREAK.need, every: Number(t.every) || STREAK.every, pay: (Number(t.pay) || 0) * this._sf() };
  }
  async next(lang) {
    const d = await this._call('vocab_next', { p_lang: lang });
    if (d.error) return d;
    return { word: d.word, choices: d.choices || [], kind: d.kind, step: Number(d.step) || 0 };
  }
  async answer({ requestId, lang, pick }, note) {
    if (this.wallet.server && !(await this.wallet.flush())) return { error: 'network' }; // (what I earned or spent just now reaches the server first)
    const d = await this._call('vocab_answer', { p_request_id: requestId, p_lang: lang, p_pick: pick });
    if (d.error) return d;
    const paid = (Number(d.paid) || 0) * this._sf(), bonus = (Number(d.bonus) || 0) * this._sf();
    if ((paid || bonus) && !this.applied.has(requestId)) {
      this.applied.add(requestId);
      for (const [n, why] of [[paid, note], [bonus, STREAK_NOTE]]) {
        if (!n) continue;
        if (this.wallet.server && d.ver != null) this.wallet.credited(n, d, why);
        else this.wallet.add(n, why);
      }
    }
    return { right: !!d.right, word: d.word, step: Number(d.step) || 0, next: d.next || null, paid,
      bonus, streak: Number(d.streak) || 0, up: !!d.up, today_n: Number(d.today_n) || 0 };
  }
}
