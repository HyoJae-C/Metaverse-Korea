// The Seoul guide: plain-HTML pages a search engine (and an ad reviewer) can
// read, kept apart from the game so they add nothing to its download.
//   public/guide/index.html               the guide's front page
//   public/guide/<place>/index.html       one page per neighbourhood or landmark
//   public/guide/how-to-play/index.html   controls and things to do
//   public/guide/faq/index.html           common questions
//   guide/updates/index.html              made at build time from src/data/news.js
//                                         (vite.config.js), so adding a news line
//                                         needs no extra step
// The words are in scripts/data/guide-text.mjs. scripts/build-seo-pages.mjs
// writes these files with the about pages and lists them in the sitemap:
//   node scripts/build-seo-pages.mjs
import { PLACES, HOW_TO_PLAY, FAQ, GUIDE_HOME, UPDATES, REVIEWED } from './data/guide-text.mjs';
import { GAME_EXTRA } from './data/guide-game.mjs';

const SITE = 'https://moduseoul.com/';
const CONTACT = 'yozi999a@gmail.com'; // the same address as privacy.html

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Relative link from a page at `from` (e.g. 'guide/faq/') to `to` (site-root path).
const rel = (from, to) => '../'.repeat(from.split('/').filter(Boolean).length) + to;
// Escape, then turn [text](path) into a link relative to the page.
const inline = (from, s) => esc(s).replace(/\[([^\]]+)\]\(([^)]*)\)/g, (_, t, p) => `<a href="${rel(from, p)}">${t}</a>`);

export const placePath = (slug) => `guide/${slug}/`;
export const GUIDE_PATHS = ['guide/', ...PLACES.map((p) => placePath(p.slug)), 'guide/how-to-play/', 'guide/faq/', 'guide/updates/'];

function page(path, { title, description, body, ld }) {
  const nav = [['', 'Play'], ['guide/', 'Seoul guide'], ['guide/how-to-play/', 'How to play'], ['guide/faq/', 'FAQ'], ['guide/updates/', 'Updates'], ['about/', 'About']]
    .map(([to, label]) => `<a href="${rel(path, to)}">${label}</a>`).join('\n    ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="google-adsense-account" content="ca-pub-4337373973481597" />
<link rel="canonical" href="${SITE}${path}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Modu Seoul" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${SITE}${path}" />
<meta property="og:image" content="${SITE}og.png?v=4" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" type="image/png" href="${rel(path, 'favicon.png')}" />
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` : ''}<style>
  :root { --ink: #3d3530; --soft: #7a6e66; --bg: #fffaf2; --card: #ffffff; --accent: #c8452f; --line: #eadfd3; }
  @media (prefers-color-scheme: dark) { :root { --ink: #f3ece4; --soft: #b9aea5; --bg: #221e1b; --card: #2d2824; --accent: #ff8a75; --line: #3d3631; } }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 17px/1.7 system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Hiragino Sans", "PingFang SC", sans-serif; }
  header { border-bottom: 1px solid var(--line); background: var(--card); }
  header div { max-width: 760px; margin: 0 auto; padding: 10px 16px; display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: baseline; font-size: 15px; }
  header b a { color: var(--ink); text-decoration: none; font-size: 18px; }
  main { max-width: 760px; margin: 0 auto; padding: 20px 16px 48px; }
  h1 { font-size: 30px; line-height: 1.25; margin: 12px 0 8px; }
  h2 { font-size: 21px; margin: 28px 0 6px; }
  h3 { font-size: 18px; margin: 18px 0 4px; }
  .lead { font-size: 19px; }
  .ko { color: var(--soft); font-weight: 400; }
  .game { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 4px 18px 10px; margin-top: 28px; }
  .play { display: inline-block; background: var(--accent); color: #fff; text-decoration: none; font-weight: 700; padding: 10px 22px; border-radius: 999px; }
  .soft { color: var(--soft); font-size: 15px; }
  a { color: var(--accent); }
  ul.places { padding-left: 20px; }
  ul.places li { margin: 8px 0; }
  figure { margin: 22px 0; }
  figure img { display: block; width: 100%; height: auto; border-radius: 12px; border: 1px solid var(--line); }
  figcaption { color: var(--soft); font-size: 15px; margin-top: 6px; }
  footer { max-width: 760px; margin: 0 auto; padding: 16px 16px 40px; border-top: 1px solid var(--line); }
</style>
</head>
<body>
<header><div>
    <b><a href="${rel(path, 'guide/')}">Modu Seoul</a></b>
    ${nav}
</div></header>
<main>
${body}
</main>
<footer class="soft">
  <p>Modu Seoul (모두서울) is a free 3D trip to Seoul in your web browser. All shops, brands and products in the game are fictional samples. Real-world information on these pages was last reviewed in ${REVIEWED}; opening hours, prices and events change, so check official sources before you visit.</p>
  <p>Contact: <a href="mailto:${CONTACT}">${CONTACT}</a> · <a href="${rel(path, 'privacy.html')}">Privacy</a> · <a href="${rel(path, 'terms.html')}">Terms</a> · Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors</p>
</footer>
</body>
</html>
`;
}

const paras = (path, list) => list.map((t) => `<p>${inline(path, t)}</p>`).join('\n');
const sections = (path, list) => list.map(([h, ps]) => `<h2>${esc(h)}</h2>\n${paras(path, ps)}`).join('\n');
const bySlug = (slug) => PLACES.find((p) => p.slug === slug);

// A screenshot from the game (public/guide/<slug>/<file>.webp, 960x600).
const shot = (slug, [file, alt, caption], lazy) => `<figure><img src="${rel(placePath(slug), `guide/${slug}/${file}.webp`)}" width="960" height="600" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} /><figcaption>${esc(caption)}</figcaption></figure>`;

export function placePage(p) {
  const path = placePath(p.slug);
  const extra = GAME_EXTRA[p.slug] || { shots: [], tryIt: [] };
  const [first, ...rest] = extra.shots;
  const tryIt = extra.tryIt.length ? `<h3>Things to try there in the game</h3>\n<ul>\n${extra.tryIt.map((t) => `<li>${inline(path, t)}</li>`).join('\n')}\n</ul>` : '';
  const related = p.related.map(bySlug).map((q) => `<li><a href="${rel(path, placePath(q.slug))}">${esc(q.name)}</a></li>`).join('\n');
  const body = `<p class="soft"><a href="${rel(path, 'guide/')}">Seoul guide</a> › ${esc(p.name)}</p>
<h1>${esc(p.name)} <span class="ko" lang="ko">${esc(p.ko)}</span></h1>
<p class="lead">${inline(path, p.lead)}</p>
${first ? shot(p.slug, first, false) : ''}
${sections(path, p.sections)}
<section class="game">
<h2>In Modu Seoul</h2>
${paras(path, p.game)}
${rest.map((s) => shot(p.slug, s, true)).join('\n')}
${tryIt}
<p><a class="play" href="${rel(path, '')}">▶ Walk it in 3D</a></p>
</section>
<h2>More of Seoul</h2>
<ul class="places">
${related}
<li><a href="${rel(path, 'guide/')}">The whole Seoul guide</a></li>
</ul>`;
  const about = p.topic ? undefined : { '@type': 'Place', name: `${p.name} (${p.ko})`, containedInPlace: { '@type': 'City', name: 'Seoul' } };
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.description, inLanguage: 'en', about, publisher: { '@type': 'Organization', name: 'Modu Seoul', url: SITE } };
  return page(path, { title: p.title, description: p.description, body, ld });
}

