# Study: batching the small instructions, and queueing between tasks

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

## Question

The owner asked for "a way to allow Claude to batch terminal commands so you don't wait over every single one, but enqueue based on an educated guess, and speed up progress". The question covers two levels:

- **Small instructions inside a session:** shell commands, file reads and edits, and tool calls.
- **Between tasks:** what runs while one task waits on another.

Task-level speculation is covered by `docs/studies/2026-11-24-speculation-and-lanes/study.md`. That study found 22.4% of the task loop saved, 2.7% of tokens wasted, and the planner dominating whole-step time. It is context here and is not re-argued.

## What costs time

Each model round-trip re-reads the conversation and samples a reply. Anthropic's advanced-tool-use post says each inference pass takes "hundreds of milliseconds to seconds", and that orchestrating 20+ tool calls in one code block "eliminate[s] 19+ inference passes" ([Anthropic, advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use)). Every technique below either:

1. fits more actions into one round-trip;
2. removes human waits (permission prompts) between round-trips; or
3. runs work while the model is thinking or while another task runs.

## What is already in place (verified 2026-11-24)

- **Code Mode is on.**
  - The installed version is Claude Code 2.1.331 (`claude --version`). Code Mode needs 2.1.323 or later and is enabled with `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1` ([InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/)).
  - Every implementer, reviewer, planner and saboteur transcript from 2026-11-19 onward contains `REPL` calls. None from 2026-11-14 to 2026-11-18 do (appendix).
  - The agent definitions in `.claude/agents/*.md` do not list `REPL`, but the subagents get it anyway.
- **Workflows are enabled.** `enableWorkflows: true` is set in `~/.claude/settings.json`. This study was itself dispatched by a workflow script.
- **There is no permission tuning for speed.**
  - The project `.claude/settings.json` allows three `node .claude/tools/*.mjs` prefixes and nothing else.
  - No `permissions.defaultMode` is set in either settings file, and there is no `sandbox` block.
  - The global `autoMode.environment` block describes a different repository, not agent-world. If auto mode is used here, its classifier is told about the wrong trusted repo and the wrong sensitive paths.
- **Hooks on Bash:**
  - `paid-run-gate.sh` (project) returns `ask` for paid runs and fails closed.
  - `~/.claude/hooks/fff-bash-gate` (global) blocks a command whose first token is `grep`, `rg`, `ag` or `find`.
  - `cbm-code-discovery-gate` runs on Grep, Glob and Read.

## Local evidence: actions per model round-trip

