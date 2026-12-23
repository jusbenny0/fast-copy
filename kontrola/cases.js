// UMD-ish: defines globalThis.runCases(lib, env) -> {name: result}
globalThis.runCases = function (lib, env) {
  const { copy, copyStrict, createCopier } = lib;
  const URL_ = env.URL, USP = env.URLSearchParams;
  const out = {};
  const t = (name, f) => { let r; try { r = f(); } catch (e) { r = 'THROWS ' + e.name + ': ' + String(e.message).slice(0, 70); } out[name] = typeof r === 'string' ? r : JSON.stringify(r); };
  const H = 'https://u:p@example.com:8080/p?a=1&a=2&e=&s=a+b#h';
  for (const [n, c] of [['copy', copy], ['strict', copyStrict]]) {
    const u = () => new URL_(H), p = () => new USP('a=1&a=2&e=&s=a+b');
    t(n + ' url', () => { const o = u(), r = c(o); return [r !== o, r.href === H, r instanceof URL_]; });
    t(n + ' usp', () => { const o = p(), r = c(o); return [r !== o, r.toString(), r instanceof USP]; });
    t(n + ' nested obj', () => { const r = c({ x: { u: u(), p: p() } }); return [r.x.u.href === H, r.x.p.toString()]; });
    t(n + ' array', () => { const r = c([u(), p()]); return [r[0].href === H, r[1].toString()]; });
    t(n + ' map', () => { const k = u(); const r = c(new Map([[k, p()]])); const [[a, b]] = [...r]; return [a !== k, a.href === H, b.toString()]; });
    t(n + ' set', () => { const r = [...c(new Set([u(), p()]))]; return [r[0].href === H, r[1].toString()]; });
    t(n + ' same twice shared', () => { const a = u(), b = p(); const r = c({ a, a2: a, b, b2: b }); return [r.a === r.a2, r.b === r.b2, r.a.href === H, r.b2.toString()]; });
    t(n + ' cycle', () => { const a = u(), b = p(); a.self = a; b.self = b; const x = c(a), y = c(b); return [x.self === x, x.self === a, y.self === y, y.self === b, 'self' in x]; });
    t(n + ' custom props', () => { const a = Object.assign(u(), { m: { z: 1 } }), b = Object.assign(p(), { m: { z: 1 } }); const x = c(a), y = c(b); return [x.m, x.m === a.m, y.m, y.m === b.m, y.toString()]; });
    t(n + ' subclass', () => { class A extends URL_ { get up() { return this.host.toUpperCase(); } } class B extends USP {} const x = c(new A(H)), y = c(new B('q=1')); return [x instanceof A, x.up, y instanceof B, y.toString()]; });
    t(n + ' subclass other ctor url', () => { class A extends URL_ { constructor(path, base) { super(path, base || 'https://b.example/'); } } return c(new A('/z')).href; });
    t(n + ' subclass ctor throws', () => { class A extends USP { constructor(o) { super(); if (!o.k) throw new Error('need k'); this.k = o.k; this.set('k', o.k); } } const r = c(new A({ k: 'v' })); return [r.k, r.toString()]; });
    t(n + ' setPrototypeOf custom', () => { const pr = Object.create(URL_.prototype, { extra: { value: 7 } }); const r = c(Object.setPrototypeOf(u(), pr)); return [r.extra, r.href === H]; });
    t(n + ' null proto', () => { const r = c(Object.setPrototypeOf(u(), null)); return Object.prototype.toString.call(r); });
    t(n + ' bare Object.create(URL.prototype)', () => typeof c(Object.create(URL_.prototype)));
    t(n + ' bare Object.create(USP.prototype)', () => typeof c(Object.create(USP.prototype)));
    t(n + ' frozen', () => { const r = c(Object.freeze(u())), q = c(Object.freeze(p())); r.hash = 'x'; q.append('n', '1'); return [r.hash, q.toString(), Object.isFrozen(r)]; });
    t(n + ' live link', () => { const o = u(); o.searchParams; const r = c(o); r.searchParams.set('a', '9'); return [r.search, o.search]; });
    t(n + ' url + its params', () => { const o = u(); const r = c({ o, p: o.searchParams }); return [r.o.searchParams === r.p, r.o.searchParams.toString(), r.p.toString()]; });
    t(n + ' params detached from orig', () => { const o = u(); const r = c(o.searchParams); r.set('a', '9'); return [r.toString(), o.search]; });
    t(n + ' empty', () => { const r = c(new URL_('https://e.com/?')), q = c(new USP()), h = c(new URL_('https://e.com/#')); return [r.href, q.toString(), h.href]; });
    t(n + ' special', () => ['blob:https://e.com/abc', 'data:text/plain,a b', 'mailto:a@b.c', 'file:///C:/x', 'about:blank', 'http://xn--e1afmkfd.com/%zz?%41=%2B&x=ě'].map((s) => { const o = new URL_(s); const r = c(o); return r.href === o.href && r.search === o.search; }));
    t(n + ' opaque trailing space', () => { const o = new URL_('data:x   #h'); o.hash = ''; return [o.href, c(o).href]; });
    t(n + ' usp encoding', () => { const o = new USP([['ž&=+ ', '\u0000\ud83d\ude00'], ['', ''], ['b', '%41']]); return JSON.stringify([...c(o)]) === JSON.stringify([...o]); });
    t(n + ' double copy', () => { const r = c(c({ u: u(), p: p() })); return [r.u.href === H, r.p.toString()]; });
    t(n + ' fake tag URL plain ctor', () => { class URL { constructor() { this.v = 1; } get [Symbol.toStringTag]() { return 'URL'; } } const o = new URL(); o.v = 2; return c(o); });
    t(n + ' fake tag URL needs args', () => { class Link { constructor(d) { this.v = d.v; } get [Symbol.toStringTag]() { return 'URL'; } } return c(new Link({ v: 2 })); });
    t(n + ' fake tag own on object', () => c({ v: 2, [Symbol.toStringTag]: 'URL' }).v);
    t(n + ' fake tag Map (precedent)', () => { class M { constructor() { this.v = 1; } get [Symbol.toStringTag]() { return 'Map'; } } return c(new M()); });
    t(n + ' createCopier methods.object ref override', () => { const o = u(); const k = createCopier({ strict: n === 'strict', methods: { object: (v, s) => { if (v instanceof URL_) return v; const r = {}; s.cache.set(v, r); for (const q of Object.keys(v)) r[q] = s.copier(v[q], s); return r; } } }); return ['by reference', k({ o }).o === o]; });
    t(n + ' createCache', () => { let sets = 0; const o = u(); const k = createCopier({ strict: n === 'strict', createCache: () => { const m = new Map(); return { has: (x) => m.has(x), get: (x) => m.get(x), set: (x, y) => { sets++; m.set(x, y); } }; } }); const r = k({ o, p: o }); return [r.o.href === H, r.o === r.p, sets]; });
    if (env.foreign) t(n + ' other realm', () => { const F = env.foreign; const o = new F.URL(H), q = new F.URLSearchParams('a=1&b=2'); const r = c({ o, q }); return [r.o instanceof F.URL, r.o instanceof URL_, r.o.href === H, r.q instanceof F.URLSearchParams, r.q.toString()]; });
  }
  t('regular values', () => { const r = copyStrict({ d: new Date(1), a: [1, { b: 2 }], m: new Map([[1, 2]]), r: /x/g, e: null }); return [r.d.getTime(), r.a, [...r.m], String(r.r)]; });
  return out;
};
