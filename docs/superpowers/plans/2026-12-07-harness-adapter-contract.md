# Harness Adapter Contract Implementation Plan

**Goal:** A harness-neutral contract (`docs/harness-contract.md`, C1–C8) states what a harness must provide; each shipped agent's REPL "Working in scripts" block becomes a marked per-harness fragment; a test proves the agents' shared text (outside frontmatter and fragment) and the step templates name no harness tool syntax; the README's "What is specific to Claude Code" section becomes "Harnesses" and names the measures that read Claude Code transcripts.
**Architecture:** The fragment stays inline in each agent file, fenced by two HTML-comment marker lines (`<!-- harness:claude-code begin -->` / `<!-- harness:claude-code end -->`), because Claude Code and `install.mjs` read and copy agent files verbatim (nothing assembles them). A small pure lib, `.claude/tools/lib/harness-fragment.mjs`, splits a prompt into frontmatter, shared and fragment lines and lists harness-syntax hits; the neutrality test and the contract-doc test both use it, and a later adapter (F43) can use it to swap the block. Three tasks: the lib (code), the agent wording pass with its neutrality test (prompt text), the contract doc and README (user docs).
**Tech Stack:** Node built-ins (ESM, `node:test`), Markdown.
**Spec:** docs/studies/2026-12-07-harness-portability/study.md §4, §5.1, §5.2, §5.5, §5.6
**Backlog item:** F42 (F37 › F42)

