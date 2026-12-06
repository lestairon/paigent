import {execSync} from 'node:child_process';
import fs from 'node:fs';
const W=process.argv[2], L=process.argv[3];
const oldM=await import(L+'/old-study-refs.mjs');
const newM=await import(W+'/scripts/lib/study-refs.mjs');
const leave=JSON.parse(fs.readFileSync(W+'/scripts/study-refs-leave.json','utf8'));
const sh=(c)=>execSync(c,{cwd:W,maxBuffer:1<<28}).toString('utf8');
const files=sh('git ls-files docs/studies').split('\n').filter(Boolean);
const git=(rev,f)=>sh('git show '+rev+':'+f);
const cnt=(a)=>a.reduce((m,t)=>(m[t.cls]=(m[t.cls]||0)+1,m),{});
let oldAll=[],newAll=[],tipAll=[],oldTip=[],moved=[],pathNow=[];
for(const f of files){
  const t1=git('da4f713',f), t2=git('d975af2',f);
  const o=oldM.tokens(t1,f,leave), n=newM.tokens(t1,f,leave);
  if(o.length!==n.length) moved.push('LEN '+f);
  o.forEach((x,i)=>{ if(x.cls!==n[i].cls||x.col!==n[i].col) moved.push(f+':'+x.line+' '+x.id+' '+x.cls+'->'+n[i].cls+' | '+x.word)});
  oldAll.push(...o.map(x=>({...x,f})));newAll.push(...n);
  const tp=newM.tokens(t2,f,leave); tipAll.push(...tp);
  tp.forEach(x=>{if(x.cls==='path')pathNow.push(f+':'+x.line+' '+x.id+' '+x.word)});
  oldTip.push(...oldM.tokens(t2,f,leave));
}
const oldPath=oldAll.filter(x=>x.cls==='path').map(x=>x.f+':'+x.line+' '+x.id+' | '+x.word);
console.log(JSON.stringify({files:files.length,oldOnPre:cnt(oldAll),newOnPre:cnt(newAll),newOnTip:cnt(tipAll),oldOnTip:cnt(oldTip),moved,oldPath,pathNow},null,1));
