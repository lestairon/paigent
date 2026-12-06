
import {execSync} from 'node:child_process';
const W=process.argv[2], B=process.argv[3], T=process.argv[4];
const sh=(c)=>execSync(c,{cwd:W,maxBuffer:1<<28}).toString('utf8');
const files=sh('git diff --name-only '+B+'..'+T).split('\n').filter(Boolean);
const P='agent-world:';
const out={files:files.length, nonStudiesMd:files.filter(f=>!(f.startsWith('docs/studies/')&&f.endsWith('.md'))),status:sh('git diff --name-status '+B+'..'+T).split('\n').filter(Boolean).filter(l=>!l.startsWith('M\t')),
 diffs:[],ins:0,notFollowedBySdigit:[],bad:[],preexisting:0,samples:[]};
const perFile={};
for(const f of files){
  const o=sh('git show '+B+':'+f), n=sh('git show '+T+':'+f);
  out.preexisting+=o.split(P).length-1;
  // aligned walk
  let i=0,j=0,ins=[];let ok=true;
  while(j<n.length||i<o.length){
    if(n.startsWith(P,j)&&!o.startsWith(P,i)){ins.push(j);j+=P.length;continue;}
    if(i<o.length&&j<n.length&&o[i]===n[j]){i++;j++;continue;}
    ok=false;break;
  }
  if(!ok||i!==o.length||j!==n.length) out.diffs.push(f);
  // strip compare too
  if(n.split(P).join('')!==o.split(P).join('')&&!out.diffs.includes(f)) out.diffs.push(f+'(strip)');
  out.ins+=ins.length; perFile[f]=ins.length;
  // context
  const lines=n.split('\n'); let off=0, fence=null;
  const lineStarts=[];for(const l of lines){lineStarts.push(off);off+=l.length+1;}
  const insSet=new Set(ins);
  for(let k=0;k<lines.length;k++){
    const l=lines[k]; const m=l.match(/^\s*(```+|~~~+)/);
    const isFenceLine=!!m;
    if(m){ if(!fence) fence=m[1][0]; else if(m[1][0]===fence) fence=null; }
    const here=ins.filter(p=>p>=lineStarts[k]&&p<lineStarts[k]+l.length+1);
    if(!here.length) continue;
    const bad=[];
    if(fence||isFenceLine) bad.push('fence');
    if(/^\s*>/.test(l)) bad.push('quote');
    for(const p of here){
      const c=p-lineStarts[k];
      if(!/^S\d/.test(n.slice(p+P.length,p+P.length+3))) {out.notFollowedBySdigit.push(f+':'+(k+1));}
      const pre=l.slice(0,c);
      if((pre.match(/`/g)||[]).length%2===1) bad.push('inlinecode');
      if(/\]\([^)]*$/.test(pre)) bad.push('linktarget');
      if(/https?:\/\/\S*$/.test(pre)) bad.push('url');
      if(/<[^>]*$/.test(pre)) bad.push('anglebracket');
    }
    if(bad.length) out.bad.push(f+':'+(k+1)+' '+bad.join(',')+' | '+l.slice(0,160));
    out.samples.push([f,k+1,l.slice(0,200),here.length]);
  }
}
out.perFileCount=Object.keys(perFile).length;
console.log(JSON.stringify({...out,samples:undefined,nsamples:out.samples.length}));
import fs from 'node:fs';
fs.writeFileSync(process.argv[5],JSON.stringify(out.samples));