export function guideHome() {
  const path = 'guide/';
  const groups = GUIDE_HOME.groups.map(([h, slugs]) => `<h2>${esc(h)}</h2>\n<ul class="places">\n${slugs.map(bySlug).map((q) => `<li><a href="${rel(path, placePath(q.slug))}"><b>${esc(q.name)}</b></a> <span class="ko" lang="ko">${esc(q.ko)}</span><br />${esc(q.description.replace(/^A guide to /, ''))}</li>`).join('\n')}\n</ul>`).join('\n');
  const body = `<h1>${esc(GUIDE_HOME.h1)}</h1>
<p class="lead">${inline(path, GUIDE_HOME.lead)}</p>
${paras(path, GUIDE_HOME.intro)}
${groups}
<h2>Playing Modu Seoul</h2>
<ul class="places">
<li><a href="${rel(path, 'guide/how-to-play/')}"><b>How to play</b></a>: controls, getting around and things to do</li>
<li><a href="${rel(path, 'guide/faq/')}"><b>FAQ</b></a>: common questions</li>
<li><a href="${rel(path, 'guide/updates/')}"><b>Updates</b></a>: what's new in the game</li>
</ul>
<p><a class="play" href="${rel(path, '')}">▶ Play Modu Seoul</a></p>`;
  return page(path, { title: GUIDE_HOME.title, description: GUIDE_HOME.description, body });
}

export function howToPlay() {
  const path = 'guide/how-to-play/';
  const body = `<h1>${esc(HOW_TO_PLAY.h1)}</h1>
<p class="lead">${inline(path, HOW_TO_PLAY.lead)}</p>
${sections(path, HOW_TO_PLAY.sections)}
<p><a class="play" href="${rel(path, '')}">▶ Play now</a></p>`;
  return page(path, { title: HOW_TO_PLAY.title, description: HOW_TO_PLAY.description, body });
}

export function faqPage() {
  const path = 'guide/faq/';
  const body = `<h1>${esc(FAQ.h1)}</h1>
<p class="lead">${inline(path, FAQ.lead)}</p>
${FAQ.qa.map(([q, a]) => `<h2>${esc(q)}</h2>\n<p>${inline(path, a)}</p>`).join('\n')}
<h2>Contact</h2>
<p>Questions, bug reports and data requests: <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`;
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') } })) };
  return page(path, { title: FAQ.title, description: FAQ.description, body, ld });
}

// news: the NEWS list from src/data/news.js (newest first).
export function updatesPage(news) {
  const path = 'guide/updates/';
  const fmt = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const days = [];
  for (const n of news) {
    if (days.at(-1)?.d !== n.d) days.push({ d: n.d, items: [] });
    days.at(-1).items.push(n);
  }
  const body = `<h1>${esc(UPDATES.h1)}</h1>
<p class="lead">${esc(UPDATES.lead)}</p>
${days.map((g) => `<h2>${esc(fmt(g.d))}</h2>\n<ul>\n${g.items.map((n) => `<li>${esc(n.e)} ${esc(n.t.en)}</li>`).join('\n')}\n</ul>`).join('\n')}
<p>Want to see them yourself? <a href="${rel(path, '')}">Play Modu Seoul</a>, or read the <a href="${rel(path, 'guide/')}">Seoul guide</a>.</p>`;
  return page(path, { title: UPDATES.title, description: UPDATES.description, body });
}

// Files committed under public/ (the updates page is made at build time).
export function guideFiles() {
  const out = { 'public/guide/index.html': guideHome() };
  for (const p of PLACES) out[`public/${placePath(p.slug)}index.html`] = placePage(p);
  out['public/guide/how-to-play/index.html'] = howToPlay();
  out['public/guide/faq/index.html'] = faqPage();
  return out;
}
