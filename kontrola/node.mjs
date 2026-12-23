import './cases.js';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
const require = createRequire(import.meta.url);
const base = await import('../out-base/es/index.mjs');
const fix = await import('../out-fix/es/index.mjs');
function cmp(label, env) {
  const b = runCases(base, env), f = runCases(fix, env);
  console.log(`\n@@ ${label}`);
  for (const k of Object.keys(b)) console.log(b[k] === f[k] ? `  same | ${k} | ${b[k]}` : `* DIFF | ${k}\n     base ${b[k]}\n     fix  ${f[k]}`);
}
console.log('node', process.version);
cmp('native', { URL, URLSearchParams });
const w = require('whatwg-url'); cmp('whatwg-url', w);
const { JSDOM } = require('jsdom'); const d = new JSDOM('<p>', { url: 'https://e.com', runScripts: 'outside-only' });
cmp('jsdom window', { URL: d.window.URL, URLSearchParams: d.window.URLSearchParams });
try { const C = require('core-js-pure/actual/url'), P = require('core-js-pure/actual/url-search-params'); cmp('core-js-pure', { URL: C, URLSearchParams: P }); } catch (e) { console.log('core-js fail', e.message); }
try { const R = require('./rn-url.cjs'); cmp('react-native', { URL: R.URL, URLSearchParams: R.URLSearchParams }); } catch (e) { console.log('RN fail', e.message); }
// no global URL
{
  const U = globalThis.URL, P = globalThis.URLSearchParams; delete globalThis.URL; delete globalThis.URLSearchParams;
  try { const m = require('../out-fix/cjs/index.cjs'); console.log('\nno global URL: import ok, typeof URL', typeof URL, JSON.stringify(m.copy({ a: [new Date(0)] })), JSON.stringify(m.copyStrict({ a: 1 }))); } finally { globalThis.URL = U; globalThis.URLSearchParams = P; }
  const src = require('fs').readFileSync(new URL('../out-fix/umd/index.js', import.meta.url), 'utf8');
  const ctx = vm.createContext({}); vm.runInContext(src, ctx);
  console.log('bare vm context:', vm.runInContext(`typeof URL + ' ' + JSON.stringify(globalThis['fast-copy'].copy({a:[1,{b:2}]}))`, ctx));
}
if (process.argv[2] === 'bench') {
  class Pt { constructor() { this.x = 1; this.y = 2; } }
  const data = { simple: { a: 1, b: 'x', c: true }, nested: { a: { b: { c: [1, 2, { d: 3 }] } }, e: [{}, {}, {}] }, classes: Array.from({ length: 50 }, () => new Pt()), dates: Array.from({ length: 50 }, () => new Date()), maps: Array.from({ length: 20 }, () => new Map([[1, { a: 1 }]])) };
  console.log('\nbench ops/s ratio fix/base (median of 15 interleaved)');
  for (const [k, v] of Object.entries(data)) for (const m of ['copy', 'copyStrict']) {
    const run = (f) => { const s = performance.now(); let n = 0; while (performance.now() - s < 60) { for (let i = 0; i < 50; i++) f(v); n += 50; } return n / (performance.now() - s); };
    const r = []; run(base[m]); run(fix[m]);
    for (let i = 0; i < 15; i++) { let x, y; if (i % 2) { x = run(base[m]); y = run(fix[m]); } else { y = run(fix[m]); x = run(base[m]); } r.push(y / x); }
    r.sort((a, b) => a - b); console.log(`  ${k} ${m}: ${r[7].toFixed(3)} (${r[2].toFixed(2)}-${r[12].toFixed(2)})`);
  }
  const u = new URL('https://e.com/?a=1'); let s = performance.now(); for (let i = 0; i < 1e5; i++) fix.copy(u); console.log('  fix copy(URL) us', ((performance.now() - s) / 100).toFixed(2));
}