The data comes from subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/*/subagents/`. A model turn is one distinct `message.id` from a real model. Inner tool calls made by a REPL script are logged as `isVirtual` entries with model `<synthetic>` and are counted as actions, not turns. The method and the scripts are in the appendix.

| Agent | Era | Agents | Model turns per agent | Actions per model turn | Inner calls per script |
|---|---|---|---|---|---|
| implementer | classic (11-14..11-17) | 12 | 76.4 | 1.18 | — |
| implementer | REPL (11-19..11-24) | 58 | 24.6 | 3.57 | 4.15 |
| reviewer | classic | 13 | 35.8 | 1.23 | — |
| reviewer | REPL | 74 | 11.7 | 2.53 | 2.97 |
| planner | classic | 3 | 59.7 | 2.25 | — |
| planner | REPL | 15 | 34.5 | 2.34 | 2.42 |
| saboteur | REPL | 4 | 41.8 | 10.65 | 16.93 |

How the inner calls per REPL script are spread:

| Agent | Scripts | 0 logged | 1 | 2–3 | 4+ |
|---|---|---|---|---|---|
| implementer | 1,227 | 52 (4%) | 326 (27%) | 428 | 421 |
| reviewer | 738 | 102 (14%) | 238 (32%) | 221 | 177 |
| planner | 501 | 114 (23%) | 116 (23%) | 153 | 118 |

Caveats:

- **This is observational.** The two eras ran different steps, so the change in turns per agent is confounded by the task mix. Actions per turn is the more robust figure.
- **Minutes are not compared.** Wall-clock spans in the older transcripts include idle gaps and cargo waits.
- **"0 logged" counts are a lower bound on activity.** Script-side helpers such as `edit`, `write` and `file` probably do not log as virtual tool calls, so these scripts may have done work that was not counted.
- **Reading:**
  - Code Mode roughly tripled implementer actions per round-trip and doubled them for reviewers.
  - The planner barely moved, at 2.25 to 2.34. It also has the most zero-call scripts (23%).
  - Scripts with a single action are 22–27% of model turns (22.9%, 27.4% and 22.4%). If every one of them could be merged into a neighbouring script, model turns would fall by at most 23% (implementer), 27% (reviewer) or 22% (planner). Many cannot be merged, because they depend on the previous result.

**Observed in this study's own session:** script #30 ran a raw `grep` inside a REPL script. `fff-bash-gate` refused it as a PreToolUse hook, the script did not throw, and that section of the result came back empty. This shows two things:

1. Hooks fire on each inner call, which matches [InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/): "each call inside a script still goes through deny and ask rules and PreToolUse hooks".
2. A refusal inside a batch can fail silently. A batched script must check each result.

## Survey

Every source is listed once, in **Sources** at the end, with how it was read.

| # | Technique | What it does | Round-trips saved | Risk | Applies here? |
|---|---|---|---|---|---|
| 1 | **Parallel tool use (API)** | Claude may emit several `tool_use` blocks in one response. The client may run them concurrently and returns all results in one message ([Claude docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use)). | N−1 for N independent calls | Side effects or ordering if the calls are not independent. The docs say to run those sequentially. | Available, but in the REPL era almost no turn uses it: 5 multi-call turns out of 2,812 implementer, reviewer and planner turns (`multiCallTurns` in `rt5`). REPL covers it. |
| 2 | **Programmatic tool calling (API)** | Claude writes code that calls tools inside a code-execution container, with no model pass per call ([Claude docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling)). | 19+ passes for 20+ calls. Tokens fell 37% (43,588 to 27,297) ([Anthropic](https://www.anthropic.com/engineering/advanced-tool-use)). | Not ZDR-eligible. Runs in Anthropic's container. | API feature, not Claude Code. Code Mode is the local equivalent. |
| 3 | **Code execution with MCP / Cloudflare Code Mode** | MCP servers are exposed as a code API, and the model writes code against it ([Anthropic](https://www.anthropic.com/engineering/code-execution-with-mcp); [Cloudflare](https://blog.cloudflare.com/code-mode/)). | Mostly token savings: 150k to 2k tokens in Anthropic's example; 81% in Cloudflare's ([WorkOS summary](https://workos.com/blog/cloudflare-code-mode-cuts-token-usage-by-81), secondary). | A sandbox is required. | Same idea as the REPL; nothing more to adopt. |
| 4 | **Claude Code Code Mode (REPL)** | One JavaScript script drives Bash, Read and Edit in parallel and returns only what the model needs ([InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/)). | Locally, 1.2 to 2.5–3.6 actions per turn (table above). Anthropic has published no figures. One user's test showed 20–25% less context and was not faster ([InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/)). | In auto mode the classifier sees the script, not values computed at run time ([InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/)). Experimental, and may change or be removed. | **In place.** The gain left is in how agents write scripts. |
| 5 | **LLMCompiler** | A planner emits a DAG of function calls, and an executor runs independent ones in parallel. Up to 3.7× lower latency than ReAct, and up to 1.35× faster than OpenAI parallel calling ([arXiv 2312.04511](https://arxiv.org/abs/2312.04511)). | Most of the calls in a plan | The plan can be wrong, which forces a replan. | Its pattern is what a good REPL script is. Use it as prompt guidance, not as software. |
| 6 | **ReWOO** | Plans all tool calls before seeing any observation, then a solver reads the evidence. About 5× token efficiency on HotpotQA ([arXiv 2305.18323](https://arxiv.org/abs/2305.18323)). | All but plan and solve | Weak when each step depends on unpredictable feedback ([ReWOO paper](https://arxiv.org/html/2305.18323v1)). | Fits read-heavy phases: planner exploration and reviewer evidence gathering. Fits the implementer's edit, test and fix loop poorly. |
| 7 | **Speculative Actions** | A fast model predicts the next actions, runs them in parallel, and keeps those that match the real agent's choice. Up to 55% prediction accuracy and up to 20% lower latency ([arXiv 2510.04371](https://arxiv.org/abs/2510.04371)). | 0, but hides latency | Wasted work. Side effects need isolation. | **Not applicable.** It needs control of the serving loop, which Claude Code does not expose. |
| 8 | **PASTE (Act While Thinking)** | Predicts tool calls from recurring patterns and runs them while the model generates, isolated until confirmed. 43.5% shorter task time and 1.8× lower tool latency ([arXiv 2603.18897](https://arxiv.org/abs/2603.18897)). | 0, but overlaps | Needs a serving-system integration. | **Not applicable**, for the same reason. |
| 9 | **toolspec** | An n-gram predictor guesses the next tool call and runs it during model decode. Hit rate 39%. Mean trajectory latency 11.5% lower. Savings per hit are capped at the smaller of decode time and tool time. About 15% of tool-seconds wasted. Synthetic simulation only ([GitHub](https://github.com/joelvarun/toolspec)). | 0 | Discarded guesses still execute. | **Not applicable.** It would also run `cargo` speculatively, which the rules restrict during paid runs. |
| 10 | **Auto mode** | A classifier reviews actions in place of permission prompts. 0.4% false positives and 17% false negatives on real overeager actions ([Anthropic](https://www.anthropic.com/engineering/claude-code-auto-mode)). Repeated blocks (3 in a row or 20 in total) return control to prompts ([Claude docs](https://code.claude.com/docs/en/permission-modes)). Broad allow rules such as `Bash(*)` are reportedly set aside in auto mode (search summary of the Claude settings docs, not fetched). | Human waits, not model turns | 17% of overeager actions get through. Anthropic says it "is not a drop-in replacement for careful human review on high-stakes infrastructure" ([Anthropic](https://www.anthropic.com/engineering/claude-code-auto-mode)). | Possible, but the `autoMode.environment` block must be fixed first (see above). |
| 11 | **Allowlists and /fewer-permission-prompts** | `permissions.allow` rules such as `Bash(cargo test *)`. A rule does not match a chained `safe && other` ([Claude docs](https://code.claude.com/docs/en/permissions)). The skill scans transcripts for read-only commands that kept prompting and proposes rules ([launch post](https://x.com/bcherny/status/2044847851591856461)). | Human waits | Low for read-only commands. Never allowlist an interpreter prefix. | Yes, and cheap. The skill exists in this install. |
| 12 | **Sandboxed Bash with auto-allow** | OS-enforced write and network limits. In auto-allow mode, sandboxed commands run without a prompt, while deny rules and content-scoped ask rules still apply ([Claude docs](https://code.claude.com/docs/en/sandboxing)). The default for `autoAllowBashIfSandboxed` reportedly changed in 2.1.325 ([DEV](https://dev.to/raxxostudios/claude-code-21325-turns-off-auto-allow-for-sandboxed-bash-2pbo), secondary; sources conflict). | Human waits | The network proxy starts with an empty allowlist, so `cargo` fetches would fail ([Claude docs](https://code.claude.com/docs/en/sandboxing)). | Possible. Needs a trial with `cargo` and the world binaries. |
| 13 | **PreToolUse `permissionDecision: allow`** | A hook can skip the prompt, but it does not override deny or ask rules ([hooks reference](https://code.claude.com/docs/en/hooks)). A reported regression is [#82451](https://github.com/anthropics/claude-code/issues/82451). | Human waits | The hook becomes a security boundary. | Not needed if options 10–12 are used. |
| 14 | **Codex CLI approvals and sandbox** | Two axes: sandbox (read-only, workspace-write, full access) × approval (untrusted, on-request, never) ([OpenAI](https://developers.openai.com/codex/agent-approvals-security)). | Human waits | — | Reference only. It is the same idea as options 10–12. |
| 15 | **OpenHands `tool_concurrency_limit`** | Runs a response's tool calls concurrently. The default is 1, and it is experimental. Warns of races, deadlocks and same-file writes ([OpenHands docs](https://docs.openhands.dev/sdk/guides/parallel-tool-execution)). | Same as option 1 | Races | Reference only. |
| 16 | **Gemini CLI scheduler** | Groups consecutive parallelizable calls into concurrent batches ([PR #30236](https://github.com/google-gemini/gemini-cli/pull/30236)). | Same as option 1 | — | Reference only. |
| 17 | **Aider, Goose, Cursor background agents, Claude Squad** | Parallelism is per agent, in separate worktrees, not per tool call ([survey summary](https://github.com/bradAGI/awesome-cli-coding-agents), secondary). | 0 within a task | Merge conflicts | This is the "between tasks" level. It is already studied as lanes. |
| 18 | **Background commands and Monitor** | `run_in_background` and Monitor let a long command, such as a cargo build or test, run while the agent works on something else ([tools reference](https://code.claude.com/docs/en/tools-reference)). | Hides tool time | Builds compete for one machine (see the lanes study). | Partly used: the REPL moves long commands to the background. |
| 19 | **Message queue and the claude-queue mod** | Built in: a message typed while Claude works is queued. Sources disagree on whether it is delivered at the next tool pause or at the end of the turn ([#49373](https://github.com/anthropics/claude-code/issues/49373)). The claude-queue mod holds `/q` prompts and sends each as its own turn when the current turn ends, pausing while background tasks run ([claude-queue](https://claude-mods.com/claude-queue/)). | Owner idle time between tasks | Queued prompts act on a state the owner did not see. | Yes, for the owner's own between-task queue. It is a third-party mod. |

## What fits this project

The options are ranked by expected time saved against risk. Each one is under study, not decided.

1. **Batching guidance in the agent prompts, planner first.**
   - **Change:** In `.claude/agents/planner.md`, `reviewer.md` and `implementer.md`, and in the `/step` dispatch text, write the LLMCompiler and ReWOO pattern as a rule. Front-load every read and search the next decision could need into one script, fan them out with `Promise.all`, and come back only when a result changes the next step.
   - **Why the planner first:** it dominates step time (lanes study), and it gained least from Code Mode (2.25 to 2.34 actions per turn, with 23% zero-call scripts).
   - **Expected:** model turns at most 22–27% lower per agent (upper bound from the single-action share). Realistically less.
   - **Risk:** low. Nothing new runs. Only the grouping changes.
   - **Measure:** actions per model turn, with the appendix script, before and after one step.
2. **Make batched scripts safe to rely on (a prerequisite for option 1).**
   - **Change:** Add a rule that inside a script, searches go through `tools.mcp__fff__grep` or `multi_grep`, not raw `grep` or `rg`, and that every inner result is checked for a refusal before the script acts on it.
   - **Why:** script #30 in this session lost a section to a silent gate refusal. In a batch, an empty result looks like "no match".
   - **Separately, the gate is weak:** it reads only the first token, so `cd x && grep` gets through. That is a correctness gap in the gate, not a speed issue.
   - **Risk:** none. **Saves:** the retry round-trips that refusals cause.
3. **Remove human waits on read-only commands with `/fewer-permission-prompts`.**
   - **Change:** Run the built-in skill. It writes read-only allow rules to the project `.claude/settings.json`.
   - **Keep `paid-run-gate.sh` as is.** Inner calls still pass PreToolUse hooks (verified above), so a batched paid run still gets `ask`.
   - **The hook holds up under batching.** `.claude/tools/lib/paid-run.mjs` splits a command into segments on `&&`, `||`, `;`, `|`, `&`, newlines, parentheses and backticks, and scans `bash -c` and `eval` strings. So `cd 'x' && ./scripts/run-real.sh run`, as an inner call from a script, is still caught (read 2026-11-24).
   - **The hook has documented blind spots.** It cannot see variable indirection, or a script file that is written and then run. A REPL script that writes and runs a shell file would get past it. Batching guidance should forbid that pattern for run scripts.
   - **Do not rely on auto mode as the paid-run guard.** Its classifier sees the script text, not values computed at run time ([InfoQ](https://www.infoq.com/news/2026/11/claude-code-mode/)), so economic integrity has to rest on the hook, which checks every call and fails closed.
   - **Expected:** fewer owner interruptions. The size is unknown until the skill reports.
   - **Risk:** low if the rules stay read-only.
4. **Queue the owner's between-task prompts.**
   - **Change:** Try the claude-queue mod, or the built-in queue, for "after this step, do X". Workflows (already enabled) cover scripted chains of agents.
   - **Expected:** owner idle time between tasks goes to zero. Agent time is unchanged.
   - **Risk:** a queued prompt runs on a state the owner did not review. Do not queue anything that merges to `main` or starts a paid run.
5. **Auto mode or sandbox auto-allow: only after fixing `autoMode.environment` and a cargo trial.**
   - Auto mode gives the largest cut in human waits, at a 17% false-negative rate on overeager actions.
   - Sandbox auto-allow is safer on writes. Its network allowlist starts empty, so cargo and world runs need a trial first.
   - Nothing enforces the rule against cargo builds in the worktree a paid run uses. `paid-run-gate` only asks before a paid run starts and never blocks cargo, and neither mode checks it. The rule rests on the digest and on `CLAUDE.md`. Batching makes a stray `cargo` easier to slip into a script, so a hook for this is worth studying.

**Not recommended:** true speculative tool execution (rows 7–9). It needs the serving loop, its gain is capped at decode time, and discarded guesses still run. That last point conflicts with the cargo and paid-run rules.

## Open questions

- The size of the human-wait share is unknown. Permission prompts are not counted in the transcripts here. The `/fewer-permission-prompts` report would give a first figure.
- Whether "0 logged" scripts did real work through `edit`, `write` or `file`. Checking one script's code would settle it.
  - 2026-11-25 — answered by .claude/tools/step-measures.mjs (agent-world:S23): of 433 zero-logged scripts up to 2026-11-24T14:26Z, 20 called edit/write/file, 23 called $ or tools, 390 neither; by harness version: 2.1.328: 4/50, 2.1.329: 1/66, 2.1.330: 7/246, 2.1.331: 8/71 (helper/zero); counts vs the table above: equal (implementer 1,227/52, reviewer 738/102, planner 501/114). Older versions do not differ in kind: helper use is small in all (2-11%), so most 0-logged scripts did no logged work. Transcripts of 2026-11-25 log write and file() as virtual Write and Read.

## Sources

"Fetched" means fetched on 2026-11-24 and read as a WebFetch summary. "Search" means it was seen only in search-result summaries and is unconfirmed.

1. Anthropic, Introducing advanced tool use: https://www.anthropic.com/engineering/advanced-tool-use (fetched)
2. Claude docs, Parallel tool use: https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use (fetched)
3. Claude docs, Programmatic tool calling: https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling (fetched)
4. Anthropic, Code execution with MCP: https://www.anthropic.com/engineering/code-execution-with-mcp (search)
5. Cloudflare, Code Mode: https://blog.cloudflare.com/code-mode/ (search)
6. WorkOS, Cloudflare Code Mode cuts token usage by 81%: https://workos.com/blog/cloudflare-code-mode-cuts-token-usage-by-81 (search, secondary)
7. InfoQ, Claude Code adds experimental Code Mode: https://www.infoq.com/news/2026/11/claude-code-mode/ (fetched)
8. Kim et al., LLMCompiler, arXiv 2312.04511: https://arxiv.org/abs/2312.04511 (search)
9. Xu et al., ReWOO, arXiv 2305.18323: https://arxiv.org/abs/2305.18323 (search)
10. Speculative Actions, arXiv 2510.04371: https://arxiv.org/abs/2510.04371 (fetched, abstract)
11. PASTE / Act While Thinking, arXiv 2603.18897: https://arxiv.org/abs/2603.18897 (fetched, abstract)
12. toolspec: https://github.com/joelvarun/toolspec (fetched)
13. Anthropic, How we built Claude Code auto mode: https://www.anthropic.com/engineering/claude-code-auto-mode (fetched)
14. Claude Code docs, Permission modes: https://code.claude.com/docs/en/permission-modes (fetched)
15. Claude Code docs, Permissions: https://code.claude.com/docs/en/permissions (fetched)
16. /fewer-permission-prompts launch post: https://x.com/bcherny/status/2044847851591856461 (search)
17. Claude Code docs, Sandboxing: https://code.claude.com/docs/en/sandboxing (fetched)
18. DEV, 2.1.325 turns off auto-allow for sandboxed Bash: https://dev.to/raxxostudios/claude-code-21325-turns-off-auto-allow-for-sandboxed-bash-2pbo (search, secondary)
19. Claude Code docs, Hooks reference: https://code.claude.com/docs/en/hooks (search)
20. anthropics/claude-code issue #82451: https://github.com/anthropics/claude-code/issues/82451 (search)
21. OpenAI, Codex agent approvals and security: https://developers.openai.com/codex/agent-approvals-security (search)
22. OpenHands docs, Parallel tool execution: https://docs.openhands.dev/sdk/guides/parallel-tool-execution (fetched)
23. gemini-cli PR #30236: https://github.com/google-gemini/gemini-cli/pull/30236 (search)
24. awesome-cli-coding-agents: https://github.com/bradAGI/awesome-cli-coding-agents (search, secondary)
25. Claude Code docs, Tools reference: https://code.claude.com/docs/en/tools-reference (search)
26. anthropics/claude-code issue #49373: https://github.com/anthropics/claude-code/issues/49373 (search)
27. claude-queue: https://claude-mods.com/claude-queue/ (fetched)

## Appendix: counting method

Source: `~/.claude/projects/-home-lestairon-projects-agent-world/*/subagents/agent-*.jsonl`, with the agent type taken from the sibling `.meta.json` (`agentType`). Rules:

- An assistant entry with `isVirtual` or model `<synthetic>` is an inner call made by a REPL script.
- Any other assistant entry is a model turn, grouped by `message.id`.
- A file is "REPL era" if it has at least one `REPL` call.

Run with `node rt5.mjs` and `node rt6.mjs` (2026-11-24T14:26Z).

`rt5.mjs` (turns and actions per era):

```js
import {readFileSync, readdirSync, existsSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const out={};
for(const d of readdirSync(root)){ const sd=root+'/'+d+'/subagents'; if(!existsSync(sd)) continue;
 for(const f of readdirSync(sd)) if(f.endsWith('.jsonl')){
  const m=sd+'/'+f.replace('.jsonl','.meta.json'); if(!existsSync(m)) continue;
  let kind; try{kind=JSON.parse(readFileSync(m,'utf8')).agentType}catch{continue}
  if(!['implementer','reviewer','saboteur','planner'].includes(kind)) continue;
  const real=new Map(); let virt=0, direct=0, scripts=0;
  for(const l of readFileSync(sd+'/'+f,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message) continue;
    const t=(Array.isArray(o.message.content)?o.message.content:[]).filter(x=>x.type==='tool_use');
    if(o.isVirtual||o.message.model==='<synthetic>'){ virt+=t.length; continue; }
    const id=o.message.id||o.uuid; if(!real.has(id)) real.set(id,[]); real.get(id).push(...t.map(x=>x.name));
  }
  for(const t of real.values()){ scripts+=t.filter(n=>n==='REPL').length; direct+=t.filter(n=>!['REPL','Poll'].includes(n)).length; }
  const era=scripts?'repl':'classic'; const k=kind+'/'+era;
  const s=out[k]??={files:0,modelTurns:0,scripts:0,innerCalls:0,directCalls:0,multiCallTurns:0};
  s.files++; s.modelTurns+=real.size; s.scripts+=scripts; s.innerCalls+=virt; s.directCalls+=direct;
  for(const t of real.values()) if(t.filter(n=>n!=='Poll').length>1) s.multiCallTurns++;
 }}
for(const s of Object.values(out)){ s.turnsPerAgent=+(s.modelTurns/s.files).toFixed(1); s.actionsPerTurn=+((s.innerCalls+s.directCalls)/s.modelTurns).toFixed(2); s.innerPerScript=s.scripts?+(s.innerCalls/s.scripts).toFixed(2):null; }
console.log(JSON.stringify(out,null,1));
```

`rt6.mjs` (inner calls per script):

```js
import {readFileSync, readdirSync, existsSync} from 'node:fs';
const root='/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world';
const out={};
for(const d of readdirSync(root)){ const sd=root+'/'+d+'/subagents'; if(!existsSync(sd)) continue;
 for(const f of readdirSync(sd)) if(f.endsWith('.jsonl')){
  const m=sd+'/'+f.replace('.jsonl','.meta.json'); if(!existsSync(m)) continue;
  let kind; try{kind=JSON.parse(readFileSync(m,'utf8')).agentType}catch{continue}
  if(!['implementer','reviewer','planner','saboteur'].includes(kind)) continue;
  let cur=null; const counts=[];
  for(const l of readFileSync(sd+'/'+f,'utf8').split('\n')){ let o; try{o=JSON.parse(l)}catch{continue}
    if(o.type!=='assistant'||!o.message) continue;
    const t=(Array.isArray(o.message.content)?o.message.content:[]).filter(x=>x.type==='tool_use');
    if(o.isVirtual||o.message.model==='<synthetic>'){ if(cur!==null) counts[cur]+=t.length; continue; }
    for(const x of t) if(x.name==='REPL'){ counts.push(0); cur=counts.length-1; }
  }
  const s=out[kind]??={scripts:0,'0':0,'1':0,'2-3':0,'4+':0};
  for(const c of counts){ s.scripts++; s[c===0?'0':c===1?'1':c<=3?'2-3':'4+']++; }
 }}
console.log(JSON.stringify(out));
```
