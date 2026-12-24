// Language packs (Yozi 2026-12-25): the game's text tables keep only the four
// basic languages (en, ko, ja, zh) in the code everyone downloads. The other
// seven are taken out at build time and each goes to a file of its own,
// dist/lang/<lang>.json, which only players of that language download
// (core/i18n.js loadLanguage, before the game starts).
//
// A table is an object literal at the top level of a module (not inside a
// function, so it is made once) with an `en` string and at least two of the
// seven languages as plain strings, like
//   const X = { hi: { en: 'Hi', ko: '안녕', es: 'Hola', fr: 'Salut' } };
// It becomes
//   const X = { hi: __lt({ en: 'Hi', ko: '안녕' }, 'k3x9a1') };
// and es.json gets { "k3x9a1": "Hola" }. core/lang-fill.js puts the text of
// the language in use back on the object, so the game reads the table as
// before (localName, o[lang], o.es…). `npm run dev` keeps the full tables.
import { parseAst } from 'rolldown/parseAst';

export const PACKED = ['es', 'fr', 'pt', 'id', 'th', 'vi', 'ar'];
const PACK_SET = new Set(PACKED);

const keyName = (p) => (p.type === 'Property' && !p.computed && !p.method && p.kind === 'init'
  ? (p.key.type === 'Identifier' ? p.key.name : typeof p.key.value === 'string' ? p.key.value : null) : null);
// A string literal's text, or null (a template with ${} inside, a number, a call…).
const text = (v) => (v.type === 'Literal' && typeof v.value === 'string' ? v.value
  : v.type === 'TemplateLiteral' && !v.expressions.length ? v.quasis[0].value.cooked : null);

// 32-bit FNV-1a in base 36: a short id from the table's own words.
function hashId(s, salt = 0) {
  let h = 0x811c9dc5 ^ salt;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

const FUNCS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'MethodDefinition', 'PropertyDefinition', 'StaticBlock']);

// code: a module's source. Returns null when nothing changes, else
// { code, packs: { es: { id: text }, … } }. ids: a Map id → the table's
// source, shared across modules, to catch two tables with the same id.
export function splitLanguages(code, ids = new Map(), importFrom = '/src/core/lang-fill.js') {
  if (!/\ben\s*:/.test(code) || !PACKED.some((l) => code.includes(l + ':') || code.includes(`'${l}'`) || code.includes(`"${l}"`))) return null;
  let ast;
  try { ast = parseAst(code); } catch { return null; }
  const hits = [];
  (function walk(node, inFn) {
    if (!node || typeof node.type !== 'string') return;
    if (FUNCS.has(node.type)) inFn = true;
    if (node.type === 'ObjectExpression' && !inFn) {
      const props = node.properties;
      const names = props.map(keyName);
      const enAt = names.indexOf('en');
      const out = props.filter((p, i) => PACK_SET.has(names[i]) && text(p.value) != null);
      if (enAt >= 0 && text(props[enAt].value) != null && out.length >= 2 && names.every((n) => n != null)) {
        hits.push({ node, keep: props.filter((p) => !out.includes(p)), out: out.map((p) => [keyName(p), text(p.value)]) });
        // (its values are strings: nothing inside to walk)
        return;
      }
    }
    for (const k in node) {
      if (k === 'type' || k === 'start' || k === 'end') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => walk(c, inFn));
      else if (v && typeof v === 'object') walk(v, inFn);
    }
  })(ast, false);
  if (!hits.length) return null;
  const packs = {};
  let res = '', at = 0;
  for (const { node, keep, out } of hits.sort((a, b) => a.node.start - b.node.start)) {
    const src = code.slice(node.start, node.end);
    let id, salt = 0;
    while (ids.has(id = hashId(src, salt)) && ids.get(id) !== src) salt++;
    ids.set(id, src);
    for (const [l, s] of out) (packs[l] ||= {})[id] = s;
    res += code.slice(at, node.start) + `__lt({ ${keep.map((p) => code.slice(p.start, p.end)).join(', ')} }, ${JSON.stringify(id)})`;
    at = node.end;
  }
  res += code.slice(at);
  return { code: `import { $T as __lt } from ${JSON.stringify(importFrom)};\n` + res, packs };
}
