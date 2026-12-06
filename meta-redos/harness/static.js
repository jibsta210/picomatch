const pm=require(process.argv[2]);const jobs=JSON.parse(require('fs').readFileSync(process.argv[3]));
// wildcard = [^..]*? , .*? , or (...)*? whose body has '.' unescaped ; detect inside a group later quantified by * or +
function wildNested(src){const st=[];let i=0,found=null;
 while(i<src.length){const c=src[i];
  if(c==='\\'){i+=2;continue}
  if(c==='['){const s=i;i++;const neg=src[i]==='^';while(i<src.length&&src[i]!==']'){if(src[i]==='\\')i++;i++}i++;
    if((src[i]==='*'||src[i]==='+')&&neg)for(const g of st)g.wild=true;continue}
  if(c==='.'){if(src[i+1]==='*'||src[i+1]==='+')for(const g of st)g.wild=true;i++;continue}
  if(c==='('){st.push({wild:false,look:/^\(\?[=!<]/.test(src.slice(i,i+4)),dot:false});i++;continue}
  if(c===')'){const g=st.pop();i++;const q=src[i];
    if((q==='*'||q==='+')&&!g.look&&g.wild)found=true;
    if(g.wild)for(const h of st)h.wild=true;
    if((q==='*'||q==='+')&&g.dotty)for(const h of st)h.wild=true;
    continue}
  i++;}
 return found;}
let n=0;const seen=new Set();
for(const [p,o] of jobs){let s;try{s=pm.makeRe(p,o).source}catch(e){continue}
 // drop lookahead/negation-generated star constructs which are not repeated
 if(wildNested(s)&&!seen.has(s)){seen.add(s);n++;console.log(JSON.stringify([p,o]));}}
console.log('total',n);
