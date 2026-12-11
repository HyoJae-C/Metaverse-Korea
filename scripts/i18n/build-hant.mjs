// Builds src/i18n/hant.js: simplified → traditional Chinese for the 繁體中文
// option. Every Chinese (simplified) text the game turns into 繁體 is read:
// every `zh` field in src/ and public/regions, the UI strings (src/i18n/zh.js),
// the guide (src/help/zh.js) and the Chinese meanings of the Korean word
// books (src/data/words/ko*.js). Each text is converted whole with OpenCC
// (cn → tw), which knows words (打折 stays 打折, 折叠 becomes 摺疊).
//
// hant.js keeps one traditional character per simplified one (OpenCC's
// choice for the character alone), plus the phrases where a word needs
// another one. Phrases are found here so that s2t(text) gives exactly
// OpenCC's answer for every text above; the script checks that and stops if
// any text still differs.
//
//   npm i --no-save opencc-js
//   node scripts/i18n/build-hant.mjs
// Run it again after adding Chinese text. Where OpenCC picks the wrong
// character, add the word to WORD_FIX below (tests/hant.test.mjs keeps the
// ones players have reported).
import * as OpenCC from 'opencc-js';
import { writeFileSync } from 'node:fs';
import { chineseTexts } from './hant-texts.mjs';

const opencc = OpenCC.Converter({ from: 'cn', to: 'tw' });
// Where OpenCC is wrong for our text. Checked by hand (2026-12, a Hong Kong
// player found 打摺 for 打折); add here rather than editing hant.js.
// Characters: the default for the character anywhere.
const CHAR_FIX = {
  卷: '捲', // rolling kimbap, curls: 卷 the noun (书卷) isn't in the game
  朴: '朴', // the Korean surname Park, never 樸
};
// Words: same length on both sides.
const WORD_FIX = {
  天后: '天後', 别着: '別著', 一起占: '一起占', 再占: '再占', 舰只: '艦只',
  挤干: '擠乾', 不会干: '不會乾', 莫西干: '莫西干', 起来松: '起來鬆', 系起: '繫起',
  自制: '自製', 烤制: '烤製', 烟囱: '煙囪', 背负: '背負', 背你: '背你',
  砥平里: '砥平里', 共努里: '共努里', 赤古里: '赤古里', 隧道里: '隧道裡', 卡里已: '卡裡已', 账本里: '帳本裡',
  冲三遍: '沖三遍', 冲太多: '沖太多', 冲得不: '沖得不', 手冲: '手沖', 四周跳: '四週跳',
};
// Kept from the first hand-made list, for Chinese text added later.
Object.assign(WORD_FIX, { 头发: '頭髮', 理发: '理髮', 染发: '染髮', 面条: '麵條', 拉面: '拉麵', 冷面: '冷麵', 炸酱面: '炸醬麵', 方便面: '方便麵', 面包: '麵包', 肉面: '肉麵', 汤面: '湯麵', 拌面: '拌麵', 冬面: '冬麵', 麦面: '麥麵', 米面: '米麵', 面线: '麵線', 面食: '麵食', 吃面: '吃麵', 碗面: '碗麵', 松手: '鬆手', 松开: '鬆開', 轻松: '輕鬆', 放松: '放鬆', 松散: '鬆散', 太松: '太鬆', 打折: '打折' });
// Whole texts (one-character word book meanings).
const TEXT_FIX = { 周: '週', 系: '繫', 困: '睏' };
Object.assign(WORD_FIX, { '只（量': '隻（量', '背（人': '揹（人' });
for (const [a, b] of Object.entries(WORD_FIX)) if (a.length !== b.length) throw new Error('WORD_FIX length: ' + a);
function conv(s) {
  if (TEXT_FIX[s]) return TEXT_FIX[s];
  const out = [...opencc(s)];
  const a = [...s];
  if (out.length !== a.length) return out.join('');
  a.forEach((c, i) => { if (CHAR_FIX[c]) out[i] = CHAR_FIX[c]; });
  for (const [w, t] of Object.entries(WORD_FIX)) {
    for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) {
      const at = [...s.slice(0, i)].length;
      [...t].forEach((c, k) => { out[at + k] = c; });
    }
  }
  return out.join('');
}
const HAN = /[㐀-鿿]/;
const texts = [...new Set(await chineseTexts())];

// One character alone: OpenCC's default.
const map = new Map();
for (const s of texts) for (const c of s) if (HAN.test(c) && !map.has(c)) {
  const t = conv(c);
  if ([...t].length === 1 && t !== c) map.set(c, t);
}

