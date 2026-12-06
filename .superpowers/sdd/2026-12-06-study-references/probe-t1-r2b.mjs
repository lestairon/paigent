
import fs from 'node:fs'; import path from 'node:path';
const o=await import('/home/lestairon/projects/agent-pipeline/.worktrees/F34-study-references/.superpowers/sdd/2026-12-06-study-references/old-study-refs.tmp.mjs'); const n=await import('/home/lestairon/projects/agent-pipeline/.worktrees/F34-study-references/scripts/lib/study-refs.mjs');
const t='| h | `open |\n| S25-D18 | x | no S1/S10 prefix case |\n| S30 | close\` |';
console.log(o.tokens(t,'a.md',[]).map(x=>x.id+':'+x.cls).join(','), '|', n.tokens(t,'a.md',[]).map(x=>x.id+':'+x.cls).join(','));
const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else files.push(p)}})('docs/studies');
const c={};for(const f of files){for(const k of n.tokens(fs.readFileSync(f,'utf8'),f,[]))c[k.cls]=(c[k.cls]||0)+1}
console.log(JSON.stringify(c));
const src=fs.readFileSync('/home/lestairon/projects/agent-pipeline/.worktrees/F34-study-references/scripts/lib/study-refs.mjs','utf8');console.log('imports',/^import|require\(|node:|process\./m.test(src));
