
import {readFileSync,readdirSync,existsSync} from 'node:fs';
const roots=process.argv.slice(2); let tot=0,nz=0; const ex=[];
for(const r of roots){ for(const d of readdirSync(r)){ const p=r+'/'+d; let fl; try{fl=readdirSync(p)}catch{continue}
 for(const f of fl){ if(!/review\.md$/.test(f)) continue; const t=readFileSync(p+'/'+f,'utf8');
  for(const m of t.matchAll(/full check: EXIT=(\d+|not run)/g)){tot++; if(m[1]!=='0'){nz++; ex.push(d+'/'+f+':'+m[1])}}}}}
console.log(JSON.stringify({tot,nz,ex}));
