// Usage: node timejobs.js <picomatch dir> <jobs.jsonl of [pattern, options]> — runs each against hostile inputs under a deadline.
'use strict';
const cp = require('child_process');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const jobs = require('fs').readFileSync(process.argv[3], 'utf8').trim().split('\n').filter(l => l.startsWith('[')).map(JSON.parse);
const inputsFile = path.join(__dirname, 'inputs.js');
const run = ([p, o]) => new Promise(resolve => {
  const script = `const pm=require(${JSON.stringify(dir)});const inputs=require(${JSON.stringify(inputsFile)});
    let re; try { re=pm.makeRe(${JSON.stringify(p)},${JSON.stringify(o)}); } catch (e) { process.exit(0); }
    for (const s of inputs(48)) re.test(s);`;
  const child = cp.spawn(process.execPath, ['-e', script], { stdio: 'ignore' });
  const t = setTimeout(() => child.kill('SIGKILL'), 3000);
  child.on('exit', (code, sig) => { clearTimeout(t); resolve({ p, o, slow: !!sig }); });
});
(async () => {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: 10 }, async () => { while (i < jobs.length) out.push(await run(jobs[i++])); }));
  const slow = out.filter(r => r.slow);
  for (const r of slow) console.log(JSON.stringify([r.p, r.o]));
  console.error(`${slow.length} slow of ${out.length}`);
})();
