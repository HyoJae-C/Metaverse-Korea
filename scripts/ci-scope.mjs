// Which tests a pull request needs (run by .github/workflows/ci.yml).
//   node scripts/ci-scope.mjs <base-ref>
// prints `full=true|false` and `rooms=<e2e names>` for $GITHUB_OUTPUT.
//
// A PR that changes only one escape room's own files (its models, rules,
// UI, texts, SQL, tests) can't reach the street, shops or multiplayer: the
// game loads a room with import() when someone walks in. So it skips the
// long end-to-end step (about 11 minutes in December 2026) and runs that
// room's own e2e instead. Lint, unit tests, build and the download budget
// always run.
//
// Anything else runs the whole suite: a file outside the escape rooms, or a
// file every room shares (SHARED below). A changed room's e2e runs either
// way.
import { execFileSync } from 'node:child_process';

// Files every room leans on, or that the rest of the game imports.
export const SHARED = new Set([
  'src/game/escape-room.js', // the room frame; main.js imports it
  'src/game/escape-book.js', // the notebook page; main.js imports it
  'src/game/escape-closeup.js', // the close-up kit every room uses
  'src/core/escape-rules.js', // the rule book (ESCAPE_ROOMS) of every room
]);

// Rooms and their e2e script in tests/e2e/ (the first room, the Euljiro
// press basement, is escape-room.mjs).
const E2E = { press: 'escape-room', gangnam: 'escape-gangnam', hongdae: 'escape-hongdae', jewel: 'escape-jewel', seongsu: 'escape-seongsu', shaman: 'escape-shaman', study: 'escape-study' };
const ROOMS = Object.keys(E2E);

// The room a file belongs to, '' for one of the escape rooms' files that
// belongs to no single room (a SQL file for all of them), or null when the
// file is not an escape room's at all.
export function roomOf(path) {
  if (SHARED.has(path)) return null;
  let m;
  if ((m = path.match(/^src\/(?:core|game)\/escape-([a-z]+)(?:-[a-z-]+)?\.js$/))) return ROOMS.includes(m[1]) ? m[1] : null;
  if ((m = path.match(/^src\/i18n\/escape\/([a-z]+)(?:\/[a-z-]+)?\.js$/))) return ROOMS.includes(m[1]) ? m[1] : null;
  if ((m = path.match(/^tests\/(?:e2e\/)?escape-([a-z]+)(?:\.test)?\.mjs$/))) return m[1] === 'room' ? 'press' : ROOMS.includes(m[1]) ? m[1] : null;
  if ((m = path.match(/^supabase\/\d+_escape(?:_([a-z]+))?[a-z_]*\.sql$/))) return ROOMS.includes(m[1]) ? m[1] : '';
  return null;
}

// Files that change nothing a test can see: the TV news lines and notes.
const harmless = (path) => path === 'src/data/news.js' || /^docs\/.*\.md$/.test(path);

export function scope(files) {
  const rooms = new Set();
  let full = files.length === 0;
  for (const f of files) {
    if (harmless(f)) continue;
    const room = roomOf(f);
    if (room === null) { full = true; if (SHARED.has(f)) rooms.add('press'); continue; }
    if (room) rooms.add(room);
  }
  // A room's SQL alone (no room named) still gets the first room's run.
  if (!full && rooms.size === 0) rooms.add('press');
  return { full, rooms: [...rooms].map((r) => E2E[r]) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2];
  let files = [];
  if (base) {
    try {
      files = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
    } catch (e) {
      console.error(`ci-scope: no diff against ${base} (${e.message.split('\n')[0]}); running everything`);
    }
  }
  const { full, rooms } = scope(files);
  console.error(`ci-scope: ${files.length} files changed → ${full ? 'whole suite' : 'escape rooms only'}${rooms.length ? `, room e2e: ${rooms.join(' ')}` : ''}`);
  console.log(`full=${full}`);
  console.log(`rooms=${rooms.join(' ')}`);
}
