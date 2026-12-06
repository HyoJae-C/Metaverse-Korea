import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, LocalVocab, NEW_PER_DAY, PAY, SIZES, STREAK, streakNow, streakStep, STUDY_LANGS, bookOf, hasBook, isOwnLanguage, langOf, levelOf, loadWords, meaning, romanize, shown, studyChoices, tally } from '../src/core/vocab.js';

const sql = readFileSync(new URL('../supabase/092_vocab.sql', import.meta.url), 'utf8')
  + readFileSync(new URL('../supabase/094_vocab_levels.sql', import.meta.url), 'utf8');
const COLS = { ko: 4, en: 2, ja: 3, zh: 3 };
const BOOKS = STUDY_LANGS.flatMap((lang) => LEVELS.map((l) => bookOf(lang, l))).filter(hasBook);

for (const book of BOOKS) {
  const lang = langOf(book);
  test(`${book} words: the server and the game know as many, every field filled, meanings all differ`, async () => {
    const words = await loadWords(book);
    const seeded = Number(sql.match(new RegExp(`\\('${book}', (\\d+)\\)`))[1]);
    assert.equal(words.length, seeded, 'vocab_langs.n in 092/094 must match the list');
    assert.equal(words.length, SIZES[book], 'SIZES in core/vocab.js must match the list');
    for (const w of words) {
      assert.equal(w.length, COLS[lang], JSON.stringify(w));
      for (const f of w) assert.ok(typeof f === 'string' && f.trim() === f && f.length > 0, JSON.stringify(w));
    }
    const cols = lang === 'ko' ? [0, 1, 2, 3] : [0, COLS[lang] - 1];
    for (const c of cols) {
      const seen = new Map();
      words.forEach((w, i) => { assert.ok(!seen.has(w[c]), `${book}[${c}] "${w[c]}" at ${seen.get(w[c])} and ${i}`); seen.set(w[c], i); });
    }
    if (levelOf(book)) { // a word is met once: never again in an earlier level
      for (let l = 0; l < levelOf(book); l++) {
        if (!hasBook(bookOf(lang, l))) continue;
        const before = new Set((await loadWords(bookOf(lang, l))).map((w) => w[0]));
        for (const w of words) assert.ok(!before.has(w[0]), `${book} "${w[0]}" is already in ${bookOf(lang, l)}`);
      }
    }
  });
}

test('levels: every language has 초급 now; books are named by language and level', () => {
  for (const lang of STUDY_LANGS) assert.ok(hasBook(bookOf(lang, 1)), lang);
  assert.equal(bookOf('ko', 0), 'ko');
  assert.equal(bookOf('ko', 1), 'ko1');
  assert.deepEqual([langOf('zh1'), levelOf('zh1'), levelOf('zh')], ['zh', 1, 0]);
  assert.ok(isOwnLanguage('ko1', 'KR'));
  assert.deepEqual(shown('ja1', ['今朝', 'けさ', '오늘 아침']), { word: '今朝', help: 'けさ' });
  assert.equal(meaning('ko1', ['거실', 'living room', '居間', '客厅'], 'ja'), '居間');
});

test('the new words a day count every level of a language together', async () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const v = new LocalVocab({ add() {} }, { ko: 200, ko1: 200, en: 200 }, { storage, country: () => 'JP', now: () => Date.parse('2026-12-02T03:00:00Z') });
  for (let i = 0; i < NEW_PER_DAY; i++) await answer(v, i % 2 ? 'ko1' : 'ko', await v.next(i % 2 ? 'ko1' : 'ko'), true);
  assert.deepEqual(await v.next('ko1'), { error: 'cap' });
  assert.deepEqual(await v.next('ko'), { error: 'cap' });
  assert.equal((await v.info('ko1')).today, NEW_PER_DAY);
  assert.equal((await v.info('ko1')).words.length, NEW_PER_DAY / 2); // each level keeps its own words
  assert.equal((await v.next('en')).kind, 'new'); // another language has its own count
  const own = new LocalVocab({ add() {} }, { ko1: 10 }, { storage, country: () => 'KR' });
  assert.deepEqual(await own.next('ko1'), { error: 'own' });
});

