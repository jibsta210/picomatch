// Usage: node minimize.js <picomatch dir> <slowjobs.jsonl> — shrinks each slow [pattern, options] while it stays slow.
'use strict';
const cp = require('child_process');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const jobs = require('fs').readFileSync(process.argv[3], 'utf8').trim().split('\n').map(JSON.parse);
const inputsFile = path.join(__dirname, 'inputs.js');
const isSlow = (p, o) => new Promise(resolve => {
  const script = `const pm=require(${JSON.stringify(dir)});const inputs=require(${JSON.stringify(inputsFile)});
    let re; try { re=pm.makeRe(${JSON.stringify(p)},${JSON.stringify(o)}); } catch (e) { process.exit(0); }
    for (const s of inputs(48)) re.test(s);`;
  const child = cp.spawn(process.execPath, ['-e', script], { stdio: 'ignore' });
  const t = setTimeout(() => child.kill('SIGKILL'), 800);
  child.on('exit', (code, sig) => { clearTimeout(t); resolve(!!sig); });
});
const shrink = async ([p, o]) => {
  if (!(await isSlow(p, o))) return null;
  for (const k of Object.keys(o)) { const o2 = { ...o }; delete o2[k]; if (await isSlow(p, o2)) o = o2; }
  for (let n = Math.floor(p.length / 2); n >= 1; n = Math.floor(n / 2)) {
    for (let i = 0; i + n <= p.length;) {
      const q = p.slice(0, i) + p.slice(i + n);
      if (q && await isSlow(q, o)) p = q; else i += n;
    }
  }
  return { p, o, unpatchedSlow: await isSlow(p, { ...o, maxExtglobRecursion: false }), source: (() => { try { return require(dir).makeRe(p, o).source; } catch (e) { return String(e); } })() };
};
(async () => {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: 10 }, async () => { while (i < jobs.length) { const r = await shrink(jobs[i++]); if (r) out.push(r); } }));
  const uniq = new Map(); for (const r of out) uniq.set(r.p + JSON.stringify(r.o), r);
  for (const r of uniq.values()) console.log(JSON.stringify(r));
})();
