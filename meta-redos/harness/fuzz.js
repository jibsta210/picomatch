'use strict';
// usage: node fuzz.js <pmdir> <seed> <count> [maxlen]
const path = require('path');
const pm = require(path.resolve(process.argv[2]));
let seed = Number(process.argv[3]) || 1;
const count = Number(process.argv[4] || 2000);
const MAXLEN = Number(process.argv[5] || 4);
const ALPHA = ['a', 'b', '.', '/', '\\', '\n', '*', '[', ']', 'A'];
const inputs = [''];
for (let len = 1, prev = ['']; len <= MAXLEN; len++) {
  const next = [];
  for (const p of prev) for (const c of ALPHA) next.push(p + c);
  inputs.push(...next); prev = next;
}
const rand = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 4) % n; };
const pick = a => a[rand(a.length)];
const ATOMS = ['*', '*', '*', '*', '**', '?', 'a', 'b', 'A', 'ab', '.', '/', '\\*', '\\.', '\\a', '\\\\', '[ab]', '[!a]', '[^a]', '[a-c]', '[A-Z]',
  '[[:alpha:]]', '[[:alnum:]]', '[[:punct:]]', '[[:space:]]', '[]a]', '[a', ']', '[.]', '[/]', '[\\\\]', '[*]', '{a,b}', '{a..c}', '{a}', '{*a}', '{,a}', ',', '+', '$', '^', '(', ')', '|', '@', '!', '.*'];
const depthGen = d => {
  const r = rand(10);
  if (d < 2 && r < 3) {
    const t = pick(['+', '*', '+', '*', '@', '!', '?']);
    const nb = 1 + rand(3);
    const br = [];
    for (let i = 0; i < nb; i++) br.push(seqGen(d + 1));
    return t + '(' + br.join('|') + ')';
  }
  return pick(ATOMS);
};
const seqGen = d => { let s = ''; const n = rand(4); for (let i = 0; i <= n; i++) s += depthGen(d); return s; };
const pattern = () => {
  const t = pick(['+', '*']);
  const nb = 1 + rand(3);
  const br = [];
  for (let i = 0; i < nb; i++) {
    let b = seqGen(1);
    if (rand(3) === 0 && !b.includes('*')) b = (rand(2) ? '*' : '') + b + (rand(2) ? '*' : '');
    br.push(b);
  }
  let core = t + '(' + br.join('|') + ')';
  if (rand(6) === 0) core = '{' + core + (rand(2) ? ',b}' : '}');
  if (rand(6) === 0) core = pick(['!', '@', '+', '*', '?']) + '(' + core + (rand(2) ? '|b' : '') + ')';
  const pre = pick(['', '', 'x', 'a', '*', '**/', 'a/', '.', '\\', '[ab]', '!']);
  const post = pick(['', '', 'a', 'b', '*', '/b', '/**', '.', '+(*a)', '*(b*)', '\\']);
  return pre + core + post;
};
const OPTS = [{}, { dot: true }, { windows: true }, { bash: true }, { capture: true }, { nocase: true }, { posix: true }, { noglobstar: true },
  { flags: 's' }, { flags: 'i' }, { dot: true, windows: true }, { bash: true, flags: 's' }, { contains: true }, { matchBase: true }, { strictSlashes: true }, { posix: true, nocase: true }, { noext: false, nobrace: true }];
const reset = () => { globalThis.__pmLit = 0; globalThis.__pmFlat = 0; globalThis.__pmNeg = 0; };
const stats = { pairs: 0, lit: 0, flat: 0, neg: 0, same: 0, diff: 0, err: 0 };
const seen = new Set();
const fixed = (process.env.PATTERNS ? JSON.parse(process.env.PATTERNS) : []);
let n = 0;
while (n < count) {
  const p = fixed.length ? fixed.shift() : pattern();
  n++;
  if (seen.has(p)) continue; seen.add(p);
  if (process.env.EXCL && new RegExp(process.env.EXCL).test(p)) continue;
  for (const o of OPTS) {
    stats.pairs++;
    let a, b, fa, fb, src;
    reset();
    try { a = pm.makeRe(p, o); fa = pm(p, o); src = pm.parse(p, o).output; } catch (e) { a = e; }
    const lit = globalThis.__pmLit, flat = globalThis.__pmFlat, neg = globalThis.__pmNeg;
    try { b = pm.makeRe(p, { ...o, maxExtglobRecursion: false }); fb = pm(p, { ...o, maxExtglobRecursion: false }); } catch (e) { b = e; }
    if (lit) { stats.lit++; continue; }
    if (flat) stats.flat++; if (neg) stats.neg++;
    if (a instanceof Error || b instanceof Error) {
      if (!(a instanceof Error && b instanceof Error)) { stats.diff++; console.log(JSON.stringify({ kind: 'throw', p, o, a: String(a), b: String(b) })); }
      continue;
    }
    if (a.source === b.source) { stats.same++; continue; }
    // invalid regex silently -> $^
    if (a.source === '$^' && b.source !== '$^') {
      stats.diff++; console.log(JSON.stringify({ kind: 'invalid', p, o, parsed: src, before: b.source })); continue;
    }
    for (const s of inputs) {
      const ra = a.test(s), rb = b.test(s);
      const ia = fa(s), ib = fb(s);
      if (ra !== rb || ia !== ib) {
        stats.diff++;
        console.log(JSON.stringify({ kind: 'mismatch', p, o, input: s, makeRe: [rb, ra], isMatch: [ib, ia], after: a.source, before: b.source }));
        break;
      }
    }
  }
}
console.error(JSON.stringify(stats));
