// node run.js dir jobsfile deadlineMs
const cp=require('child_process');const fs=require('fs');const dir=process.argv[2];const file=process.argv[3];const dl=Number(process.argv[4]||2000);
const jobs=JSON.parse(fs.readFileSync(file));const P=12;const chunk=Math.ceil(jobs.length/P);const slow=[];
function go(start,end){return new Promise(res=>{
 const loop=(from)=>{ if(from>=end) return res();
  const c=cp.spawn(process.execPath,[__dirname+'/worker.js',dir,file,String(from)],{env:process.env});
  let cur=from,buf='',timer=null,ended=false;
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{c.kill('SIGKILL')},dl)};
  c.stdout.on('data',d=>{buf+=d;let k;while((k=buf.indexOf('\n'))>=0){const l=buf.slice(0,k);buf=buf.slice(k+1);
    if(l.startsWith('S ')){cur=Number(l.slice(2));if(cur>=end){ended=true;c.kill('SIGKILL');}else arm();}}});
  c.on('exit',(code,sig)=>{clearTimeout(timer);if(ended||code===0)return res();
    if(sig==='SIGKILL'){slow.push(jobs[cur]);console.log('SLOW',JSON.stringify(jobs[cur]));loop(cur+1);} else res();});
 };loop(start);});}
(async()=>{const ps=[];for(let s=0;s<jobs.length;s+=chunk)ps.push(go(s,Math.min(jobs.length,s+chunk)));await Promise.all(ps);
 fs.writeFileSync(file+'.slow.json',JSON.stringify(slow));console.log('slow',slow.length,'of',jobs.length);})();
