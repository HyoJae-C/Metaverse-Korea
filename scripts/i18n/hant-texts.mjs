// Every simplified Chinese text the game turns into 繁體中文 with s2t():
// `zh` fields in src/ and public/regions, the UI strings (src/i18n/zh.js),
// the guide (src/help/zh.js) and the Chinese meanings of the Korean word
// books (src/data/words/ko*.js). Used by build-hant.mjs and tests/hant.test.mjs.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HAN = /[㐀-鿿]/;
const unescape = (s) => s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|.)/g, (m, e) => {
  if (e[0] === 'u') return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
  return e === 'n' ? '\n' : e === 't' ? '\t' : e;
});
const strings = (v, out) => {
  if (typeof v === 'string') { if (HAN.test(v)) out.push(v); } else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
};
const load = (p) => import(pathToFileURL(resolve(p)).href);

export async function chineseTexts(root = '.') {
  const texts = [];
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(js|mjs|json)$/.test(f)) files.push(p); } };
  walk(join(root, 'src'));
  walk(join(root, 'public/regions'));
  for (const f of files) {
    if (f.endsWith(join('i18n', 'hant.js'))) continue;
    const src = readFileSync(f, 'utf8');
    // zh: '…' / "zh": "…" / zh: `…`
    for (const m of src.matchAll(/\bzh"?\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) if (HAN.test(m[2])) texts.push(unescape(m[2]));
  }
  strings((await load(join(root, 'src/i18n/zh.js'))).ZH, texts);
  strings((await load(join(root, 'src/help/zh.js'))).HELP, texts);
  for (const f of readdirSync(join(root, 'src/data/words'))) {
    if (!/^ko\d*\.js$/.test(f)) continue;
    for (const w of (await load(join(root, 'src/data/words', f))).WORDS) if (HAN.test(w[3] || '')) texts.push(w[3]);
  }
  return texts;
}
