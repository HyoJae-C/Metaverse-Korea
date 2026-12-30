# MODU NEWS queue

A PR that adds or changes something players can see puts its TV news line
here, as a file of its own, instead of editing `src/data/news.js`. Every file
has its own name, so PRs open at the same time never clash over the news.

Name the file after the feature (`player-level.js`, `seoul-outing.js`) and
write the line the way `news.js` keeps them:

```js
export default { d: '2026-12-17', e: '🌱', t: {
  en: "…", ko: "…", ja: "…", zh: "…", es: "…", fr: "…",
  pt: "…", id: "…", th: "…", vi: "…", ar: "…",
} };
```

`d` is the day it goes live (the merge day; fix it when gathering if it
slipped). Every language is needed, 6 to 110 characters (`npm test` checks
the queue too).

A big one can also take a line in `src/data/start-news.js` (the start screen on
computers, 4 lines).

The queue is not on the TVs yet. `node scripts/news-gather.mjs` moves every
queued line to the top of `news.js`, newest first, keeps 12 and deletes the
queued files; run it in a small news PR of its own, for example with the
06:00–07:00 KST batch.
