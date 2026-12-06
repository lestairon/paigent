### Task 3: Rewrite docs/studies

**Files:**
- Modify: `docs/studies/` (the markdown files the dry-run lists; no other file)
- Test: none (the mechanical diff check below)

**Interfaces:**
- Consumes: `node scripts/study-refs.mjs --apply` from Task 2.
- Produces: the prefixed studies.

- [ ] **Step 1: Run** `node scripts/study-refs.mjs` (dry-run) and note the total; then `node scripts/study-refs.mjs --apply`; then `node scripts/study-refs.mjs` again and confirm a total of 0.
- [ ] **Step 2: Check mechanically**: `git diff --stat -- docs/studies` lists only `.md` files; run this check and confirm it prints `differences: 0` and an insertion count equal to the dry-run total:
~~~sh
node -e "const {execSync:x}=require('child_process');const fs=require('fs');let d=0,n=0;for(const f of x('git diff --name-only HEAD -- docs/studies').toString().split('\n').filter(Boolean)){const o=x('git show HEAD:'+f).toString();const w=fs.readFileSync(f,'utf8');n+=(w.match(/agent-world:(?=S\d)/g)||[]).length-(o.match(/agent-world:(?=S\d)/g)||[]).length;if(w.replace(/agent-world:(?=S\d)/g,'')!==o){d++;console.log('DIFF',f)}}console.log('differences:',d,'insertions:',n)"
~~~
- [ ] **Step 3: Run** the full check; exit 0.
- [ ] **Step 4: Commit** `F34: prefix agent-world item references in docs/studies` with the trailer line.

