// Dollar split of prompt-cache spend at list prices (platform.claude.com pricing, 2026-11-24), avoidable re-writes,
// and a what-if for a 1h subagent TTL. Numbers only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const P={ 'claude-opus-5-5':{in:4,w5:5,w1:8,rd:0.2,out:20}, 'claude-sonnet-5-5':{in:2,w5:2.5,w1:4,rd:0.1,out:10},
  'claude-fable-5-2':{in:8,w5:10,w1:16,rd:0.2,out:40}, 'claude-haiku-5-5':{in:0.1,w5:0.125,w1:0.2,rd:0.01,out:0.5} };
const files=[];
for(const e of readdirSync(root)){ const p=root+'/'+e;
  if(e.endsWith('.jsonl')) files.push({path:p, kind:'main'});
  else if(statSync(p).isDirectory() && existsSync(p+'/subagents'))
    for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
      let kind='other'; const m=p+'/subagents/'+f.replace('.jsonl','.meta.json');
      if(existsSync(m)) try{kind=JSON.parse(readFileSync(m,'utf8')).agentType||kind}catch{}
      if(!['implementer','reviewer','planner','saboteur','general-purpose'].includes(kind)) kind='other';
      files.push({path:p+'/subagents/'+f, kind});
    }}
const A={}; const C={}; let sim={base:0,ttl1h:0}; const bigWrites={n:0,tok:0,allGrowth:0};
const add=(o,k,v)=>{o[k]=(o[k]||0)+v};
for(const F of files){
  const turns=new Map(); const compacts=[];
  for(const l of readFileSync(F.path,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type==='system'&&o.subtype==='compact_boundary') compacts.push(Date.parse(o.timestamp));
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{u:o.message.usage,ts:Date.parse(o.timestamp),model:o.message.model});
  }
  const list=[...turns.values()].sort((a,b)=>a.ts-b.ts); if(!list.length) continue;
  const a=A[F.kind]??={files:0,turns:0,usd_read:0,usd_write:0,usd_out:0,usd_in:0,usd_lost:0};
  a.files++;
  let prev=null;
  for(const t of list){ const u=t.u, p=P[t.model]; if(!p) continue; a.turns++;
    const cc=u.cache_creation||{}; const w5=cc.ephemeral_5m_input_tokens??0, w1=cc.ephemeral_1h_input_tokens??0;
    const w=(u.cache_creation_input_tokens||0), rd=u.cache_read_input_tokens||0;
    const wcost=(w5*p.w5+w1*p.w1+(w-w5-w1)*p.w5)/1e6;
    a.usd_read+=rd*p.rd/1e6; a.usd_write+=wcost; a.usd_out+=(u.output_tokens||0)*p.out/1e6; a.usd_in+=(u.input_tokens||0)*p.in/1e6;
    const ctx=(u.input_tokens||0)+rd+w;
    if(prev){ const lost=Math.max(0,prev.ctx-rd); const gap=(t.ts-prev.ts)/1000;
      const growth=w-Math.min(w,lost);
      add(bigWrites,'allGrowth',growth); if(growth>10000){bigWrites.n++; bigWrites.tok+=growth;}
      if(lost>2000){ const rate=(w1>0?p.w1:p.w5); const usd=Math.min(lost,w)*rate/1e6; a.usd_lost+=usd;
        const cause= compacts.some(x=>x>prev.ts&&x<=t.ts)?'compaction': t.model!==prev.model?'model switch': gap>3600?'gap>1h': gap>300?'gap 5m-1h':'gap<5m (prefix changed)';
        const key=(F.kind==='main'?'main':'subagent')+' / '+cause; const c=C[key]??={events:0,Mtok:0,usd:0}; c.events++; c.Mtok+=Math.min(lost,w)/1e6; c.usd+=usd;
        // what-if: subagents on 1h TTL -> 5m-1h gaps would have been reads
        if(F.kind!=='main'&&gap>300&&gap<=3600&&w1===0){ sim.saved=(sim.saved||0)+Math.min(lost,w)*(p.w5-p.rd)/1e6; }
      }
      if(F.kind!=='main'&&w1===0) sim.extra=(sim.extra||0)+ (w-Math.min(w,lost))*(p.w1-p.w5)/1e6; // growth writes cost more at 1h
    } else if(F.kind!=='main'&&w1===0) sim.extra=(sim.extra||0)+w*(p.w1-p.w5)/1e6;
    prev={ts:t.ts,ctx,model:t.model};
  }
}
let tot={usd_read:0,usd_write:0,usd_out:0,usd_in:0,usd_lost:0};
for(const a of Object.values(A)) for(const k in tot) tot[k]+=a[k];
const r2=x=>Math.round(x*100)/100;
for(const a of Object.values(A)){ const all=a.usd_read+a.usd_write+a.usd_out+a.usd_in; a.usd_total=r2(all); a.writeShare=r2(a.usd_write/all); a.readShare=r2(a.usd_read/all); a.outShare=r2(a.usd_out/all); a.lostShareOfTotal=r2(a.usd_lost/all); for(const k of ['usd_read','usd_write','usd_out','usd_in','usd_lost']) a[k]=r2(a[k]); }
for(const c of Object.values(C)){ c.Mtok=r2(c.Mtok); c.usd=r2(c.usd); }
const all=tot.usd_read+tot.usd_write+tot.usd_out+tot.usd_in;
console.log(JSON.stringify({A,total:{usd:r2(all),read:r2(tot.usd_read),write:r2(tot.usd_write),out:r2(tot.usd_out),lost:r2(tot.usd_lost),writeShare:r2(tot.usd_write/all),lostShare:r2(tot.usd_lost/all)},causes:C,
 subagentTtl1hWhatIf:{savedUsd:r2(sim.saved||0),extraUsd:r2(sim.extra||0)},
 bigGrowthTurns:{n:bigWrites.n,Mtok:r2(bigWrites.tok/1e6),shareOfGrowth:r2(bigWrites.tok/bigWrites.allGrowth)}},null,1));