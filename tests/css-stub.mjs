// Panels import their styles (import './panels.css'), which Vite turns into
// a stylesheet. Node can't load CSS, so in tests such an import is empty.
// (npm test runs node with --import ./tests/css-stub.mjs.)
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, context);
}`));
