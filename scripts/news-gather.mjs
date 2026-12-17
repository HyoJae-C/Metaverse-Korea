// Moves queued MODU NEWS lines (src/data/news-next/*.js) to the top of
// src/data/news.js, newest first, keeps the newest 12 and deletes the queued
// files. Run it in a small news PR of its own:
//   node scripts/news-gather.mjs
//
// Why a queue: every feature PR used to add its line at the top of news.js,
// the same spot, so any two PRs open at once clashed there (30 of the 41
// main-merge conflicts from 2026-11-30 to 12-17 were that line alone). A
// queued file has a name of its own, so feature PRs never clash; the news
// goes on the TVs when the queue is gathered (Yozi 2026-12-17: the news may
// be gathered later, not with every PR).
import { readdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

export const MAX_NEWS = 12;
const root = fileURLToPath(new URL('..', import.meta.url));
export const QUEUE_DIR = join(root, 'src/data/news-next');
const NEWS_FILE = join(root, 'src/data/news.js');

// The part of news.js above the list, kept as it is.
export function headOf(text) {
  const at = text.indexOf('export const NEWS = [');
  if (at < 0) throw new Error('news.js: no `export const NEWS = [`');
  return text.slice(0, at);
}

// One news line written the way news.js keeps them.
const entry = (n) => [
  `  { d: '${n.d}', e: '${n.e}', t: {`,
  ...Object.entries(n.t).map(([k, v]) => `    ${k}: ${JSON.stringify(v)},`),
  '  } },',
].join('\n');

export const formatNews = (head, list) => `${head}export const NEWS = [\n${list.map(entry).join('\n')}\n];\n`;

// Newest first; queued lines go above older lines of the same day.
export function gather(news, queued) {
  const fresh = [...queued].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  const all = [...fresh, ...news].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  return all.slice(0, MAX_NEWS);
}

export async function readQueue(dir = QUEUE_DIR) {
  const files = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
  const out = [];
  for (const f of files) out.push({ file: join(dir, f), news: (await import(pathToFileURL(join(dir, f)))).default });
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const queue = await readQueue();
  if (!queue.length) {
    console.log('news-gather: the queue is empty');
  } else {
    const { NEWS } = await import(pathToFileURL(NEWS_FILE));
    const text = readFileSync(NEWS_FILE, 'utf8');
    const list = gather(NEWS, queue.map((q) => q.news));
    writeFileSync(NEWS_FILE, formatNews(headOf(text), list));
    for (const q of queue) unlinkSync(q.file);
    console.log(`news-gather: ${queue.length} line(s) moved to news.js, ${NEWS.length + queue.length - list.length} old line(s) dropped`);
  }
}
