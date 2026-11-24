// For subagent gaps of 5m-1h preceded by Bash or REPL: date, and whether the REPL result was a dispatch receipt. Numbers/flags only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const rows=[];
for(const e of readdirSync(root)){ const p=root+'/'+e; if(!(statSync(p).isDirectory()&&existsSync(p+'/subagents'))) continue;
 for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
  const turns=new Map(); const results={};
  for(const l of readFileSync(p+'/subagents/'+f,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type==='user'&&Array.isArray(o.message?.content)) for(const c of o.message.content) if(c.type==='tool_result'){ const t=typeof c.content==='string'?c.content:(Array.isArray(c.content)?c.content.map(x=>x.text||'').join(''):''); results[c.tool_use_id]=t.trimStart().startsWith('(dispatched'); }
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{ts:Date.parse(o.timestamp),tu:(o.message.content||[]).filter(x=>x.type==='tool_use').map(x=>({n:x.name,id:x.id}))}); }
  const L=[...turns.values()].sort((a,b)=>a.ts-b.ts);
  for(let i=1;i<L.length;i++){ const gap=(L[i].ts-L[i-1].ts)/1000; const t=L[i-1].tu;
    if(gap>300&&gap<=3600&&t.length&&['Bash','REPL'].includes(t[0].n)) rows.push({tool:t[0].n,date:new Date(L[i-1].ts).toISOString().slice(0,10),gap:Math.round(gap),dispatched:t[0].n==='REPL'?!!results[t[0].id]:null}); }
 }}
console.log(JSON.stringify(rows));