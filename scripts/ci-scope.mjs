// Which tests a pull request needs (run by .github/workflows/ci.yml).
//   node scripts/ci-scope.mjs <base-ref>
// prints `full=true|false` and `escape=true|false` for $GITHUB_OUTPUT.
//
// A PR that changes only escape rooms' own files (their models, rules, UI,
// texts, SQL, tests) can't reach the street, shops or multiplayer: the game
// loads a room with import() when someone walks in. So it skips the long
// end-to-end step (about 11 minutes in December 2026). Lint, unit tests,
// build and the download budget always run, and so does
// tests/e2e/escape-smoke.mjs (about 20 s: every room walked into, a shop
// still opens) whenever an escape room file changed.
//
// Files no end-to-end test can see skip it too (`harmless` below): notes,
// SQL (CI never applies it; Yozi runs it by hand), unit tests (npm test runs
// them anyway), the queued TV news, and UI string files whose diff only adds
// lines (a new key changes no text a test already waits for).
//
// The files every room shares (SHARED below) and an escape room's own entry in
// a region's stores.json count as the rooms' too (Yozi 2026-12-19: "leave out
// the CI that has nothing to do with escape rooms"): the smoke test walks into
// every room and opens a shop. Anything else runs the whole suite, and so does
// every push to main, whatever it changed.
import { execFileSync } from 'node:child_process';

// Files every room leans on, or that the rest of the game imports.
export const SHARED = new Set([
  'src/game/escape-room.js', // the room frame; main.js imports it
  'src/game/escape-book.js', // the notebook page; main.js imports it
  'src/game/escape-closeup.js', // the close-up kit every room uses
  'src/core/escape-rules.js', // the rule book (ESCAPE_ROOMS) of every room
]);

// The rooms (the first one, the Euljiro press basement, has its tests named
// escape-room).
const ROOMS = ['press', 'cheshire', 'double', 'gangnam', 'hongdae', 'jewel', 'mannequin', 'masque', 'seongsu', 'prison', 'shaman', 'study', 'train'];

// The room a file belongs to, '' for one of the escape rooms' files that
// belongs to no single room (a SQL file for all of them), or null when the
// file is not an escape room's at all.
export function roomOf(path) {
  if (SHARED.has(path)) return null;
  let m;
  if ((m = path.match(/^src\/(?:core|game)\/escape-([a-z]+)(?:-[a-z-]+)?\.(?:js|css)$/))) return ROOMS.includes(m[1]) ? m[1] : null;
  if ((m = path.match(/^src\/i18n\/escape\/([a-z]+)(?:\/[a-z-]+)?\.js$/))) return ROOMS.includes(m[1]) ? m[1] : null;
  if ((m = path.match(/^tests\/(?:e2e\/)?escape-([a-z]+)(?:-[a-z-]+)?(?:\.test)?\.mjs$/))) return m[1] === 'room' ? 'press' : ROOMS.includes(m[1]) ? m[1] : '';
  if ((m = path.match(/^supabase\/\d+_escape(?:_([a-z]+))?[a-z_]*\.sql$/))) return ROOMS.includes(m[1]) ? m[1] : '';
  return null;
}

// UI string files: src/i18n/<lang>.js and src/i18n/<topic>/<lang>.js.
export const isStrings = (path) => /^src\/i18n\/(?:[a-z-]+\/)*(?:en|ko|ja|zh|es|fr|pt|id|th|vi|ar)\.js$/.test(path);

// Files that change nothing an end-to-end test can see. `addOnly` holds the
// changed files whose diff removes no line.
export function harmless(path, addOnly = new Set()) {
  if (path === 'src/data/news.js' || path.startsWith('src/data/news-next/')) return true;
  if (path.endsWith('.md') || path === 'scripts/ci-scope.mjs') return true; // (this file only picks tests; its own unit test always runs)
  if (/^supabase\/[^/]+\.sql$/.test(path)) return true;
  if (/^tests\/[^/]+\.test\.mjs$/.test(path)) return true;
  return isStrings(path) && addOnly.has(path);
}

// A region's shop list: the same before and after, escape rooms aside?
export const isStores = (path) => /^public\/regions\/[a-z-]+\/stores\.json$/.test(path);
export function onlyEscapeStores(before, after) {
  const rest = (json) => JSON.stringify(JSON.parse(json), (k, v) => (Array.isArray(v) ? v.filter((s) => !s?.escapeRoom) : v));
  return rest(before) === rest(after);
}

// `escapeStores` holds the changed shop lists that pass onlyEscapeStores.
export function scope(files, addOnly = new Set(), escapeStores = new Set()) {
  let full = files.length === 0, escape = false;
  for (const f of files) {
    if (harmless(f, addOnly)) continue;
    if (SHARED.has(f) || escapeStores.has(f)) { escape = true; continue; }
    if (f === 'tests/e2e/no-server.mjs') escape = true;
    const room = roomOf(f);
    if (room === null) full = true;
    else escape = true;
  }
  return { full, escape };
}

// Files Seoul Outing's people lean on (who they are, where they stand, what
// counts their favours, the map they stand on): a PR changing one also runs
// tests/e2e/story-playthrough.mjs, a bot that plays all of them (about 9
// minutes, its own job). Pushes to main and the nightly run always play it.
export const isStory = (path) => /^src\/(?:core|game)\/(?:today-people|first-steps|reach|show-clock|night-carts)\.js$/.test(path)
  || /^src\/i18n\/people\//.test(path) || /^public\/regions\/[a-z-]+\/(?:stores|zones|map)\.json$/.test(path) || path === 'tests/e2e/story-playthrough.mjs';

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2];
  let files = [];
  const addOnly = new Set(), escapeStores = new Set();
  if (base) {
    try {
      files = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
      for (const f of files.filter(isStrings)) {
        const diff = execFileSync('git', ['diff', '-U0', `${base}...HEAD`, '--', f], { encoding: 'utf8' });
        if (!diff.split('\n').some((l) => l.startsWith('-') && !l.startsWith('---'))) addOnly.add(f);
      }
      for (const f of files.filter(isStores)) {
        const at = (ref) => execFileSync('git', ['show', `${ref}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 28 });
        if (onlyEscapeStores(at(execFileSync('git', ['merge-base', base, 'HEAD'], { encoding: 'utf8' }).trim()), at('HEAD'))) escapeStores.add(f);
      }
    } catch (e) {
      files = [];
      console.error(`ci-scope: no diff against ${base} (${e.message.split('\n')[0]}); running everything`);
    }
  }
  const { full, escape } = scope(files, addOnly, escapeStores);
  console.error(`ci-scope: ${files.length} files changed → ${full ? 'whole suite' : 'escape rooms only'}${escape ? ', escape rooms walked into' : ''}`);
  console.log(`full=${full}`);
  console.log(`escape=${escape}`);
  console.log(`story=${!base || files.length === 0 || files.some(isStory)}`);
}
