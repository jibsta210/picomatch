// Usage: node repro.js <picomatch dir> [timeoutMs] [patterns-json]
// Compiles each pattern under several option sets and runs it against hostile
// inputs (short runs for exponential, long runs for polynomial backtracking)
// in a child process killed at the deadline.
'use strict';
const cp = require('child_process');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const timeout = Number(process.argv[3] || 1500);
const patterns = process.argv[4] ? JSON.parse(process.argv[4]) : require('./patterns.json');
const optionSets = [{}, { dot: true }, { windows: true }, { bash: true }, { capture: true }];
const inputsFile = path.join(__dirname, 'inputs.js');
const jobs = [];
for (const pattern of patterns) for (const opts of optionSets) jobs.push({ pattern, opts });
const run = ({ pattern, opts }) => new Promise(resolve => {
  const script = `const pm=require(${JSON.stringify(dir)});const inputs=require(${JSON.stringify(inputsFile)});
    const re=pm.makeRe(${JSON.stringify(pattern)},${JSON.stringify(opts)});
    for (const n of (process.env.SIZES || "48").split(",").map(Number)) for (const s of inputs(n)) re.test(s);`;
  const child = cp.spawn(process.execPath, ["-e", script], { env: process.env, stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  child.stderr.on('data', d => { err += d; });
  const timer = setTimeout(() => child.kill('SIGKILL'), timeout);
  child.on('exit', (code, signal) => {
    clearTimeout(timer);
    resolve({ pattern, opts, ok: code === 0 && !signal, why: signal || `exit ${code} ${err.split('\n').find(l => /Error/.test(l)) || ''}` });
  });
});
(async () => {
  const results = [];
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < jobs.length) results.push(await run(jobs[i++])); }));
  const bad = results.filter(r => !r.ok);
  for (const r of bad) console.log(`SLOW ${JSON.stringify(r.pattern).padEnd(16)} ${JSON.stringify(r.opts).padEnd(18)} ${r.why}`);
  console.log(`${bad.length} slow (pattern,options) pairs of ${jobs.length}`);
  process.exitCode = bad.length ? 1 : 0;
})();
