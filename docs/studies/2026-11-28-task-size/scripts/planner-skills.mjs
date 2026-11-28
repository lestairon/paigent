#!/usr/bin/env node
// Counts planner spawns whose transcript calls the Skill tool or loads superpowers:writing-plans.
// Reads subagent transcripts read-only (the directory given as the only argument, e.g.
// ~/.claude/projects/<project>); writes nothing and prints counts only, never transcript text.
// Usage: node planner-skills.mjs <transcript dir>
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2]; const out = {planners:0, withSkill:0, withWP:0, wpMentionInPrompt:0, examples:[]};
function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); if(e.isDirectory()) walk(p); else if(p.endsWith('.meta.json') && p.includes('subagents')){
  let m; try{m=JSON.parse(fs.readFileSync(p,'utf8'))}catch{continue}
  const t = JSON.stringify(m); if(!/planner/.test(m.agentType||m.agent_type||t)) continue;
  const j = p.replace(/\.meta\.json$/,'.jsonl'); if(!fs.existsSync(j)) continue;
  out.planners++; const s=fs.readFileSync(j,'utf8');
  if (/"name":"Skill"/.test(s)) out.withSkill++;
  if (/"skill":"superpowers:writing-plans"/.test(s) || /writing-plans\/SKILL\.md/.test(s)) { out.withWP++; if(out.examples.length<5) out.examples.push(path.basename(j)); }
}}}
walk(root); console.log(JSON.stringify(out));
