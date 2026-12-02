// End-to-end check: word study at the academy (단어 외우기), played in this
// browser (no server). Open the course book, tap word study, pick Korean,
// learn the first new word (hello), get one wrong, then see it in the word book.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/word-study.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } };
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 420, height: 820 }, deviceScaleFactor: S ? 2 : 1, timezoneId: 'Asia/Tokyo' })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2ewords' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#bag-btn', { timeout: 90000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const P = '#academy-panel';

await page.evaluate(() => __mk.panel('academy').show());
await page.waitForSelector(`${P} button.primary`);
const open = await page.textContent(`${P} .order-actions button.primary`);
assert(/Memorise words/.test(open), 'the course book has the word study button: ' + open);
await shot('1-academy');
await page.click(`${P} .order-actions button.primary`);
await page.waitForSelector(`${P} .ws-lang`);
const langs = await page.$$eval(`${P} .ws-lang strong`, (e) => e.map((x) => x.textContent));
assert(langs.join() === 'Korean', 'playing in English, Korean is the language to study: ' + langs);
await page.waitForTimeout(500);
await shot('2-languages');
await page.click(`${P} .ws-lang`);
await page.waitForSelector(`${P} .ws-stats`);
await shot('3-korean');
await page.click(`${P} .order-actions button.primary`); // Study
await page.waitForSelector(`${P} .ws-card`);
assert((await page.textContent(`${P} .ws-word`)) === '안녕하세요', 'the first new word is 안녕하세요');
assert((await page.textContent(`${P} .ws-help`)) === 'annyeonghaseyo', 'with its romanisation');
assert((await page.textContent(`${P} .ws-mean`)) === 'hello', 'and its meaning');
await shot('4-new-card');
await page.click(`${P} .order-actions button.primary`); // Check me
await page.waitForSelector(`${P} .ac-opt`);
await page.waitForTimeout(900); // (an answer faster than 0.8 s doesn't count on the server)
const opts = await page.$$eval(`${P} .ac-opt`, (e) => e.map((x) => x.textContent));
assert(opts.length === 4 && opts.includes('hello'), 'four meanings, hello among them: ' + opts);
await page.click(`${P} .ac-opt:text-is("hello")`);
await page.waitForSelector(`${P} .ac-opt.right`);
const fb = await page.textContent(`${P} .ac-fb`);
assert(/Learned! Next review: tomorrow/.test(fb), 'learned, review tomorrow: ' + fb);
await shot('5-right');
await page.click(`${P} .order-actions button.primary`); // Next: the second word
await page.waitForSelector(`${P} .ws-card`);
assert((await page.textContent(`${P} .ws-word`)) === '감사합니다', 'the next new word');
await page.click(`${P} .order-actions button.primary`);
await page.waitForSelector(`${P} .ac-opt`);
await page.waitForTimeout(900);
await page.click(`${P} .ac-opt:not(:text-is("thank you"))`);
await page.waitForSelector(`${P} .ac-opt.wrong`);
assert(/It means: thank you/.test(await page.textContent(`${P} .ac-fb`)), 'a wrong answer shows the meaning');
await shot('6-wrong');
await page.click(`${P} .order-actions button.chip`); // Stop here
await page.waitForSelector(`${P} .ws-stats`);
await page.click(`${P} .order-actions button.chip`); // Word book
await page.waitForSelector(`${P} .ws-book`);
const book = await page.$$eval(`${P} .ws-book .ac-word b`, (e) => e.map((x) => x.textContent));
assert(book.join() === '안녕하세요', 'the word book holds the learned word: ' + book);
await shot('7-book');

// Levels: four tabs, any of them open from the start; 초급 has its own words.
await page.click(`${P} .ac-back`); // back to Korean
await page.waitForSelector(`${P} .ws-levels`);
const tabs = await page.$$eval(`${P} .ws-levels .chip`, (e) => e.map((x) => x.textContent));
assert(tabs.join() === 'Starter,Beginner,Intermediate,Advanced', 'four level tabs: ' + tabs);
await page.click(`${P} .ws-levels .chip:text-is("Beginner")`);
await page.waitForSelector(`${P} .ws-levels .chip.on:text-is("Beginner")`);
await page.waitForSelector(`${P} .ws-stats`);
const stat = await page.textContent(`${P} .ws-stat b`);
assert(stat === '0 / 1000', 'beginner has its own 1,000 words: ' + stat);
await shot('8-beginner');
await page.click(`${P} .order-actions button.primary`); // Study
await page.waitForSelector(`${P} .ws-card`);
assert((await page.textContent(`${P} .ws-word`)) === '부모님', 'the first beginner word');
assert((await page.textContent(`${P} .ws-mean`)) === 'parents', 'with its meaning');
await shot('9-beginner-card');
await page.click(`${P} .ac-back`);
await page.waitForSelector(`${P} .ws-levels`);
await page.click(`${P} .ws-levels .chip:text-is("Advanced")`);
await page.waitForSelector(`${P} .ws-levels .chip.on:text-is("Advanced")`);
assert(/on their way/.test(await page.textContent(P)), 'advanced: coming soon');
await shot('10-advanced-soon');
assert(!errors.length, 'no page errors: ' + errors.join(' | '));
console.log(process.exitCode ? 'word study: FAILED' : 'word study: ok');
await browser.close();
