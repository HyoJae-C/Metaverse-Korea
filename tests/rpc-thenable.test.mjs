import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A Supabase rpc() is only a thenable (then, no catch or finally): calling
// .catch on it throws, and the tap that did it silently does nothing (the Lv 50
// mat window, 2026-12-27). Wrap it: Promise.resolve(c.rpc(…)).catch(…).
test('no rpc(...) call chains .catch or .finally straight onto the builder', () => {
  const bad = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/\.rpc\((?:[^()]|\([^()]*\))*\)\s*\.(catch|finally)\(/.test(l) && !/Promise\.resolve\(\s*[\w.?]*\.rpc\(/.test(l)) bad.push(p + ':' + (i + 1)); }); } };
  walk(new URL('../src', import.meta.url).pathname);
  assert.deepEqual(bad, []);
});
