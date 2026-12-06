
import fs from 'node:fs'; import path from 'node:path';
const {tokens,rewrite}=await import(process.cwd()+'/scripts/lib/study-refs.mjs');
const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else files.push(p)}})('docs/studies');
const narrow=/(?<![A-Za-z0-9_:\-])S\d+(?![A-Za-z0-9_])/g;
let nt=0,nf=new Set(),ids=new Set(),wide=0,cls={},bad=[],nonidem=[],ins=0,samples={},narrowAll=0,nfAll=new Set(),idsAll=new Set();
const leave=[{file:'docs/studies/2026-11-25-context-reuse/returns-and-orchestrator.md',line:94,token:'S1'},{file:'docs/studies/2026-11-26-session-ideas/study.md',line:575,token:'S1'},{file:'docs/studies/2026-11-26-session-ideas/study.md',line:575,token:'S10'}];
for(const f of files){const t=fs.readFileSync(f,'utf8');
 const m=t.match(narrow)||[]; narrowAll+=m.length; if(m.length){nfAll.add(f);m.forEach(x=>idsAll.add(x))}
 if(/\.(md|mjs|csv|json|txt|sh)$/.test(f)){nt+=m.length;if(m.length)nf.add(f);m.forEach(x=>ids.add(x))}
 const tk=tokens(t,f,leave); wide+=tk.length; for(const k of tk){cls[k.cls]=(cls[k.cls]||0)+1; (samples[k.cls]??=[]); if(samples[k.cls].length<6&&k.cls!=='reference'&&k.cls!=='not-prose')samples[k.cls].push(f.split('/').slice(-2).join('/')+':'+k.line+' '+k.word)}
 if(!f.endsWith('.md'))continue;
 const r=rewrite(t,f,leave); const r2=rewrite(r.text,f,leave); if(r2.text!==r.text||r2.changes.length)nonidem.push(f);
 if(r.text.replace(/agent-world:(?=S\d)/g,'')!==t)bad.push(f);
 for(const c of r.changes){ins+=(c.new.match(/agent-world:/g)||[]).length-(c.old.match(/agent-world:/g)||[]).length; if(/[a-z0-9]-agent-world:|agent-world:S\d+[-.][a-z]/.test(c.new))(samples.SUSPECT??=[]).push(f+':'+c.line+' '+c.new.slice(0,160))}
}
console.log(JSON.stringify({filesTotal:files.length,narrow6types:nt,files6:nf.size,ids6:ids.size,narrowAll,nfAll:nfAll.size,idsAll:idsAll.size,wide,cls,nonidem,bad,ins,samples},null,1));