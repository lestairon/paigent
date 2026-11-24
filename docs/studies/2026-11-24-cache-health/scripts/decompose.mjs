// Splits cache writes into spawn (first turn), growth, and re-writes; details on re-write causes. Numbers only.
import {readFileSync, readdirSync, existsSync, statSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const files=[];
for(const e of readdirSync(root)){ const p=root+'/'+e;
  if(e.endsWith('.jsonl')) files.push({path:p, kind:'main'});
  else if(statSync(p).isDirectory() && existsSync(p+'/subagents'))
    for(const f of readdirSync(p+'/subagents')) if(f.endsWith('.jsonl')){
      let kind='?'; const m=p+'/subagents/'+f.replace('.jsonl','.meta.json');
      if(existsSync(m)) try{kind=JSON.parse(readFileSync(m,'utf8')).agentType||kind}catch{}
      files.push({path:p+'/subagents/'+f, kind});
    }}
const R={}; const nogap=[]; const longGaps=[]; const firstTurn=[];
for(const F of files){
  const turns=new Map();
  for(const l of readFileSync(F.path,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message?.usage||o.isVirtual||o.message.model==='<synthetic>') continue;
    turns.set(o.message.id||o.uuid,{u:o.message.usage,ts:Date.parse(o.timestamp),model:o.message.model,effort:o.effort,tools:(o.message.content||[]).filter(x=>x.type==='tool_use').map(x=>x.name)});
  }
  const list=[...turns.values()].sort((a,b)=>a.ts-b.ts); if(!list.length) continue;
  const k=F.kind==='main'?'main':(['implementer','reviewer','planner','saboteur','general-purpose'].includes(F.kind)?F.kind:'other');
  const r=R[k]??={files:0,spawnW:0,spawnRead:0,growthW:0,rewriteW:0,totalW:0,writeTurns:0,turns:0,ctxEnd:0,longWaitRewrites:0};
  r.files++;
  let prev=null;
  for(const t of list){ const u=t.u; const w=u.cache_creation_input_tokens||0; const rd=u.cache_read_input_tokens||0;
    const ctx=(u.input_tokens||0)+rd+w; r.totalW+=w; r.turns++;
    if(!prev){ r.spawnW+=w; r.spawnRead+=rd; if(k!=='main') firstTurn.push({k,w,rd}); }
    else { const gap=(t.ts-prev.ts)/1000;
      if(w>0.5*prev.ctx&&prev.ctx>5000){ const rw=Math.min(w,prev.ctx); r.rewriteW+=rw; r.growthW+=w-rw;
        if(gap<=300) nogap.push({k,gap:Math.round(gap),prevCtx:prev.ctx,w,rd,modelSame:t.model===prev.model,effortChange:t.effort!==prev.effort,prevTools:prev.tools.join(',')});
        else longGaps.push({k,gap:Math.round(gap),prevTools:prev.tools.join(','),w});
      } else r.growthW+=w;
    }
    prev={ts:t.ts,ctx,model:t.model,effort:t.effort,tools:t.tools};
  }
  r.ctxEnd+=prev.ctx;
}
for(const r of Object.values(R)){ r.spawnShare=+(r.spawnW/r.totalW).toFixed(3); r.growthShare=+(r.growthW/r.totalW).toFixed(3); r.rewriteShare=+(r.rewriteW/r.totalW).toFixed(3);
 r.meanSpawnWriteK=+(r.spawnW/r.files/1000).toFixed(1); r.meanSpawnReadK=+(r.spawnRead/r.files/1000).toFixed(1); r.meanEndCtxK=+(r.ctxEnd/r.files/1000).toFixed(1);}
const q=(a)=>{a=a.slice().sort((x,y)=>x-y); return a.length?{n:a.length,p10:a[Math.floor(a.length*.1)],p50:a[Math.floor(a.length*.5)],p90:a[Math.floor(a.length*.9)]}:null};
const ng={n:nogap.length, effortChange:nogap.filter(x=>x.effortChange).length, modelDiff:nogap.filter(x=>!x.modelSame).length,
  readAtRewrite:q(nogap.map(x=>x.rd)), prevCtx:q(nogap.map(x=>x.prevCtx)), gap:q(nogap.map(x=>x.gap)), byKind:{}, prevTools:{}};
for(const x of nogap){ ng.byKind[x.k]=(ng.byKind[x.k]||0)+1; ng.prevTools[x.prevTools||'(none)']=(ng.prevTools[x.prevTools||'(none)']||0)+1; }
const lg={byKind:{},prevTools:{},gap:q(longGaps.map(x=>x.gap))};
for(const x of longGaps){ lg.byKind[x.k]=(lg.byKind[x.k]||0)+1; lg.prevTools[x.prevTools||'(none)']=(lg.prevTools[x.prevTools||'(none)']||0)+1; }
console.log(JSON.stringify({R,nogap:ng,longGaps:lg,firstTurnRead:q(firstTurn.map(x=>x.rd)),firstTurnWrite:q(firstTurn.map(x=>x.w))},null,1));
