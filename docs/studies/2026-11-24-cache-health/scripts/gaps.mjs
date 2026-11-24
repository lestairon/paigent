// Subagent idle gaps that crossed the 5m TTL: what preceded them, and a per-type 1h-TTL what-if. Numbers only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const P={'claude-opus-5-5':{w5:5,w1:8,rd:0.2},'claude-sonnet-5-5':{w5:2.5,w1:4,rd:0.1},'claude-fable-5-2':{w5:10,w1:16,rd:0.2},'claude-haiku-5-5':{w5:0.125,w1:0.2,rd:0.01}};
const T={}; const pre={}; const span=[Infinity,0];
for(const e of readdirSync(root)){ const p=root+'/'+e; if(!(statSync(p).isDirectory()&&existsSync(p+'/subagents'))) continue;
 for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
  let kind='other'; const m=p+'/subagents/'+f.replace('.jsonl','.meta.json'); if(existsSync(m)) try{kind=JSON.parse(readFileSync(m,'utf8')).agentType||kind}catch{}
  const turns=new Map();
  for(const l of readFileSync(p+'/subagents/'+f,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{u:o.message.usage,ts:Date.parse(o.timestamp),model:o.message.model,tools:(o.message.content||[]).filter(x=>x.type==='tool_use').map(x=>x.name)}); }
  const list=[...turns.values()].sort((a,b)=>a.ts-b.ts); if(!list.length) continue;
  span[0]=Math.min(span[0],list[0].ts); span[1]=Math.max(span[1],list.at(-1).ts);
  const t=T[kind]??={saved:0,extra:0,miss5to60:0,gaps5to60:0}; let prev=null;
  for(const x of list){ const p_=P[x.model]; if(!p_) continue; const u=x.u; const w=u.cache_creation_input_tokens||0, rd=u.cache_read_input_tokens||0; const ctx=(u.input_tokens||0)+rd+w;
    if(prev){ const lost=Math.max(0,prev.ctx-rd), gap=(x.ts-prev.ts)/1000;
      if(gap>300&&gap<=3600){ t.gaps5to60++; const k=(prev.tools.join(',')||'(end of turn)'); pre[k]=(pre[k]||0)+1; }
      if(lost>2000&&gap>300&&gap<=3600){ t.miss5to60++; t.saved+=Math.min(lost,w)*(p_.w5-p_.rd)/1e6; }
      t.extra+=(w-Math.min(w,lost))*(p_.w1-p_.w5)/1e6;
    } else t.extra+=w*(p_.w1-p_.w5)/1e6;
    prev={ts:x.ts,ctx,tools:x.tools}; }
 }}
for(const t of Object.values(T)){ t.saved=+t.saved.toFixed(2); t.extra=+t.extra.toFixed(2); t.net=+(t.saved-t.extra).toFixed(2); }
console.log(JSON.stringify({perType:T,precededBy:pre,span:[new Date(span[0]).toISOString(),new Date(span[1]).toISOString()]},null,1));