test('the words the list starts with stay where they are (progress is kept by number)', async () => {
  assert.deepEqual((await loadWords('ko')).slice(0, 2).map((w) => w[0]), ['안녕하세요', '감사합니다']);
  assert.deepEqual((await loadWords('en')).slice(0, 2).map((w) => w[0]), ['hello', 'thank you']);
  assert.deepEqual((await loadWords('ja')).slice(0, 2).map((w) => w[0]), ['こんにちは', 'おはよう']);
  assert.deepEqual((await loadWords('zh')).slice(0, 2).map((w) => w[0]), ['你好', '谢谢']);
});

test('who studies what', () => {
  assert.deepEqual(studyChoices('ko'), ['en', 'ja', 'zh']);
  assert.deepEqual(studyChoices('en'), ['ko']);
  assert.deepEqual(studyChoices('zht'), ['ko']);
  assert.ok(isOwnLanguage('ko', 'KR'));
  assert.ok(isOwnLanguage('zh', 'TW'));
  assert.ok(!isOwnLanguage('ko', 'JP'));
  assert.ok(!isOwnLanguage('en', 'KR'));
});

test('meanings in the player language, readings under the word', async () => {
  const ko = await loadWords('ko');
  assert.equal(meaning('ko', ko[0], 'en'), 'hello');
  assert.equal(meaning('ko', ko[0], 'ja'), 'こんにちは');
  assert.equal(meaning('ko', ko[0], 'fr'), 'hello'); // no French column: English
  assert.equal(meaning('ko', ['가방', 'bag', 'かばん', '钱包'], 'zht'), '錢包');
  assert.equal(meaning('zh', ['你好', 'nǐ hǎo', '안녕하세요'], 'ko'), '안녕하세요');
  assert.deepEqual(shown('ja', ['今日', 'きょう', '오늘']), { word: '今日', help: 'きょう' });
  assert.deepEqual(shown('ja', ['はい', 'はい', '네']), { word: 'はい', help: '' });
});

test('romanisation, with linking and ㄱㄷㅂ before ㄴㅁ', () => {
  assert.equal(romanize('김치'), 'gimchi');
  assert.equal(romanize('한국어'), 'hangugeo');
  assert.equal(romanize('감사합니다'), 'gamsahamnida');
  assert.equal(romanize('떡볶이'), 'tteokbokki');
  assert.equal(romanize('사랑'), 'sarang');
});

// A fake world: memory storage, a clock moved by days, a wallet that counts.
function world(country = 'JP') {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  let t = Date.parse('2026-12-02T03:00:00Z'); // noon in Korea
  const wallet = { coins: 0, add(n) { this.coins += n; } };
  const v = new LocalVocab(wallet, { ko: 6, en: 6, ja: 6, zh: 6 }, { storage, country: () => country, now: () => t });
  return { v, wallet, later: (days) => { t += days * 864e5; } };
}
let rid = 0;
const answer = (v, lang, q, right) => v.answer({ requestId: `r${++rid}`, lang, pick: right ? q.word : q.choices.find((c) => c !== q.word) }, null);

test('a word is memorised after right answers on day 0, 1, 3 and 7, and pays once', async () => {
  const { v, wallet, later } = world();
  let q = await v.next('ko');
  assert.equal(q.kind, 'new');
  assert.equal(q.word, 0);
  assert.equal(q.choices.length, 4);
  assert.ok(q.choices.includes(0));
  let r = await answer(v, 'ko', q, true);
  assert.equal(r.step, 1);
  assert.equal(r.next, '2026-12-03');
  q = await v.next('ko');
  assert.equal(q.kind, 'new'); // word 0 isn't due until tomorrow
  assert.equal(q.word, 1);
  later(1);
  q = await v.next('ko');
  assert.deepEqual([q.kind, q.word, q.step], ['review', 0, 1]);
  r = await answer(v, 'ko', q, true);
  assert.deepEqual([r.step, r.next], [2, '2026-12-05']);
  later(2);
  r = await answer(v, 'ko', await v.next('ko'), true);
  assert.deepEqual([r.step, r.next], [3, '2026-12-09']);
  later(3); // day 6: not yet
  assert.equal((await v.next('ko')).kind, 'new');
  later(1); // day 7
  q = await v.next('ko');
  assert.deepEqual([q.kind, q.word], ['review', 0]);
  r = await v.answer({ requestId: 'pay-once', lang: 'ko', pick: 0 }, null);
  assert.deepEqual([r.step, r.paid], [4, PAY]);
  assert.equal(wallet.coins, PAY);
  assert.deepEqual(await v.answer({ requestId: 'pay-once', lang: 'ko', pick: 0 }, null), r); // a retry: same answer, no second pay
  assert.equal(wallet.coins, PAY);
  const info = await v.info('ko');
  assert.equal(tally(info.words, '2026-12-09').learned, 1);
});

