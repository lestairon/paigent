import {execSync} from 'node:child_process';
const W=process.argv[2];
const sh=(c)=>execSync(c,{cwd:W,maxBuffer:1<<28}).toString('utf8');
const files=sh('git diff --name-only b08c551 d975af2 -- docs').split('\n').filter(Boolean);
const other=sh('git diff --name-only b08c551 d975af2').split('\n').filter(Boolean).filter(f=>!files.includes(f));
const P='agent-world:';let ins=0,diffs=[],pre=0;
for(const f of files){const o=sh('git show b08c551:'+f),n=sh('git show d975af2:'+f);
 pre+=o.split(P).length-1; ins+=n.split(P).length-1-(o.split(P).length-1);
 if(n.split(P).join('')!==o.split(P).join(''))diffs.push(f);}
console.log(JSON.stringify({docsFiles:files.length,allMd:files.every(f=>f.startsWith('docs/studies/')&&f.endsWith('.md')),other,diffs:diffs.length,ins,preexistingPrefix:pre}));
