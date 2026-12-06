
import {execSync} from 'node:child_process';
const W=process.argv[2];
const sh=(c)=>execSync(c,{cwd:W,maxBuffer:1<<28}).toString('utf8');
const files=sh('git ls-files docs/studies').split('\n').filter(f=>f.endsWith('.md'));
const res=[];let inl=0;
for(const f of files){
  const lines=sh('git show da4f713:'+JSON.stringify(f).slice(1,-1)).split('\n');let fence=null;
  lines.forEach((l,k)=>{
    const m=l.match(/^\s*(```+|~~~+)/);
    if(m){ if(!fence) fence=m[1][0]; else if(m[1][0]===fence) fence=null; return;}
    if(fence||/^\s*>/.test(l)) return;
    const stripped=l.replace(/`[^`]*`/g,m=>' '.repeat(m.length));
    if(l.includes('`')&&/agent-world:S\d/.test(l)) inl++;
    for(const mm of stripped.matchAll(/(?<![A-Za-z0-9_])S\d+(?![0-9])/g)){
      if(stripped.slice(Math.max(0,mm.index-12),mm.index)==='agent-world:') continue;
      res.push(f.replace('docs/studies/','')+':'+(k+1)+' '+mm[0]+' | '+stripped.slice(Math.max(0,mm.index-40),mm.index+50));
    }
  });
}
console.log('linesWithBackticksAndPrefix',inl);
console.log(res.length);console.log(res.filter(r=>!/ S(1|3|5) \| /.test(r)||!/spark|economy/.test(r)).join('\n'));
