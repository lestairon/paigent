
import {readFileSync,readdirSync} from 'node:fs';
const TP=process.argv[2];
for(const s of process.argv.slice(3)){const d=TP+'/'+s+'/subagents'; for(const f of readdirSync(d)){ if(!f.endsWith('.jsonl'))continue;
 let type='other'; try{type=JSON.parse(readFileSync(d+'/'+f.replace('.jsonl','.meta.json'),'utf8')).agentType}catch{}
 if(type!=='implementer'&&type!=='reviewer')continue;
 const ev=readFileSync(d+'/'+f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
 let wt=null; for(const e of ev.slice(0,3)){const m=JSON.stringify(e).match(/\.worktrees\/(S5[345])-/); if(m){wt=m[1];break}} if(!wt) continue;
 const c={exit0:0,exitN:0,fmt:0,clippy:0,testfail:0,compileErr:0};
 for(const e of ev){if(e.type!=='user')continue; const cc=e.message&&e.message.content; if(!Array.isArray(cc))continue;
  for(const b of cc){ if(b.type!=='tool_result')continue; const s=typeof b.content==='string'?b.content:JSON.stringify(b.content);
   c.exit0+=(s.match(/EXIT=0/g)||[]).length; c.exitN+=(s.match(/EXIT=[1-9]/g)||[]).length; c.fmt+=(s.match(/Diff in /g)||[]).length?1:0; c.clippy+=/clippy::/.test(s)?1:0; c.testfail+=/test result: FAILED/.test(s)?1:0; c.compileErr+=/error\[E\d+\]/.test(s)?1:0;}}
 console.log(wt,type.slice(0,3),f.slice(6,14),JSON.stringify(c));}}
