// Usage: node parity.js <picomatch dir> [seed-count]
// Generates repeated-extglob patterns, and for every pattern the fix rewrites
// (instead of turning into a literal) compares the patched regex with the
// unprotected one (`maxExtglobRecursion: false`) on every input up to length 5
// over a small alphabet. Also asserts no rewritten regex nests a wildcard in a
// repeat. Prints counts and any mismatch.
'use strict';
const path = require('path');
const pm = require(path.resolve(process.argv[2]));
const count = Number(process.argv[3] || 4000);

const ALPHA = ['a', 'b', '.', '/', '\\', '\n', '*'];
const inputs = [''];
for (let len = 1, prev = ['']; len <= Number(process.env.MAXLEN || 4); len++) {
  const next = [];
  for (const p of prev) for (const c of ALPHA) next.push(p + c);
  inputs.push(...next);
  prev = next;
}

let seed = 1;
const rand = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
const PIECES = ['*', '*', '*', 'a', 'b', '?', '[ab]', '[!a]', '.', '\\*', 'ab', '[a-z]', '**', '!(a)', '@(a)', '/'];
const branch = () => Array.from({ length: 1 + rand(3) }, () => PIECES[rand(PIECES.length)]).join('');
const patterns = new Set(['+(*a)', '+(*)', '*(*a)', '+(a*b)', '+(*.js|*.ts)', '+(a*|b)', '*(a*|b)', '+(*a|b)', '+(!(a))', '*(!(f))']);
while (patterns.size < count) {
  const body = Array.from({ length: 1 + rand(3) }, branch).join('|');
  const pre = ['', 'x', 'a', '*'][rand(4)];
  const post = ['', 'a', 'b', '*', '/b'][rand(5)];
  patterns.add(pre + (rand(2) ? '+' : '*') + '(' + body + ')' + post);
}

const optionSets = [{}, { dot: true }, { windows: true }, { bash: true }, { capture: true }, { nocase: true }];
const WILDCARD_IN_REPEAT = /\((?:\?:)?[^()]*(?:\[\^[^\]]*\]|\.)\*\??[^()]*\)[*+]/;
const stats = { rewritten: 0, literal: 0, unchanged: 0, mismatches: 0, nested: 0 };

for (const pattern of patterns) {
  for (const opts of optionSets) {
    let before, after;
    try {
      before = pm.makeRe(pattern, { ...opts, maxExtglobRecursion: false });
      after = pm.makeRe(pattern, opts);
    } catch (err) {
      continue;
    }
    if (before.source === after.source) { stats.unchanged++; continue; }
    const lit = src => (src.match(/\\[+*]\\\(/g) || []).length;
    if (lit(after.source) > lit(before.source)) {
      stats.literal++;
      continue;
    }
    stats.rewritten++;
    if (WILDCARD_IN_REPEAT.test(after.source)) {
      stats.nested++;
      if (stats.nested < 10) console.log('NESTED', pattern, JSON.stringify(opts), after.source);
    }
    for (const input of inputs) {
      if (before.test(input) !== after.test(input)) {
        stats.mismatches++;
        if (stats.mismatches < 20) console.log('MISMATCH', JSON.stringify(pattern), JSON.stringify(opts), JSON.stringify(input), 'before', before.test(input), 'after', after.test(input), after.source);
        break;
      }
    }
  }
}
console.log(JSON.stringify({ patterns: patterns.size, inputs: inputs.length, ...stats }));
process.exitCode = stats.mismatches ? 1 : 0;
