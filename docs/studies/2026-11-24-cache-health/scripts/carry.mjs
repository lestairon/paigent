// Carry cost of large single-turn context additions (>10k new tokens): write once + read on every later turn. Numbers only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const P={'claude-opus-5-5':{w5:5,w1:8,rd:0.2},'claude-sonnet-5-5':{w5:2.5,w1:4,rd:0.1},'claude-fable-5-2':{w5:10,w1:16,rd:0.2},'claude-haiku-5-5':{w5:0.125,w1:0.2,rd:0.01}};
const out={}; 
function scan(path,kind){ const turns=new Map();
  for(const l of readFileSync(path,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{u:o.message.usage,model:o.message.model,tools:(o.message.content||[]).filter(x=>x.type==='tool_use').map(x=>x.name)}); }
  const L=[...turns.values()]; const s=out[kind]??={bigTurns:0,bigMtok:0,carryUsd:0,allReadUsd:0,turns:0,prevTool:{}};
  let prevCtx=null, prevTools=[];
  L.forEach((t,i)=>{ const p=P[t.model]; if(!p) return; const u=t.u; const w=u.cache_creation_input_tokens||0, rd=u.cache_read_input_tokens||0; const ctx=rd+w+(u.input_tokens||0);
    s.turns++; s.allReadUsd+=rd*p.rd/1e6;
    if(prevCtx!==null){ const lost=Math.max(0,prevCtx-rd); const g=w-Math.min(w,lost);
      if(g>10000){ s.bigTurns++; s.bigMtok+=g/1e6; const later=L.length-1-i; const wr=(u.cache_creation?.ephemeral_1h_input_tokens?p.w1:p.w5);
        s.carryUsd+=g*(wr+later*p.rd)/1e6; const k=prevTools.join(',')||'(user msg)'; s.prevTool[k]=(s.prevTool[k]||0)+1; } }
    prevCtx=ctx; prevTools=t.tools; });
}
for(const e of readdirSync(root)){ const p=root+'/'+e;
  if(e.endsWith('.jsonl')) scan(p,'main');
  else if(statSync(p).isDirectory()&&existsSync(p+'/subagents')) for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
    let kind='other'; const m=p+'/subagents/'+f.replace('.jsonl','.meta.json'); if(existsSync(m)) try{kind=JSON.parse(readFileSync(m,'utf8')).agentType||kind}catch{}
    if(!['implementer','reviewer','planner','saboteur','general-purpose'].includes(kind)) kind='other'; scan(p+'/subagents/'+f,kind); } }
for(const s of Object.values(out)){ s.bigMtok=+s.bigMtok.toFixed(2); s.carryUsd=+s.carryUsd.toFixed(2); s.allReadUsd=+s.allReadUsd.toFixed(2);
  s.prevTool=Object.fromEntries(Object.entries(s.prevTool).sort((a,b)=>b[1]-a[1]).slice(0,5)); }
console.log(JSON.stringify(out,null,1));