## Owner decisions
- 2026-12-07 — owner — "Just run F42": planned whole, against `main` as it is. F42 `depends: [F15, F39]`; F39 is closed, F15 (state-machine `/step`) is planned and not done. Nothing in this Done-when needs F15. What F15 would change: today the orchestrator (`.claude/skills/step/SKILL.md`) is Claude Code prose that uses the same REPL idioms (`.nothrow()`, `Poll`, the Agent tool); once F15 moves control flow into a script, the skill shrinks to "ask the state machine, spawn, wait on the marker", and that thin entry becomes the per-harness orchestrator part. The contract doc says so; this step does not touch SKILL.md.
- 2026-12-07 — ruling (planner) — the fragment stays inline, fenced by marker lines, not moved to a separate file: Claude Code loads `.claude/agents/*.md` as written and `install.mjs` copies `contents[p]` verbatim, so a separate fragment file would drop the text at runtime. One fragment per agent (the four blocks differ: the planner has no shell, the saboteur runs one mutant per script). No fragment files under `.claude/agents/` (they would load as agents). Cost if wrong: a later step moves four blocks.
- 2026-12-07 — ruling (planner) — "shared prompt text" is: each shipped agent's body minus its frontmatter and its fragment, plus the three `.claude/skills/step/templates/*.md` whole. SKILL.md is out of scope (orchestrator prose, adapter-owned until F15). Agent frontmatter (`tools:` with `mcp__…` names, `model:`, `hooks:`) is adapter-owned and not scanned.
- 2026-12-07 — ruling (planner) — "harness tool syntax" is the list in Task 1's `HARNESS_SYNTAX`: `tools.<x>`/`tools[` calls, `$` as the shell tag, the `${}` value idiom, `Poll`, `REPL`, `preview(`, `Promise.allSettled`, `(dispatched #`, `.nothrow()`, `.timeout(`, `mcp__` names. Shell syntax (`$(…)`, `$CLAUDE_PROJECT_DIR`, `set -x`) is C7 and allowed. Plain tool names (Grep, Glob, Read) are allowed. Cost if wrong: one regex.
- 2026-12-07 — ruling (planner) — shared text may name a fragment's anchors (`**No idle past the cache.**` in the implementer's Plan format, "Working in scripts" in the reviewer's opening line); the contract requires every harness fragment to keep those anchor names, and the Task 2 test checks the Claude Code fragments carry them. Cost if wrong: two sentences reworded later.
- 2026-12-07 — ruling (planner) — README "Known limits" keeps its `**Tied to Claude Code.**` entry unchanged (still true: Claude Code is the only adapter; `graph-optional-text.test.mjs` pins it).

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-harness-adapter-contract.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- `node .claude/tools/preflight.mjs --quiet` stays outside the full check (it fails on `main`, F39-D2). Do not backtick a repo path that does not exist in agent or skill text (preflight's `missingPaths`); agent text in this step names no new path.
- Inside each fragment the text is moved byte for byte, not edited. The only agent wording changes outside the fragments are the three in Task 2 Step 4.
- Keep every bold anchor the existing text tests slice on: `**You receive**`, `**Graph first.**`, `**Forward what you read.**`, `**Context.**`, `**Plan format.**`, `**Plan or split.**`, `**The check.**`, `**Checks.**`, `**Note for the next task.**`, `**Marker.**`. Each marker line has a blank line before and after it, so slices that end at `\n\n` still end where they do now.
- The shipped set stays generic (`shipped-generic.test.mjs`). No item record, SKILL.md, hook, or `.claude/core/` file is edited. The new lib uses Node built-ins only and no type casts.
- README keeps five `## ` headings in `readme.test.mjs`'s list, its Prerequisites bullet (the line starting `- **Prerequisites for`) unchanged, and every relative link resolving.

## Review Focus
- The four fragments are the old "Working in scripts" blocks unchanged (diff shows only inserted marker lines around them), and each agent has exactly one marker pair named `claude-code`.
- The neutrality test would fail if a REPL idiom were put back in shared text: Task 2's test runs `harnessSyntaxHits` on the real files, and Task 1's unit tests show each pattern hits a sample and misses the shell forms (`$(node …)`, `$CLAUDE_PROJECT_DIR`, `.claude/tools/x.mjs`, "graph tools. The").
- F41's pins in `graph-optional-text.test.mjs` change on purpose: `tools.Grep`/`tools.Glob`/`tools.mcp__fff__grep` become the neutral words of Task 2 Step 4; the fallback meaning (text search when the graph is absent) is unchanged.
- The contract doc's Claude Code lines match the code: write scope is a per-agent PreToolUse hook with `@plans`/`@ledger` tokens; the guard's project root falls back to two levels above the script, not `git rev-parse`; the read-log hook's matcher is `Read|mcp__codebase-memory-mcp__get_code_snippet`; the digest is `backlog-check.mjs --summary` plus `preflight.mjs --quiet`.
- The README "Harnesses" section names the transcript readers concretely and says what is "not recorded" elsewhere, without claiming a second harness works.
- Tests that pass with the change undone: each check for new wording is paired with one that the old wording is gone.

## Deferred records
- F23-D1 — left — deferred-backfill path expansion, unrelated; meets only by sharing `.claude/tools/lib/` and `.claude/tools/tests/`
- F24-D1 — left — unit-pane world prefixes are backlog-view work; meets only by sharing `.claude/tools/lib/`
- F24-D2 — left — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — preflight's guarded-scope requirement is a separate defect; CLAUDE.md is not edited
- F34-D2 — left — study-refs.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup, unrelated
- F39-D2 — left — preflight's false findings on main are a separate defect
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context
graph: indexed (the graph excludes `.claude/`; every excerpt below came from text search and file reads in the worktree at plan time)

#### Item F42
~~~text
id: F42, parent: F37, spec: docs/studies/2026-12-07-harness-portability/study.md, depends: [F15, F39]
## Decisions
(none)
## Scope
Done when: `docs/harness-contract.md` lists what a harness must provide (spawn with model and tool limits, per-agent write limits, session digest, read log, code search, shell, prompt style); the REPL/`tools.<name>`/`$`/Poll paragraph in the agent prompts becomes a per-harness fragment; a test checks the shared prompt text names no harness tool syntax; the README's "What is specific to Claude Code" section becomes "Harnesses" and states which measures read Claude Code transcripts.
~~~
F37 (umbrella) Decisions: OpenCode is the second harness. F43 (OpenCode adapter, depends F40, F41, F42): "install emits OpenCode agents (one per model tier, with path-limited write permissions), a /step command and a session-digest and read-log plugin".

#### Study excerpts (docs/studies/2026-12-07-harness-portability/study.md)
~~~text
§0.3 The deepest lock-in is not superpowers. It is the agent prompts' REPL scripting model (tools.<name>, $, Poll). It exists only under the REPL tool scripting model, which the README does not even name. Next come per-agent write scope and model per spawn.
§4 table (CC column): spawn by type yes; model per spawn yes; per-agent write scope "hook in agent"; SessionStart yes; after-Read hook yes; MCP mcp__s__t; project-dir variable CLAUDE_PROJECT_DIR; REPL prompts "REPL mode only". OpenCode: model per spawn "agent file only"; write scope "native permissions"; MCP s_t; no project-dir variable; no REPL.
§4 Measures are a further, unlisted coupling: close-measures and step-measures read Claude Code's ~/.claude/projects/…/subagents/*.jsonl, and on another harness they record nothing.
§5.1 2. Harness-neutral adapter contract (a document plus a conformance checklist, docs/harness-contract.md). A harness must provide:
 - C1 spawn: start a named role (planner, implementer, reviewer, saboteur) with a prompt and a model tier, without blocking. Completion is observed through the marker and report files that spawn-wait.mjs already polls, not through a harness callback.
 - C2 write scope: limit a role's writes to named directories, through a hook, a permission rule or a sandbox. The contract names the directories (from the path config); the adapter enforces them.
 - C3 tool scope: per role, read-only versus shell versus write.
 - C4 session digest: inject session-digest output at session start. Optional: without it, the orchestrator runs it as its first command.
 - C5 read log: optional. Without it, read measures are "not recorded".
 - C6 code search: the graph MCP if present, else grep. ...
 - C7 shell: run node <tools>/… and git. The project root comes from git rev-parse --show-toplevel when no CLAUDE_PROJECT_DIR is set; guard-write-scope.sh already falls back that way.
 - C8 prompt dialect: the role prompts carry the harness-neutral rules. The "Working in scripts" paragraph, which is REPL-specific today, moves into a per-harness fragment.
§5.1 3. Per-harness adapters: claude-code (today's files, made to fit the contract) and then one more. Each adapter is generated agent files, hook or plugin wiring, and an orchestrator entry (skill or command).
§5.2 F15 ... is the hinge. Once sequencing, caps, fix rounds, ledger writes and close-out are code, an adapter's orchestrator shrinks to "ask the state machine for the next action; if it is a spawn, spawn role X at tier Y with prompt P; wait on the marker; report back". ... Without F15, every adapter has to re-express 702 lines of prose orchestration in its own skill dialect.
§5.5 P4 | Harness adapter contract | docs/harness-contract.md defines C1–C8. The Claude Code adapter is described against it. The role prompts' REPL paragraph is a separate per-harness fragment. A test checks that the shipped agents' neutral part names no harness tool syntax.
§5.6 "What is specific to Claude Code": say now that the agents' "Working in scripts" paragraphs assume the REPL tool scripting model (one JavaScript script per turn: tools.<name>, $, Poll), which no agent declares in tools:. ... After P4, rename the section "Harnesses", show the core, contract and adapter layering, and list the supported harnesses.
§5.6 "Known limits": ... Add that measures read Claude Code transcripts.
~~~
Correction found in the code: C7's "guard-write-scope.sh already falls back that way" is not exact. The guard falls back to two levels above the script, read-log.sh to the payload's cwd; only check-record, run-marker and the per-task scripts use `git rev-parse --show-toplevel` (excerpts below).

matrix.md "Row 13: measures": `close-measures.mjs` and `step-measures.mjs` read Claude Code transcripts: `~/.claude/projects/<checkout>/<session>/subagents/*.jsonl` and their `.meta.json`. ... Elsewhere these exit 1 ("not recorded").

#### Agent text at plan time (worktree), the lines this step touches
```text
.claude/agents/planner.md
1: ---            (frontmatter lines 1-28: name, description, model, tools incl. mcp__codebase-memory-mcp__* and mcp__fff__*, hooks PreToolUse Write|Edit -> guard-write-scope.sh @plans @ledger)
28: ---
33: **Graph first.** The codebase-memory graph is optional but recommended. When it is present, query it before reading a file; read a file only for text the graph does not carry. It is absent when `/step` tells you `graph: absent`, when `index_status` reports the project not indexed, or when a graph call fails (the server is not configured); then use text search (`tools.mcp__fff__grep`, `tools.mcp__fff__multi_grep`, `tools.mcp__fff__find_files`, `tools.Grep`, `tools.Glob`), read what it finds, and write `graph: absent` as the first line of the plan's `### Context`. Do not index the project yourself.
34: (blank)
35: **Forward what you read.** ...
36: (blank)
37: **Working in scripts.** You act through the REPL tool: one JavaScript script per model turn, the other tools called inside it as `tools.<name>(input)` ... You have no `$` (no shell). ...
38: - **Batch reads.** ... `Promise.allSettled` ...
39: - **Fail loudly.** Search with `tools.mcp__fff__grep` ... or `tools.Grep` and `tools.Glob`. ...
40: - **Big output stays out.** Keep large results ... in REPL variables; return `preview(x)` ...
41: (blank)
42: **Plan or split.** ...

.claude/agents/reviewer.md
1-25: frontmatter (tools incl. Bash, Write, Edit, mcp__codebase-memory-mcp__*; hooks -> guard-write-scope.sh @ledger)
27: You are the reviewer. ... except command output you redirect into your scratchpad directory under "Working in scripts". If no scratchpad directory is named in your environment, redirect into the task's ledger directory instead.
31: **Graph first.** ... or when a graph call fails (the server is not configured); then use text search (`tools.Grep`, `tools.Glob`) and read what it finds. Do not index the project yourself.
32: (blank)
33: **Context.** ...
34: (blank)
35: **Working in scripts.** You act through the REPL tool: one JavaScript script per model turn, `$` for the shell, `tools.<name>(input)` ... `Poll` to wait. ...
36: - **Batch reads.** ...
37: - **Fail loudly.** ...
38: - **Big output stays out.** ...
39: - **No idle past the cache.** ... `.timeout(200000)` ... wait with `Poll` ...
40: (blank)
41: **Plan format.** ...
42: (blank)
43: **The check.** Run the plan's full check yourself ... first run `node .claude/tools/check-record.mjs verify --ledger <ledger directory> --task <N> --tip <commit> --cmd <the plan's full check line, as one argument>` (in a script, pass the line as a `${}` value of `$`, which quotes it). When it exits 0 ...

.claude/agents/implementer.md
1-13: frontmatter
18: **Graph first.** You have no graph tools. ...
20: **Context.** ...
21: (blank)
22: **Working in scripts.** You act through the REPL tool: ... `Poll` to wait. ...
23-26: - **Batch reads.** / - **Fail loudly.** / - **Big output stays out.** / - **No idle past the cache.** ...
27: (blank)
28: **Plan format.** ... Run the plan's full check as `echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x; <the plan's full check> )` in the braced form of **No idle past the cache.**, ...

.claude/agents/saboteur.md
1-11: frontmatter
16: **Graph first.** You have no graph tools. ...
18: **Context.** ...
19: (blank)
20: **Working in scripts.** You act through the REPL tool: ... `Poll` to wait. ...
21-24: - **Batch reads.** / - **Fail loudly.** / - **Big output stays out.** / - **No idle past the cache.** ...
25: (blank)
26: **Plan format.** ...
```
A scan at plan time (the Task 1 patterns) over the four agent bodies outside frontmatter and the "Working in scripts" blocks found exactly: planner 33, reviewer 31, reviewer 43. The three templates (`.claude/skills/step/templates/implementer.md`, `task-review.md`, `re-review.md`) have no hit. SKILL.md has hits (5, 17, 497, 505, 506, 510) and is out of scope.

#### Tests that pin the touched text
```text
.claude/tools/tests/graph-optional-text.test.mjs
20: const graphFirst = (p) => flat(between(read(p), '**Graph first.**', '\n\n'))
47: test('planner and reviewer Graph first fall back to text search', () => {
48:   for (const p of ['.claude/agents/planner.md', '.claude/agents/reviewer.md']) {
49:     const g = graphFirst(p)
50:     for (const w of ['optional but recommended', 'graph: absent', 'index_status', 'fails', 'tools.Grep', 'tools.Glob', 'text search', 'Do not index']) assert.ok(g.includes(w), p + ': ' + w)
51:     assert.ok(!g.startsWith('**Graph first.** Query the codebase-memory graph before reading a file;'), p + ': old wording')
52:   }
53:   assert.ok(graphFirst('.claude/agents/planner.md').includes('tools.mcp__fff__grep'), 'planner fff')
54: })
78:   assert.ok(t.includes('**Tied to Claude Code.**'), 'new limit')

.claude/tools/tests/readme.test.mjs
14: const HEADINGS = ['Thesis', 'Principles', 'What is specific to Claude Code', 'Known limits', 'Licence'];
19: function section(text, name) { ... the lines under "## <name>" up to the next "## " heading, outside code fences ... }
41: test('README has its five sections', () => { for (const h of HEADINGS) assert.ok(lines.includes('## ' + h), ...) })
55: test('every relative link target exists', ...)   // [..](target) outside fences must exist from the repo root

.claude/tools/tests/check-record-text.test.mjs
  reviewer includes 'check-record.mjs verify', 'branch review or a fix-wave re-review', 'verified check record'
  implementer includes 'echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x;'
.claude/tools/tests/rules-text.test.mjs: the reviewer line starting '**Checks.**' equals a pinned string (untouched here)
.claude/tools/tests/artifact-paths-text.test.mjs: guard lines end '@plans @ledger' / '@ledger'; no backticked default artifact path in agents/skills
```

#### Hooks and tools the contract doc describes
```text
.claude/hooks/session-digest.sh: SessionStart hook: prints the backlog digest (backlog-check.mjs --summary) ... After the digest, preflight.mjs --quiet adds at most 3 lines ... unconditional exit 0.
.claude/hooks/read-log.sh: PostToolUse hook (matcher Read|mcp__codebase-memory-mcp__get_code_snippet): appends one JSON line (numbers, paths, tool names, agent type; never content) to <main checkout>/.claude/.cache/reads.jsonl
.claude/hooks/guard-write-scope.sh: PreToolUse(Write|Edit) hook ... Used from an agent's frontmatter ... Usage: guard-write-scope.sh <allowed-dir|@plans|@specs|@ledger> [...] ... A write is allowed when its path, resolved against the project directory ($CLAUDE_PROJECT_DIR, else two levels above this script), is inside one of them, or inside the same directory of a task worktree one level under <project>/.worktrees/.
.claude/tools/install.mjs HOOK_LINES: SessionStart (matcher "startup|resume|clear") ... session-digest.sh; PostToolUse (matcher "Read") ... read-log.sh; guard-write-scope.sh is wired per agent in frontmatter. install copies contents[p] verbatim.
.claude/tools/close-measures.mjs:2-6: Close-out measures: writes <ledger>/measures.csv for one step, from its subagent transcripts, its orchestrator session files, git and the ledger. Reads: every <transcripts>/<session>/subagents/*.jsonl ... (with its .meta.json: label, agent type, model); the <session>.jsonl files of those sessions. Exit codes: 0 written; 1 not recorded (no transcripts matched; nothing written)
.claude/tools/step-measures.mjs: --transcripts transcript root; default ~/.claude/projects/<main checkout, / as -> ; --reads read log; default <main checkout of --root>/.claude/.cache/reads.jsonl
.claude/tools/lib/orchestrator-measures.mjs:18: const SCRIPT_TOOLS = new Set(['REPL', 'Poll'])
.claude/tools/lib/transcript-measures.mjs: Actions = inner calls + real tool uses other than REPL and Poll. Inner calls per REPL script are bucketed 0, 1, 2-3, 4+.
.claude/tools/lib/read-measures.mjs: Pure measures over the PostToolUse read log (S27, D14).
.claude/tools/spawn-wait.mjs exists (marker and report polling).
Project root without CLAUDE_PROJECT_DIR (grep rev-parse): check-record.mjs:49 git rev-parse --show-toplevel of --root (default .); run-marker.mjs:9,61 worktree defaults to git rev-parse --show-toplevel in the cwd; sdd/repo.ts:26 rev-parse --show-toplevel; read-log.sh: dir = CLAUDE_PROJECT_DIR || payload.cwd; step-measures.mjs --root default the current directory; guard-write-scope.sh: ROOT=${CLAUDE_PROJECT_DIR:-two levels above the script}.
```

#### README at plan time (lines 35-48)
```text
35: ## What is specific to Claude Code
36:
37: The pipeline has two layers.
38:
39: - **The core** is the backlog checker and writer, the plan validator and their libraries, in `.claude/core/`. They are Node scripts that use built-ins only (no `npm install`) and are run from a shell, for example `node .claude/tools/backlog-check.mjs --check`. Nothing in them needs a particular coding agent, so this layer is the portable part.
40: - **The adapter** is what ties the core to Claude Code: hooks, agents, the `/step` skill and the scripts in `.claude/tools/`. Another agent would need its own version of these.
41:
42: What the adapter contains:
43:
44: - **Agents** in `.claude/agents/`: ...
45: - **The `/step` skill** ...
46: - **Hooks** in `.claude/hooks/`: ...
47: - **Settings wiring is yours.** ...
48: - **Prerequisites for `/step`**: Claude Code, signed in. ...
49:
50: Install into a project, from a checkout of this repository:
```
The manifest `.claude/framework.json` includes `tools/` (minus `tools/tests/`), so the new lib ships; `docs/` and README are not shipped.

### Task 1: Prompt fragment and harness-syntax library

**Files:**
- Create: `.claude/tools/lib/harness-fragment.mjs`
- Test: `.claude/tools/tests/harness-fragment.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `fragmentMarkers(harness) -> { begin, end }` (exact lines `<!-- harness:<name> begin -->` and `<!-- harness:<name> end -->`); `splitPrompt(text) -> { lines: [{ n, text, where }], fragments: [{ harness, from, to, text }], errors: [string] }` with `where` one of `'frontmatter' | 'shared' | 'fragment'`; `sharedLines(text) -> [{ n, text }]`; `HARNESS_SYNTAX` (array of `{ name, re }`); `harnessSyntaxHits(lines) -> [{ n, name, text }]`.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/harness-fragment.test.mjs` with `node:test` cases:
  - `fragmentMarkers('claude-code')` deep-equals `{ begin: '<!-- harness:claude-code begin -->', end: '<!-- harness:claude-code end -->' }`.
  - `splitPrompt` on `'---\nname: x\n---\n\nshared one\n\n<!-- harness:claude-code begin -->\n\nfrag text\n\n<!-- harness:claude-code end -->\n\nshared two\n'`: lines 1-3 are `frontmatter`, lines 7-11 are `fragment` (marker lines included), the rest `shared`; `fragments` is one entry `{ harness: 'claude-code', from: 7, to: 11 }` whose `text` is the lines strictly between the markers joined by `\n` (`'\nfrag text\n'`); `errors` is `[]`; `n` is 1-based.
  - Text that does not start with a `---` line has no `frontmatter` lines; a frontmatter with no closing `---` is an error `'frontmatter is not closed'`.
  - Errors, one case each, message starting with `'line <n>: '`: an end with no open begin (`'line 3: end without begin'`); a begin inside an open fragment (`'line <n>: begin inside fragment'`); an end whose name differs from its begin (`'line <n>: end names <b>, begin named <a>'`); and a begin never closed (`'line <n>: fragment is not closed'`, n = the begin line). A marker line matches only when the whole line (after `trimEnd`) is the marker; a marker inside a sentence is shared text.
  - `sharedLines(text)` returns only the `shared` lines as `{ n, text }`.
  - `harnessSyntaxHits`, each positive sample hits with the named pattern: `tools-call` for ``tools.Grep``, ``tools.<name>(input)`` and ``tools['mcp__x']``; `shell-tag` for ``through `$` itself``; `template-value` for ``a `${}` value``; `Poll` for `wait with Poll`; `REPL` for `the REPL tool`; `preview` for `return preview(out)`; `allSettled` for `Promise.allSettled`; `dispatched` for `(dispatched #N)`; `nothrow` for `.nothrow()`; `timeout` for `.timeout(200000)`; `mcp-name` for `mcp__fff__grep`. Negative samples give `[]`: ``run `echo TREE=$(node .claude/tools/check-record.mjs key)` ``, ``bash "$CLAUDE_PROJECT_DIR/.claude/hooks/x.sh"``, ``the scripts in `.claude/tools/` ``, `You have no graph tools. The planner`, `text search (Grep and Glob)`, `index_status reports`, `a REPLY`, `polls the marker`. A line with two different patterns gives two hits, a line with one pattern twice (`tools.Grep and tools.Glob`) gives one; each hit carries the line's `n` and `text`.
- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/harness-fragment.test.mjs` fails on the missing module.
- [ ] **Step 3: Write the lib.** `.claude/tools/lib/harness-fragment.mjs`, pure, no IO, a header comment saying what a fragment is (the per-harness block of a role prompt, contract item C8). Marker regex `/^<!-- harness:([a-z0-9][a-z0-9-]*) (begin|end) -->$/`. Frontmatter: line 1 is exactly `---` and the frontmatter runs through the next line that is exactly `---`. `HARNESS_SYNTAX`, in this order: `tools-call /(?<![\w./-])tools(?:\.[A-Za-z_<]|\[)/`, `shell-tag /\$`/`, `template-value /\$\{\}/`, `Poll /\bPoll\b/`, `REPL /\bREPL\b/`, `preview /\bpreview\(/`, `allSettled /\bPromise\.allSettled\b/`, `dispatched /\(dispatched #/`, `nothrow /\.nothrow\(\)/`, `timeout /\.timeout\(/`, `mcp-name /\bmcp__/`. `harnessSyntaxHits` returns hits in line order, then pattern order, at most one hit per pattern per line. No type casts.
- [ ] **Step 4: Run the test and the full check.** `node --test .claude/tools/tests/harness-fragment.test.mjs` passes; then the full check from Global Constraints exits 0 (`shipped-generic.test.mjs` scans the new lib).
- [ ] **Step 5: Commit.** `git add .claude/tools/lib/harness-fragment.mjs .claude/tools/tests/harness-fragment.test.mjs && git commit -m "feat(F42): harness-fragment lib splits a role prompt and finds harness tool syntax"`

### Task 2: Agents' Working-in-scripts blocks become Claude Code fragments

**Files:**
- Modify: `.claude/agents/planner.md`, `.claude/agents/reviewer.md`, `.claude/agents/implementer.md`, `.claude/agents/saboteur.md`
- Modify: `.claude/tools/tests/graph-optional-text.test.mjs`
- Test: `.claude/tools/tests/harness-neutral-text.test.mjs`

**Interfaces:**
- Consumes: `fragmentMarkers`, `splitPrompt`, `sharedLines`, `harnessSyntaxHits` (Task 1).
- Produces: each shipped agent holds exactly one `claude-code` fragment (its "Working in scripts" block) and shared text with no harness tool syntax; the test file Task 3's doc names.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/harness-neutral-text.test.mjs` (repo root from `new URL('../../../', import.meta.url)`):
  - For every `.md` in `.claude/agents/` (readdir, sorted; assert at least the four roles): `splitPrompt(text).errors` is `[]`; `fragments` is exactly one, harness `claude-code`; its text, trimmed, starts with `**Working in scripts.**` and includes `REPL tool`; the line before the begin marker and the line after the end marker are empty; `harnessSyntaxHits(sharedLines(text))` deep-equals `[]` (on failure the message lists file, line and pattern).
  - No shared line of any agent starts with `**Working in scripts.**` (the block moved, not copied).
  - Every `.md` in `.claude/skills/step/templates/`: `harnessSyntaxHits(sharedLines(text))` is `[]`.
  - Anchors: the implementer, reviewer and saboteur fragments include `**No idle past the cache.**`; the implementer's shared text includes `in the braced form of **No idle past the cache.**`; the reviewer's shared text includes `under "Working in scripts"`.
  - New neutral wording present and old gone: the planner's `**Graph first.**` paragraph includes ``the fff server's `grep`, `multi_grep` and `find_files` when it is configured, else Grep and Glob``; the reviewer's includes `text search (Grep and Glob)`; the reviewer's `**The check.**` paragraph includes `pass the line as one quoted argument` and not ``value of `$` ``.
- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/harness-neutral-text.test.mjs` fails: no agent has a fragment, and planner 33, reviewer 31 and 43 hit.
- [ ] **Step 3: Fence the four blocks.** In each agent, insert the begin marker line and a blank line directly before the `**Working in scripts.**` line, and a blank line and the end marker line directly after the block's last bullet, so the file reads `<blank>`, `<!-- harness:claude-code begin -->`, `<blank>`, block, `<blank>`, `<!-- harness:claude-code end -->`, `<blank>`, then the next paragraph. Blocks: planner 37-40, reviewer 35-39, implementer 22-26, saboteur 20-24. Do not change a character inside the blocks.
- [ ] **Step 4: Neutral wording, three edits, nothing else outside the blocks.**
  - planner `**Graph first.**`: replace ``(`tools.mcp__fff__grep`, `tools.mcp__fff__multi_grep`, `tools.mcp__fff__find_files`, `tools.Grep`, `tools.Glob`)`` with ``(the fff server's `grep`, `multi_grep` and `find_files` when it is configured, else Grep and Glob)``.
  - reviewer `**Graph first.**`: replace ``(`tools.Grep`, `tools.Glob`)`` with `(Grep and Glob)`.
  - reviewer `**The check.**`: replace ``(in a script, pass the line as a `${}` value of `$`, which quotes it)`` with `(pass the line as one quoted argument, so the shell does not split it)`.
- [ ] **Step 5: Re-pin F41's Graph first test.** In `.claude/tools/tests/graph-optional-text.test.mjs` line 50 replace `'tools.Grep', 'tools.Glob'` with `'Grep', 'Glob'`; line 53 becomes ``assert.ok(graphFirst('.claude/agents/planner.md').includes('`multi_grep`'), 'planner fff')`` and add after it `for (const p of ['.claude/agents/planner.md', '.claude/agents/reviewer.md']) assert.ok(!graphFirst(p).includes('tools.'), p + ': REPL tool names')`.
- [ ] **Step 6: Run the tests and the full check.** `node --test .claude/tools/tests/harness-neutral-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs` passes; then the full check exits 0 (the other agent text tests, `check-record-text`, `rules-text`, `step-read-ahead-text`, `artifact-paths-text`, still pass).
- [ ] **Step 7: Commit.** `git add .claude/agents/planner.md .claude/agents/reviewer.md .claude/agents/implementer.md .claude/agents/saboteur.md .claude/tools/tests/harness-neutral-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs && git commit -m "feat(F42): agents' Working-in-scripts blocks become claude-code fragments; shared text is harness-neutral"`

### Task 3: Harness contract doc and the README "Harnesses" section

**Files:**
- Create: `docs/harness-contract.md`
- Modify: `README.md`
- Modify: `.claude/tools/tests/readme.test.mjs`
- Test: `.claude/tools/tests/harness-contract-text.test.mjs`

**Interfaces:**
- Consumes: `fragmentMarkers` (Task 1); the fragment layout and test file name of Task 2.
- Produces: `docs/harness-contract.md` with C1–C8 (F43 builds the OpenCode adapter against it); README `## Harnesses`.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/harness-contract-text.test.mjs`:
  - `docs/harness-contract.md` exists. Its `### ` headings include, in this order, `### C1. Spawn`, `### C2. Write scope`, `### C3. Tool scope`, `### C4. Session digest`, `### C5. Read log`, `### C6. Code search`, `### C7. Shell`, `### C8. Prompt dialect`. Each C section (to the next `### ` or `## ` heading) has a line starting `- **Needs:**`, one starting `- **Required:**` followed by `yes` or `optional`, and one starting `- **Claude Code:**`.
  - The doc has the `## ` headings `What a harness must provide`, `Prompt fragments`, `Adapter-owned parts`, `Measures`, `Conformance checklist`, and the checklist has at least eight `- [ ] ` lines.
  - The doc includes `fragmentMarkers('claude-code').begin` and `.end`, and the strings `harness-neutral-text.test.mjs`, `**Working in scripts.**`, `**No idle past the cache.**`, `spawn-wait.mjs`, `guard-write-scope.sh`, `session-digest.sh`, `read-log.sh`, `CLAUDE_PROJECT_DIR`, `git rev-parse --show-toplevel`, `F15`, `close-measures.mjs`, `step-measures.mjs`, `not recorded`.
  - README: its lines include `## Harnesses` and not `## What is specific to Claude Code`; the Harnesses section (lines to the next `## ` outside fences) includes `](docs/harness-contract.md)`, `close-measures.mjs`, `step-measures.mjs`, `~/.claude/projects`, `read-log.sh`, `REPL`, `OpenCode`, `not recorded`, and still has a line starting `- **Prerequisites for`.
- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/harness-contract-text.test.mjs` fails on the missing doc and heading.
- [ ] **Step 3: Write `docs/harness-contract.md`.** Plain sentences, one fact per bullet. Content:
  - Title `# Harness contract`; an opening paragraph: the pipeline has three layers, the core (`.claude/core/`, Node built-ins, harness-neutral), this contract, and one adapter per harness (agent files, hook or plugin wiring, an orchestrator entry). Claude Code is the only adapter today; OpenCode is the next (F43).
  - `## What a harness must provide` with the eight `### C<n>. <name>` sections, each with `- **Needs:**`, `- **Required:**`, `- **Claude Code:**` and, where the study says so, `- **Without it:**`:
    - C1 Spawn — start a named role (planner, implementer, reviewer, saboteur) with a prompt and a model tier, without blocking; completion is seen through the marker and report files `spawn-wait.mjs` polls, not a harness callback. Required: yes. Claude Code: the Agent tool with the agent file's name; frontmatter `model:` is the default and the orchestrator sets the model per spawn.
    - C2 Write scope — a role writes only under named directories (planner: plans and ledger; reviewer: ledger), from `.claude/paths.json` (`@plans`, `@specs`, `@ledger`). Required: yes. Claude Code: `guard-write-scope.sh` as a PreToolUse hook (matcher `Write|Edit`) in the agent's own frontmatter, with the tokens as arguments.
    - C3 Tool scope — per role, read-only, shell, write: planner reads and writes (no shell), implementer reads, writes and runs a shell, reviewer reads, runs a shell and writes its ledger, saboteur reads and runs a shell. Required: yes. Claude Code: the frontmatter `tools:` list.
    - C4 Session digest — the backlog digest (`node .claude/tools/backlog-check.mjs --summary`, then `preflight.mjs --quiet`) reaches the orchestrator at session start. Required: optional. Claude Code: `session-digest.sh` as a SessionStart hook (matcher `startup|resume|clear`) in `settings.json`. Without it: the orchestrator runs the digest as its first command.
    - C5 Read log — after each file or snippet read, one line of numbers and paths to `.claude/.cache/reads.jsonl`. Required: optional. Claude Code: `read-log.sh` as a PostToolUse hook (the shipped script's matcher is `Read|mcp__codebase-memory-mcp__get_code_snippet`; `install.mjs` prints `Read`). Without it: read measures are not recorded.
    - C6 Code search — the codebase-memory graph when present, else text search; the planner and reviewer fall back on their own (F41). Required: yes (text search); the graph is optional. Claude Code: MCP tools named `mcp__<server>__<tool>` in frontmatter, plus Grep and Glob. Note that tool names are harness-spelled and belong to the adapter.
    - C7 Shell — run `node` on the tools and `git` in the project root. Required: yes. Claude Code: the Bash tool, with the root in `CLAUDE_PROJECT_DIR`. An adapter with no project-dir variable starts the tools from the project root; the tools that need the root find it themselves: `check-record.mjs`, `run-marker.mjs` and the per-task scripts (`.claude/tools/sdd/repo.ts`) use `git rev-parse --show-toplevel`; `guard-write-scope.sh` falls back to two directories above its own path; `read-log.sh` falls back to the hook payload's `cwd`; `step-measures.mjs` takes `--root`, default the current directory.
    - C8 Prompt dialect — how a role acts on its tools (batching, failing loudly, keeping big output out, waiting on long commands). Required: yes. Claude Code: the REPL tool scripting model (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`), written in each agent's fragment.
  - `## Prompt fragments`: each role prompt is shared text plus one per-harness fragment, fenced by the two marker lines (show them in a `~~~text` block, each with a blank line before and after). The shared text names no harness tool syntax; `.claude/tools/tests/harness-neutral-text.test.mjs` checks it with the patterns in `.claude/tools/lib/harness-fragment.mjs`. A harness's fragment starts with `**Working in scripts.**` and keeps the anchors the shared text names: `**No idle past the cache.**` (implementer, reviewer, saboteur: the braced, exit-marked form of a long command) and the scratchpad rule the reviewer's opening line points to. An adapter's installer replaces the block between the markers; agent frontmatter is replaced whole.
  - `## Adapter-owned parts`: agent frontmatter (`tools:`, `model:`, `hooks:`), the fragments, hook or plugin wiring, the orchestrator entry. The `/step` skill is Claude Code prose today and uses the same REPL idioms; F15 (state-machine `/step`, planned) moves its control flow into code, after which an adapter's orchestrator only asks the state machine for the next action, spawns (C1) and waits on the marker. Until then a second adapter must carry its own orchestrator text.
  - `## Measures`: `close-measures.mjs` and `step-measures.mjs` read Claude Code session transcripts (`~/.claude/projects/<checkout>/<session>.jsonl` and `<session>/subagents/*.jsonl` with `.meta.json`) for tokens, durations and spawn counts, and the orchestrator and transcript measures count REPL and Poll calls. On another harness they find no transcript and exit 1, not recorded; read measures need C5.
  - `## Conformance checklist`: one `- [ ] ` line per C1–C8, each a checkable sentence (e.g. "a planner spawn cannot write outside the plans and ledger directories"), plus "the harness-neutral test passes on the adapter's generated agents".
- [ ] **Step 4: Rewrite the README section.** Replace README lines 35-42 (from `## What is specific to Claude Code` through `What the adapter contains:`) with `## Harnesses`, a blank line, then: a three-item list of the layers (the core, unchanged sentence from line 39; **The contract**, `[docs/harness-contract.md](docs/harness-contract.md)`, what any harness must provide, C1–C8; **The adapter**, hooks, agents, the `/step` skill and the scripts in `.claude/tools/`, one per harness); the sentence "Supported harnesses: Claude Code. An OpenCode adapter is planned."; then `The Claude Code adapter contains:` and keep bullets 44-48 as they are, adding two bullets before the Prerequisites bullet:
  - `- **Prompt fragments.**` Each agent's "Working in scripts" block assumes Claude Code's REPL tool scripting model (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`), which no agent declares in `tools:`; it sits between `harness:claude-code` marker lines, and the rest of each prompt is harness-neutral.
  - `- **Measures read Claude Code transcripts.**` `close-measures.mjs` and `step-measures.mjs` read session transcripts under `~/.claude/projects/` for tokens, durations and spawn counts; the read measures come from the `read-log.sh` hook. On another harness they are not recorded.
  The install block, Known limits (`**Tied to Claude Code.**` unchanged) and every other section stay as they are.
- [ ] **Step 5: Update `readme.test.mjs`.** Line 14 becomes `const HEADINGS = ['Thesis', 'Principles', 'Harnesses', 'Known limits', 'Licence'];`.
- [ ] **Step 6: Run the tests and the full check.** `node --test .claude/tools/tests/harness-contract-text.test.mjs .claude/tools/tests/readme.test.mjs .claude/tools/tests/graph-optional-text.test.mjs` passes; the full check exits 0.
- [ ] **Step 7: Commit.** `git add docs/harness-contract.md README.md .claude/tools/tests/readme.test.mjs .claude/tools/tests/harness-contract-text.test.mjs && git commit -m "docs(F42): harness contract C1-C8; README Harnesses section names the transcript measures"`
