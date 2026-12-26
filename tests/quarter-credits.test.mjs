// The open data's credit with the all-1/4 size (src/game/quarter-credits.js, public/map-data.html).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAP_CREDIT, PAGE, LABEL } from '../src/game/quarter-credits.js';
import { LANGUAGES } from '../src/i18n/languages.js';

test('every source is named with its licence on the page', () => {
  const html = readFileSync(new URL('../public/' + PAGE, import.meta.url), 'utf8');
  for (const s of ['openstreetmap.org/copyright', 'opendatacommons.org/licenses/odbl/1-0', 'Overture Maps Foundation', '10.5281/zenodo.8174931', 'creativecommons.org/licenses/by/4.0']) assert.equal(html.split(s).length > 2, true, s); // (Korean and English)
  assert.match(MAP_CREDIT, /OpenStreetMap contributors.*Overture/);
});
test('the row in Settings has every language', () => {
  for (const { code } of LANGUAGES) if (code !== 'zht') assert.ok(LABEL[code], code);
});
test('Settings still has the row it goes after', () => {
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /class="setting-row" href="terms.html"/);
});