const phrases = new Map(); // simplified word -> traditional word
let maxLen = 1;
function s2t(s) {
  if (TEXT_FIX[s]) return TEXT_FIX[s];
  const a = [...s];
  let out = '';
  for (let i = 0; i < a.length;) {
    let hit = 0;
    for (let n = Math.min(maxLen, a.length - i); n >= 2; n--) {
      const p = phrases.get(a.slice(i, i + n).join(''));
      if (p) { out += p; hit = n; break; }
    }
    if (hit) { i += hit; continue; }
    out += map.get(a[i]) || a[i];
    i++;
  }
  return out;
}

const skipped = [];
for (let round = 0; round < 12; round++) {
  let added = 0;
  for (const s of texts) {
    const want = conv(s);
    const a = [...s], w = [...want];
    if (a.length !== w.length) { if (round === 0) skipped.push(s); continue; }
    let got = [...s2t(s)];
    for (let i = 0; i < a.length; i++) {
      if (got[i] === w[i]) continue;
      // The shortest piece around i that OpenCC turns the same way alone.
      let done = false;
      for (let n = 2; n <= 8 && !done; n++) {
        for (let st = Math.max(0, i - n + 1); st <= i && st + n <= a.length && !done; st++) {
          const piece = a.slice(st, st + n).join('');
          if (/[\s'"`\\]/.test(piece)) continue; // kept in a '…' string, split on spaces
          const tw = w.slice(st, st + n).join('');
          if (conv(piece) !== tw || phrases.has(piece)) continue;
          phrases.set(piece, tw);
          maxLen = Math.max(maxLen, n);
          added++;
          done = true;
        }
      }
      got = [...s2t(s)];
    }
  }
  if (!added) break;
}
const bad = texts.filter((s) => !skipped.includes(s) && s2t(s) !== conv(s));
if (bad.length) {
  console.error('still different from OpenCC:\n' + bad.slice(0, 20).map((s) => `  ${s}\n  ${s2t(s)}\n  ${conv(s)}`).join('\n'));
  process.exit(1);
}
// Drop phrases the character map already gets right on their own (the
// WORD_FIX ones stay, for text added later).
for (const [w, t] of Object.entries(WORD_FIX)) if (s2t(w) !== t) { phrases.set(w, t); maxLen = Math.max(maxLen, w.length); }
for (const [p, t] of [...phrases]) {
  if (WORD_FIX[p]) continue;
  phrases.delete(p);
  if (texts.some((s) => !skipped.includes(s) && s.includes(p) && s2t(s) !== conv(s))) phrases.set(p, t);
}
const broken = texts.filter((s) => !skipped.includes(s) && s2t(s) !== conv(s));
if (broken.length) { console.error('WORD_FIX breaks:\n' + broken.slice(0, 20).join('\n')); process.exit(1); }

let pairs = '';
for (const [c, t] of [...map].sort()) pairs += c + t;
const list = [...phrases].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([p, t]) => p + t).join(' ');
writeFileSync('src/i18n/hant.js', `// Simplified → traditional Chinese for the 繁體中文 option, generated by
// scripts/i18n/build-hant.mjs from OpenCC data (Apache-2.0): don't edit.
// PAIRS: each simplified character followed by its traditional one.
// PHRASES: words that need other characters (simplified word, then the same
// number of traditional characters), longest match first.
const PAIRS = '${pairs}';
const PHRASES = '${list}';
// Whole texts that read differently alone.
const TEXTS = ${JSON.stringify(TEXT_FIX)};
const MAP = new Map();
for (let i = 0; i < PAIRS.length; i += 2) MAP.set(PAIRS[i], PAIRS[i + 1]);
const WORDS = new Map();
let longest = 0;
for (const w of PHRASES.split(' ')) {
  if (!w) continue;
  const n = w.length / 2;
  WORDS.set(w.slice(0, n), w.slice(n));
  if (n > longest) longest = n;
}
export function s2t(s) {
  if (!s) return s;
  if (TEXTS[s]) return TEXTS[s];
  let out = '';
  for (let i = 0; i < s.length;) {
    let hit = 0;
    for (let n = Math.min(longest, s.length - i); n >= 2; n--) {
      const t = WORDS.get(s.substr(i, n));
      if (t) { out += t; hit = n; break; }
    }
    if (hit) { i += hit; continue; }
    out += MAP.get(s[i]) || s[i];
    i++;
  }
  return out;
}
`);
console.log(texts.length, 'texts,', map.size, 'characters,', phrases.size, 'phrases,', skipped.length, 'skipped (length changes)');
