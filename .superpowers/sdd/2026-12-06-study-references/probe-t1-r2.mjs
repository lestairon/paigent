
import fs from 'node:fs'; import path from 'node:path';
const {tokens,rewrite}=await import('/home/lestairon/projects/agent-pipeline/.worktrees/F34-study-references/scripts/lib/study-refs.mjs');
const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else files.push(p)}})('docs/studies');
const leave=[{file:'docs/studies/2026-11-25-context-reuse/returns-and-orchestrator.md',line:94,token:'S1'},{file:'docs/studies/2026-11-26-session-ideas/study.md',line:575,token:'S1'},{file:'docs/studies/2026-11-26-session-ideas/study.md',line:575,token:'S10'}];
const cls={};let nobt=[],nonidem=[],bad=[],ins=0,fenceCode=0;
for(const f of files){const t=fs.readFileSync(f,'utf8');const lines=t.split('\n');
 const tk=tokens(t,f,leave);
 let fence=null;const inFence=lines.map(l=>{const m=/^\s*(`{3,}|~{3,})/.exec(l);if(fence){if(m&&m[1][0]===fence[0]&&l.trim()===m[1])fence=null;return true}if(m){fence=m[1];return true}return false});
 for(const k of tk){cls[k.cls]=(cls[k.cls]||0)+1;
  if(k.cls==='code'){ if(inFence[k.line-1]) fenceCode++; else { const l=lines[k.line-1]; if(!l.slice(0,k.col).includes('`')) nobt.push(f+':'+k.line+' '+l.slice(0,140)) } }
 }
 if(!f.endsWith('.md'))continue;
 const r=rewrite(t,f,leave);const r2=rewrite(r.text,f,leave);if(r2.text!==r.text||r2.changes.length)nonidem.push(f);
 if(r.text.replace(/agent-world:(?=S\d)/g,'')!==t)bad.push(f);
 for(const c of r.changes){ins+=(c.new.match(/agent-world:/g)||[]).length-(c.old.match(/agent-world:/g)||[])}
}
console.log(JSON.stringify({cls,fenceCode,codeNoBacktickBefore:nobt.length,nobtSample:nobt.slice(0,10),nonidem,bad,ins},null,1));
