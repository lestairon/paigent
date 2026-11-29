
import {readFileSync,readdirSync,existsSync} from 'node:fs';
const TP=process.argv[2]; const sess=process.argv.slice(3);
const out=[];
for(const s of sess){const d=TP+'/'+s+'/subagents';
 for(const f of readdirSync(d)){ if(!f.endsWith('.jsonl'))continue; const p=d+'/'+f;
  let type='other'; try{type=JSON.parse(readFileSync(p.replace('.jsonl','.meta.json'),'utf8')).agentType||'other'}catch{}
  if(!['implementer','reviewer','saboteur','planner'].includes(type)) continue;
  const ev=readFileSync(p,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
  let wt=null; for(const e of ev.slice(0,3)){const m=JSON.stringify(e).match(/\.worktrees\/(S\d+)-/); if(m){wt=m[1];break}}
  // build intervals
  const pts=[]; // {t, kind:'req'|'asst', uses:[]}
  let cur=null; const segs=[]; let lastT=null, state=null; let uses=[];
  const ts=ev.map(e=>Date.parse(e.timestamp)).filter(x=>!isNaN(x)); const t0=Math.min(...ts), t1=Math.max(...ts);
  const acc={model:0}; const fulls=[]; const targs=[];
  let mark=t0, phase='tool', lastA=null, fs1=false;
  const close=(t)=>{const dt=(t-mark)/1000; if(phase==='model'){acc.model+=dt} else {
     let k='other'; const b=uses.filter(u=>u.name==='Bash');
     const full=b.some(u=>u.cargo&&(u.ws||u.clippy&&u.test)); const tg=b.some(u=>u.cargo&&u.test);
     const cb=b.some(u=>u.cargo);
     if(uses.some(u=>u.name==='advisor')) k='advisor'; else if(full){k='cargo-full'; fs1=true; fulls.push(Math.round(dt))} else if(fs1&&dt>=60&&!b.some(u=>u.cargo)){k='cargo-full-wait'} else if(tg){k='cargo-targeted'; targs.push(Math.round(dt))} else if(cb) k='cargo-other';
     else if(b.length) k='bash'; else if(uses.some(u=>/Read|Grep|Glob|mcp__/.test(u.name))) k='read'; else if(uses.some(u=>/Edit|Write/.test(u.name))) k='write'; else k='orchestration';
     acc[k]=(acc[k]||0)+dt; if(process.env.DUMP&&f.includes(process.env.DUMP)&&dt>15) console.error(k,Math.round(dt),uses.map(u=>u.name).join(','));} uses=[]; mark=t;};
  for(const e of ev){const t=Date.parse(e.timestamp);
    if(e.type==='api-request'&&!isNaN(t)){close(t); phase='model'; continue}
    if(e.type==='assistant'&&!isNaN(t)){ if(phase==='model') lastA=t; }
    else if(!isNaN(t)&&phase==='model'&&lastA){close(lastA); phase='tool'; lastA=null;}
    const c=e.message&&e.message.content; if(!Array.isArray(c)) continue;
    for(const b of c) if(b.type==='tool_use'&&b.name!=='REPL'&&b.name!=='Poll'){const cmd=String(b.input&&b.input.command||''); uses.push({name:b.name,cargo:/cargo /.test(cmd),ws:/--workspace/.test(cmd),clippy:/clippy/.test(cmd),test:/cargo (test|nextest)/.test(cmd)})}
  }
  close(t1);
  out.push({start:new Date(t0).toISOString().slice(11,16),wt,type,id:f.slice(6,14),wall:Math.round((t1-t0)/1000),...Object.fromEntries(Object.entries(acc).map(([k,v])=>[k,Math.round(v)])),fulls:fulls.join('/'),targs:targs.length+':'+targs.reduce((a,b)=>a+b,0)});
 }}
console.log(JSON.stringify(out));
