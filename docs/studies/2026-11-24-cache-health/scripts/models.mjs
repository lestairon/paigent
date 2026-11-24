import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const c={};
function scan(p,k){ const seen=new Set(); for(const l of readFileSync(p,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
 if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue; const id=o.message.id; if(seen.has(id)) continue; seen.add(id);
 const key=k+'|'+o.message.model; const u=o.message.usage; const a=c[key]??={turns:0,read:0,w5:0,w1h:0,inp:0,out:0}; a.turns++; a.read+=u.cache_read_input_tokens||0; a.w5+=u.cache_creation?.ephemeral_5m_input_tokens??(u.cache_creation_input_tokens||0); a.w1h+=u.cache_creation?.ephemeral_1h_input_tokens||0; a.inp+=u.input_tokens||0; a.out+=u.output_tokens||0; }}
for(const e of readdirSync(root)){ const p=root+'/'+e;
 if(e.endsWith('.jsonl')) scan(p,'main'); else if(statSync(p).isDirectory()&&existsSync(p+'/subagents')) for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')) scan(p+'/subagents/'+f,'sub'); }
console.log(JSON.stringify(c,null,0));