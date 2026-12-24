// The other half of scripts/lang-split.mjs: in a build, the game's text
// tables carry only en/ko/ja/zh, and each is wrapped in $T(table, id). This
// puts the text of the language in use back on the table, from that
// language's pack (dist/lang/<lang>.json, loaded by core/i18n.js before the
// game starts), so code reads the table as before. Switching language moves
// every table to the new one. No imports: every module with a table imports
// this.
let lang = null, pack = null;
const tables = [];

export function $T(o, id) {
  tables.push([o, id]);
  if (pack && pack[id] != null) o[lang] = pack[id];
  return o;
}

// l: a packed language with its pack, or (l, null) for one kept in the code.
export function fillLanguage(l, p) {
  if (lang && lang !== l) for (const [o] of tables) delete o[lang];
  lang = p ? l : null;
  pack = p || null;
  if (pack) for (const [o, id] of tables) if (pack[id] != null) o[l] = pack[id];
}
