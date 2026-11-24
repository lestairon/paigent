// Durations (s) of subagent gaps over 5 min, by the tool that preceded them. Numbers only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const g={}; const shortPoll=[];
for(const e of readdirSync(root)){ const p=root+'/'+e; if(!(statSync(p).isDirectory()&&existsSync(p+'/subagents'))) continue;
 for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
  const turns=new Map();
  for(const l of readFileSync(p+'/subagents/'+f,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{ts:Date.parse(o.timestamp),u:o.message.usage,tools:(o.message.content||[]).filter(x=>x.type==='tool_use').map(x=>x.name)}); }
  const L=[...turns.values()].sort((a,b)=>a.ts-b.ts);
  for(let i=1;i<L.length;i++){ const gap=(L[i].ts-L[i-1].ts)/1000; const k=L[i-1].tools.join(',')||'(end of turn)';
    if(k==='Poll'&&gap>200) shortPoll.push(Math.round(gap));
    if(gap>300&&gap<=3600){ (g[k]??=[]).push(Math.round(gap)); } }
 }}
console.log(JSON.stringify({gaps5to60:g, pollGapsOver200s:shortPoll.sort((a,b)=>a-b)}));