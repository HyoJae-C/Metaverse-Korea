import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { sumAssets } = await import('../src/core/wallet-assets.js');
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('bank: savings account plus open term deposits', () => {
  const s = sumAssets({ coins: 1000, sv: { amount: 50000, got: 25, deposits: [{ n: 100000 }, { n: 20000 }] } });
  assert.deepEqual(s.bank, { saved: 50000, locked: 120000, got: 25, total: 170000 });
  assert.equal(s.stocks, null, 'no market answer: no stocks line');
  assert.equal(s.total, 171000);
});

test('stocks: holdings at the last price, plus buy orders still waiting', () => {
  const mk = { status: 'ok', themes: [{ id: 'ai1', price: 1000 }, { id: 'semi2', price: 500 }] };
  const mine = { status: 'ok', holdings: [{ theme: 'ai1', units: 12.5, cost: 10000 }], orders: [
    { side: 'buy', status: 'pending', won: 3000 }, { side: 'buy', status: 'filled', won: 9999 }, { side: 'sell', status: 'pending', won: 0 }] };
  const s = sumAssets({ coins: 0, mk, mine });
  assert.equal(s.stocks.value, 12500);
  assert.equal(s.stocks.pending, 3000);
  assert.equal(s.stocks.total, 15500);
  assert.equal(s.stocks.pct, 0.25);
  assert.equal(s.total, 15500);
});

test('offline or signed out: nothing to show', () => {
  const s = sumAssets({ coins: 500, mk: { status: 'offline' }, mine: { status: 'offline' } });
  assert.equal(s.bank, null);
  assert.equal(s.stocks, null);
});

test('wallet box loads on first open, every language has its words', () => {
  const main = read('src/main.js');
  assert.match(main, /import\('\.\/game\/wallet-assets\.js'\)/);
  assert.doesNotMatch(main, /^import .*wallet-assets/m, 'not in the first download');
  for (const lang of ['en', 'ko', 'ja', 'zh', 'es', 'ar', 'vi', 'fr', 'pt', 'th', 'id']) {
    const src = read(`src/i18n/${lang}.js`);
    for (const k of ['wallet.assets', 'wallet.bank', 'wallet.bankLine', 'wallet.stocks', 'wallet.stocksLine', 'wallet.assetsTotal']) assert.ok(src.includes(`'${k}'`), `${lang} ${k}`);
  }
});