test('a wrong review starts the word again; a wrong new word stays new', async () => {
  const { v, later } = world();
  let q = await v.next('ko');
  let r = await answer(v, 'ko', q, false);
  assert.equal(r.step, 0);
  q = await v.next('ko');
  assert.deepEqual([q.kind, q.word], ['new', 0]);
  await answer(v, 'ko', q, true);
  later(1);
  await answer(v, 'ko', await v.next('ko'), true); // step 2
  later(2);
  q = await v.next('ko');
  r = await answer(v, 'ko', q, false);
  assert.deepEqual([r.right, r.step, r.next], [false, 1, '2026-12-06']);
});

test('at most NEW_PER_DAY new words a day; reviews still come; own language is closed', async () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  const v = new LocalVocab({ add() {} }, { en: 200 }, { storage, country: () => 'KR', now: () => Date.parse('2026-12-02T03:00:00Z') });
  for (let i = 0; i < NEW_PER_DAY; i++) {
    const q = await v.next('en');
    assert.equal(q.kind, 'new');
    await answer(v, 'en', q, true);
  }
  assert.deepEqual(await v.next('en'), { error: 'cap' });
  assert.equal((await v.info('en')).today, NEW_PER_DAY);
  const ko = new LocalVocab({ add() {} }, { ko: 10 }, { storage, country: () => 'KR' });
  assert.deepEqual(await ko.next('ko'), { error: 'own' });
  assert.equal((await ko.info('ko')).own, true);
});

test('study streak: 10 answers make a day, days in a row pay every 7, a missed day starts again', () => {
  let st = null, out;
  const day = (d) => `2026-12-${String(d).padStart(2, '0')}`;
  const studyDay = (d) => { for (let i = 0; i < STREAK.need; i++) { out = streakStep(st, day(d)); st = out.st; if (i < STREAK.need - 1) assert.ok(!out.up); } return out; };
  for (let d = 1; d <= 6; d++) assert.deepEqual([studyDay(d).up, out.bonus, st.days], [true, 0, d]);
  assert.deepEqual([studyDay(7).bonus, st.days], [STREAK.pay, 7]);
  out = streakStep(st, day(7)); // an 11th answer on day 7: nothing more
  assert.deepEqual([out.up, out.bonus], [false, 0]);
  st = out.st;
  assert.equal(streakNow(st, day(8)).days, 7); // still alive the next day
  assert.equal(streakNow(st, day(9)).days, 0); // a day missed
  assert.deepEqual([studyDay(9).up, st.days, st.best], [true, 1, 7]);
  assert.deepEqual(streakNow(null, day(9)), { days: 0, best: 0, today_n: 0, done: false, need: STREAK.need, every: STREAK.every, pay: STREAK.pay });
});

test('the streak counts answers in every language and pays through the wallet', async () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  let t = Date.parse('2026-12-02T03:00:00Z');
  const wallet = { coins: 0, add(n) { this.coins += n; } };
  const v = new LocalVocab(wallet, { ko: 200, ko1: 200 }, { storage, country: () => 'JP', now: () => t });
  let r;
  for (let d = 0; d < STREAK.every; d++) {
    for (let i = 0; i < STREAK.need; i++) r = await answer(v, i % 2 ? 'ko1' : 'ko', await v.next(i % 2 ? 'ko1' : 'ko'), i % 3 !== 0);
    assert.equal(r.streak, d + 1);
    t += 864e5;
  }
  assert.equal(r.bonus, STREAK.pay);
  assert.ok(wallet.coins >= STREAK.pay);
  assert.equal((await v.info('ko')).streak.days, STREAK.every);
});
