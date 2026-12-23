import fs from 'node:fs';
import http from 'node:http';
import * as pw from 'playwright';
const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html'); s.end('<p>x'); }).listen(8123);
for (const n of ['chromium', 'firefox', 'webkit']) {
  const b = await pw[n].launch(); const p = await b.newPage(); await p.goto('http://localhost:8123/');
  await p.addScriptTag({ content: fs.readFileSync('kontrola/cases.js', 'utf8') });
  const res = {};
  for (const v of ['base', 'fix']) {
    await p.evaluate(fs.readFileSync(`out-${v}/umd/index.js`, 'utf8'));
    res[v] = await p.evaluate(async () => { const i = document.createElement('iframe'); document.body.append(i); return runCases(window['fast-copy'], { URL, URLSearchParams, foreign: i.contentWindow }); });
  }
  console.log(`\n@@ ${n} ${b.version()}`);
  for (const k of Object.keys(res.base)) console.log(res.base[k] === res.fix[k] ? `  same | ${k} | ${res.base[k]}` : `* DIFF | ${k}\n     base ${res.base[k]}\n     fix  ${res.fix[k]}`);
  await b.close();
}
srv.close();
