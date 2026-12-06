// reads jobs JSON file [ [pattern, opts], ... ] starting at index argv[4]; prints index before each
const fs=require('fs');const pm=require(process.argv[2]);const jobs=JSON.parse(fs.readFileSync(process.argv[3]));
const N=Number(process.env.N||40);
function inputs(p){const lits=new Set(['a','x']);for(const c of p.replace(/\[\[:\w+:\]\]/g,'a'))if(/[a-zA-Z0-9.\/_-]/.test(c))lits.add(c);
 const L=[...lits];const runs=[];for(const a of L){runs.push(a);for(const b of L)if(a!==b)runs.push(a+b);}
 const out=[];for(const r of runs){const body=r.repeat(Math.ceil(N/r.length));for(const e of ['!','/','\n','']){out.push(body+e);out.push('x'+body+e);}}
 return out;}
for(let i=Number(process.argv[4]);i<jobs.length;i++){const [p,o]=jobs[i];process.stdout.write('S '+i+'\n');
 let re;try{re=pm.makeRe(p,o)}catch(e){continue}
 for(const s of inputs(p))re.test(s);}
process.stdout.write('END\n');
