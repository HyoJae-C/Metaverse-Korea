// Search-engine files: robots.txt points at the sitemap, every sitemap URL is a
// real page, and the generated about pages match scripts/build-seo-pages.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { files, SITE, PAGES } from '../scripts/build-seo-pages.mjs';
import { GUIDE_PATHS, updatesPage } from '../scripts/build-guide-pages.mjs';
import { NEWS } from '../src/data/news.js';

// Pages made at build time (vite.config.js), not committed under public/.
const BUILT = ['guide/updates/'];
const words = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

test('robots.txt allows crawling and names the sitemap', () => {
  const robots = readFileSync('public/robots.txt', 'utf8');
  assert.match(robots, /User-agent: \*/);
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m);
  assert.match(robots, new RegExp(`Sitemap: ${SITE}sitemap.xml`));
});

test('generated SEO pages are up to date (run node scripts/build-seo-pages.mjs)', () => {
  for (const [path, text] of Object.entries(files())) {
    assert.ok(existsSync(path), `${path} missing`);
    assert.equal(readFileSync(path, 'utf8'), text, `${path} is stale`);
  }
});

test('every sitemap URL is a file in public/ or the game page', () => {
  const locs = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= PAGES.length + 1);
  for (const loc of locs) {
    assert.ok(loc.startsWith(SITE), loc);
    const rel = loc.slice(SITE.length);
    if (rel === '' || BUILT.includes(rel)) continue;
    const file = rel.endsWith('/') ? `public/${rel}index.html` : `public/${rel}`;
    assert.ok(existsSync(file), `${loc} → ${file} missing`);
  }
});

test('game page has a title, description and canonical URL', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /<title>[^<]{10,}<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{50,160}"/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}"`));
});

test('every guide page is in the sitemap and has real text to read', () => {
  const map = readFileSync('public/sitemap.xml', 'utf8');
  for (const path of GUIDE_PATHS) {
    assert.ok(map.includes(`<loc>${SITE}${path}</loc>`), `${path} not in sitemap`);
    if (BUILT.includes(path)) continue;
    const html = readFileSync(`public/${path}index.html`, 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}${path}"`));
    assert.ok(words(html) >= 350, `${path}: only ${words(html)} words`);
  }
});

test('guide links point at pages that exist', () => {
  for (const path of GUIDE_PATHS.filter((p) => !BUILT.includes(p))) {
    const html = readFileSync(`public/${path}index.html`, 'utf8');
    for (const [, href] of html.matchAll(/href="(\.\.\/[^"#]*)"/g)) {
      const target = new URL(href, `${SITE}${path}`).pathname.slice(1);
      if (target === '' || BUILT.includes(target)) continue;
      const file = target.endsWith('/') ? `public/${target}index.html` : `public/${target}`;
      assert.ok(existsSync(file), `${path} links to missing ${target}`);
    }
  }
});

test('the updates page lists every TV news line in English', () => {
  const html = updatesPage(NEWS);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  for (const n of NEWS) assert.ok(html.includes(esc(n.t.en)), n.t.en);
});
