# Study: running the pipeline without superpowers and on a second harness

Feasibility study, 2026-12-07, read-only. Code at main `a2c4722`. The owner said: "It still depends on the superpowers skills, and people that use another harness such as OpenCode, oh-my-pi, pi, etc. — the README and the current implementation lack support." That is an idea to investigate, not a decision. Nothing here changes code, the backlog or the README.

Sources, cited by short name:
- **[repo]** `git grep` and `sed` over this checkout at `a2c4722`.
- **[sp]** superpowers 7.0.2 in the plugin cache: `~/.claude/plugins/cache/claude-plugins-official/superpowers/7.0.2/` (LICENSE, `skills/subagent-driven-development/`, `skills/using-superpowers/references/*-tools.md`).
- **[scratch]** `backlog-check` and `backlog-write` runs on a `git clone --no-hardlinks` of this repo in the session scratchpad. They mutated only the clone.
- **[M]** `matrix.md` next to this file: the harness matrix, with every web source read on 2026-12-07.

## 0. The answer in five lines

1. **Dropping superpowers is feasible and small.** The runtime dependency is four bash scripts (336 lines), three prompt templates (479 lines) and the substance of one skill (339 lines), all MIT. A Node rewrite of the scripts is about 200 lines plus tests. The prompts are mostly overridden already. One hidden hard edge decides the order: the core's `ledger … rebuild` refuses without a `plan-path` file, and only the plugin's `sdd-workspace` writes that file (§1).
2. **Do not rename the paths. Make them configurable and keep today's default.** Moving `docs/superpowers/` and `.superpowers/sdd/` adds **38 new `backlog-check` errors** on the existing records: 13 `missing-path` for plans, 13 for ledgers, and 12 `deferred-from` [scratch, §2]. The name "superpowers" stays in the paths as history. Nothing breaks.
3. **The deepest lock-in is not superpowers. It is the agent prompts' REPL scripting model** (`tools.<name>`, `$`, `Poll`). It exists only under the REPL tool scripting model, which the README does not even name. Next come per-agent write scope and model per spawn [M rows 2, 4, 11].
4. **OpenCode is the minimum viable second harness.** It is the only one of the four with a documented native per-agent write scope (`edit` permission rules with path globs, per agent). It reads `.claude/skills` and falls back to `CLAUDE.md`. Its one gap, model per agent file only, has a mechanical workaround. oh-my-pi and Codex cannot scope writes per agent as documented. pi has no subagents in its core [M].
5. **Place it beside F21, not under it.** Make a new top-level umbrella with `tests: [F27]`, as F28 already sits. F21 stays closed. Reopening F21 works, but it rewrites a closed record and makes F28's release gate depend on new work [scratch, §5.4].

**Found on the way, a blocker for every `/step` on this repo: `backlog-check --check` already fails on `main`** (§6). It exits 1 with 15 `closed-not-on-main` errors, because no closed step's `commit:` resolves. The merges exist under new hashes, which points to a rewritten history. `/step`'s **Hard checks** treat a failing `backlog-check` as a block.

## 1. Superpowers inventory

**HARD** means a validator, a check or a hook refuses or changes behaviour when the line or path differs. **TEXT** means it is only an instruction or a comment. **HARD←TEXT** means a check that takes its required paths from the text: preflight's `missingPaths` (`tools/lib/preflight-rules.mjs:68-104`) requires every backticked repo path in an agent, skill or rule file whose first segment exists, and `ruleFindings` requires a rule glob's directory. Change the text and the requirement follows it.

### 1a. Runtime

| Where | What | Kind |
|---|---|---|
| `skills/step/SKILL.md:327-333` | "Load `superpowers:subagent-driven-development` and follow its substance": per-task mechanics (ledger, briefs, review packages, fix loop), "with that skill's prompt templates as the prompt", scripts found by `ls -d ~/.claude/plugins/cache/*/superpowers/*/…/scripts \| sort -V \| tail -1` | TEXT (orchestrator instruction); not checked by preflight (`~`/`*` paths are skipped) |
| `skills/step/SKILL.md:5` | `allowed-tools` grants `Skill` and the two `~/.claude/plugins/cache/*/superpowers/*` Bash patterns | Claude Code permission config; HARD only in the sense that removing it prompts for permission |
| [sp] `scripts/sdd-workspace` (110 lines) | creates `<repo>/.superpowers/sdd/<plan-stem>/` (`base="$root/.superpowers/sdd"`, no override), writes the **`plan-path` marker**, writes a create-only `.gitignore` (`*`) | runtime; **its `plan-path` feeds a HARD check**: `core/backlog-write.mjs:244-247` `ledger … rebuild` returns `no <dir>/plan-path` without it; `step-resume.mjs:62`, `close-measures.mjs:236` and `backlog-view/snapshot.mjs:73` read it too |
| [sp] `scripts/task-brief` (108) | extracts `### Task N` text into `task-<N>-brief.md` (awk; fence and sub-task handling) | runtime; the implementer reads the brief (implementer.md:16) |
| [sp] `scripts/review-package` (64) | `git log/diff --stat/diff -U10 BASE..HEAD` into `review-<b7>..<h7>.diff` | runtime |
| [sp] `scripts/sdd-repo` (54) | `git rev-parse --show-toplevel` with error text | runtime (called by the other three) |
| [sp] `implementer-prompt.md` 154, `task-reviewer-prompt.md` 209, `re-review-prompt.md` 116 | spawn prompt templates; `/step` already overrides parts (SKILL.md:400: "this overrides the re-review template's 'Do not re-run the suite'") | TEXT |
| `agents/planner.md:50` | every plan carries "For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development …" | **TEXT ONLY**: `git grep` for `agentic workers` and `SUB-SKILL` in `core/` and `tools/lib/` finds no rule; `plan-rules.mjs` has no such check |

### 1b. Naming

| Path | Shipped files that name it | Kind |
|---|---|---|
| `docs/superpowers/plans/` | `agents/planner.md` 26 (guard args), 29, 49, 112; `skills/step/SKILL.md:131` (finds the plan by directory); `tools/install.mjs:14` (printed guard line); `tools/lib/task-commits.mjs:6` (EXCL regex); comments in `core/lib/{backlog-parse,deferred-records,plan-rules,split-rules}.mjs` and `tools/lib/orchestrator-measures.mjs` | guard args: **HARD** (the hook denies writes elsewhere); planner text: **HARD←TEXT** (preflight); SKILL.md:131 and task-commits: behaviour (plan lookup; size measure); install line: TEXT printed for the user; comments: TEXT |
| `docs/superpowers/specs/` | `rules/spec-rules.md:3` (`paths:` glob) | **HARD←TEXT** (preflight `ruleFindings`: the glob's directory must exist; README "Known limits" already records this) |
| `.superpowers/sdd/` | agents: planner (guard, 118), reviewer (guard 24, 27, 43), implementer 16; `SKILL.md` 167-202, 595; `core/lib/split-rules.mjs:353` (`previousCopyPath`, used only by backlog-view); `core/lib/backlog-write-ledger-init.mjs:3` (comment); `core/backlog-check.mjs:80` (history lookup for `--summary`, soft: failures read as null); `tools/lib/check-record.mjs:10` (`inScope`: the check-record key hashes the worktree **minus** this directory); `tools/context-pack.mjs` 68, 91; `tools/deferred-backfill.mjs` and its lib; `tools/backlog-view/{routes,snapshot}.mjs`; `tools/lib/view-paths.mjs:13` (servable roots); `hooks/guard-write-scope.sh:11` (comment) | guard args: **HARD**; check-record: **HARD** (if ledgers moved without changing `SDD`, every ledger write would change the key and `verify` would refuse); the rest: behaviour of readers (soft) or TEXT |
| item records | `plan:` in 13 items' frontmatter, ledger links in 13 items' evidence, `from:` in 12 deferred records (`git grep -l` over `.claude/backlog`: 13 and 13 files) | **HARD**, but path-agnostic: `backlog-rules.mjs:72-74` `missing-path` checks whatever path is written, and the deferred `from:` check does the same |

### 1c. How the two kinds interact

- **`.superpowers/sdd/` is the plugin's own convention.** `sdd-workspace` hard-codes `base="$root/.superpowers/sdd"`. `task-brief` and `review-package` accept an OUTFILE, but they call `sdd-workspace` whenever none is given, and `sdd-workspace` has no override. So as long as `/step` runs the plugin's scripts, the ledger directory cannot move. **Replacing the scripts is what frees the path.** Replacing them is also what moves `plan-path` creation into this repo, which the core already depends on (1a).
- **`docs/superpowers/plans/` is the convention of the plugin's `writing-plans` skill**, not of a script. Nothing in the plugin needs it at runtime. Freeing it is a text and config change only.
- This repo commits its ledgers. `.superpowers/sdd/.gitignore` is `*.diff` here, not the plugin's `*`, and `git ls-files .superpowers` counts 364 files. A reimplementation must keep the create-only rule, so that it never overwrites a project's own `.gitignore`.
- **`sort -V | tail -1` contradicts principle 5 (pinned self).** When superpowers updates, `/step` silently changes its per-task mechanics. That is the strongest reason to own the scripts, stronger than portability.
- Ledger directory naming: `sdd-workspace` disambiguates a slug collision as `<stem>-<parent>[-n]`, but `backlog-check.mjs:80` and `context-pack.mjs:68` assume plain `<stem>`. A reimplementation can make that one rule.

## 2. F5 and the paths: configure, do not move

F5 ("History stays where it happened", met) speaks of S items and `agent-world:` references. A path rename does not touch its literal clauses. It would break the records that F5's spirit protects, though, and the check proves it.

**Measured** [scratch]: the baseline `--check` already fails (§6), so I compared findings against that baseline and counted only the new ones.

| Change in the clone | New findings |
|---|---|
| `git mv docs/superpowers docs/pipeline` | 13 × `missing-path` (`plan:` of F2, F3, F4, F6, F7, F22–F26, F34–F36) |
| then also `git mv .superpowers/sdd .pipeline/ledgers` | 13 × `missing-path` (evidence links to `progress.md`) and 12 × `deferred-from` (F3 ×2, F4, F7, F23, F24 ×2, F25 ×2, F34 ×2, F35) |

| Option | What changes | What breaks | Cost |
|---|---|---|---|
| **(i) Configurable roots, today's default** (e.g. `plansDir`, `specsDir`, `ledgerDir` in one project file read by core and adapter; default `docs/superpowers/plans`, `docs/superpowers/specs`, `.superpowers/sdd`) | the readers that hard-code the root: check-record `SDD`, split-rules `previousCopyPath`, backlog-check history lookup, context-pack, deferred-backfill, backlog-view, view-paths, task-commits `EXCL`, the agents' guard args and text, spec-rules, the install line | nothing: old records keep literal paths, which still exist | one config reader (about 40 lines) plus about 15 call sites. A new project can choose neutral names from day one |
| (ii) Move the files and rewrite the records | everything in (i), plus 38 record edits | closed items' records are rewritten after the fact; agent-world's own history still cites the old names | larger, and it is an edit to history |

**Recommendation: (i).** The planner's `REQUIRED SUB-SKILL` line is a separate, text-only fix: drop it, or make it name this pipeline's own runner, once the scripts are owned.

## 3. Licence and size

[sp] `LICENSE`: "MIT License, Copyright (c) 2025 Jesse Vincent". Vendoring scripts or templates is allowed if the copyright and permission notice are kept with them.

| Path | Size | Fit |
|---|---|---|
| **Vendor** the four bash scripts as they are, under `.claude/tools/sdd/` with the notice | 336 lines, 0 to write | breaks the core's Node-only habit; bash plus awk; Windows path handling is carried in |
| **Reimplement in Node built-ins** (`tools/lib/sdd.mjs` + CLI): workspace (with `plan-path` and create-only `.gitignore`), brief (reuse `plan-rules.mjs` `planTasks` rather than awk), review package (`git` via `execFileSync`) | about 180–250 lines plus about 200 lines of tests (estimate: 134 of the 340 script lines, 39 %, are `#` comments, counted; the brief logic shrinks because `planTasks` exists) | matches the core; the paths become config; it is pinned with the repo |
| **Prompt templates** | 479 lines upstream; `/step` already overrides sequencing, caps, check rules and spawn types | own short templates in `skills/step/` (or fold them into the agent files) at about 150–250 lines; rewriting beats vendoring because the overrides already disagree with upstream |

**Recommendation: reimplement in Node.** It is the same size as vendoring once tests are counted, and it removes the bash dependency that a Windows or another-harness user would hit.

## 4. Harness matrix

The full table is in `matrix.md` [M]. In short:

| Need | CC | OpenCode | pi | oh-my-pi | Codex |
|---|---|---|---|---|---|
| spawn by type | yes | yes | extension only | yes | yes |
| model per spawn | yes | agent file only | agent file | agent file (per-call off by default) | yes (`spawn_agent model`) |
| per-agent write scope | hook in agent | **native permissions** | unknown | no (documented) | no (PreToolUse lacks `agent_type`) |
| SessionStart | yes | unknown (v2) | yes | yes | yes |
| after-Read hook | yes | plugin `tool.execute.after` | `tool_result` | `tool_result` | `PostToolUse` |
| reads `.claude/skills` / `CLAUDE.md` | native | yes / fallback | no / no | yes / yes | no / no |
| MCP | `mcp__s__t` | `s_t` (+ Code Mode) | `builtin:mcp` | yes | `mcp__s__t` |
| project-dir variable | `CLAUDE_PROJECT_DIR` | none | none (`ctx.cwd`) | none | none (cwd) |
| REPL prompts | REPL mode only | no | no | no | no |

The codebase-memory MCP is supported everywhere, since every column has MCP. It is coupled in three places: the spelled tool names (`mcp__codebase-memory-mcp__*`, which OpenCode spells `codebase-memory-mcp_*`), `/step` §1 stopping when the project is not indexed (SKILL.md:17-19), and the planner's and reviewer's "Graph first" paragraphs. Without it, `/step` does not start today. Measures are a further, unlisted coupling: `close-measures` and `step-measures` read Claude Code's `~/.claude/projects/…/subagents/*.jsonl`, and on another harness they record nothing [M row 13].

## 5. Recommendation

### 5.1 Layering

1. **Core** (`.claude/core/`, unchanged in kind): backlog, plans, ledgers, validators. It gains the path config (§2) and the owned per-task workspace, brief and review-package library (§3). These are harness-neutral.
2. **Harness-neutral adapter contract** (a document plus a conformance checklist, `docs/harness-contract.md`). A harness must provide:
   - **C1 spawn**: start a named role (planner, implementer, reviewer, saboteur) with a prompt and a model tier, without blocking. Completion is observed through the marker and report files that `spawn-wait.mjs` already polls, not through a harness callback.
   - **C2 write scope**: limit a role's writes to named directories, through a hook, a permission rule or a sandbox. The contract names the directories (from the path config); the adapter enforces them.
   - **C3 tool scope**: per role, read-only versus shell versus write.
   - **C4 session digest**: inject `session-digest` output at session start. Optional: without it, the orchestrator runs it as its first command.
   - **C5 read log**: optional. Without it, read measures are "not recorded".
   - **C6 code search**: the graph MCP if present, else grep. This needs a graph-optional mode in the planner and reviewer, and a `/step` that warns rather than stops.
   - **C7 shell**: run `node <tools>/…` and `git`. The project root comes from `git rev-parse --show-toplevel` when no `CLAUDE_PROJECT_DIR` is set; `guard-write-scope.sh` already falls back that way.
   - **C8 prompt dialect**: the role prompts carry the harness-neutral rules. The "Working in scripts" paragraph, which is REPL-specific today, moves into a per-harness fragment.
3. **Per-harness adapters**: `claude-code` (today's files, made to fit the contract) and then one more. Each adapter is generated agent files, hook or plugin wiring, and an orchestrator entry (skill or command).

### 5.2 What F15 already buys

F15 ("A state-machine script drives the stages and /step only calls it") is the hinge. Once sequencing, caps, fix rounds, ledger writes and close-out are code, an adapter's orchestrator shrinks to "ask the state machine for the next action; if it is a spawn, spawn role X at tier Y with prompt P; wait on the marker; report back". That makes C1 the only per-turn harness call, and it makes the 702-line `SKILL.md` mostly portable code. Without F15, every adapter has to re-express 702 lines of prose orchestration in its own skill dialect. So the contract item should depend on F15, and the OpenCode adapter on both.

### 5.3 Minimum viable second harness: OpenCode

- C2 is native: per-agent `edit` rules with path globs, so no hook script is needed [M row 4].
- C1 and C3 are native (`mode: subagent` agent files, `subagent` permission, per-agent rules).
- It reads `.claude/skills`, and `CLAUDE.md` when there is no `AGENTS.md`, so the shipped layout mostly loads as is.
- Gaps:
  - Model per spawn: generate one agent file per tier, e.g. `implementer-sonnet` and `implementer-opus`.
  - SessionStart in docs v2: unknown, so C4 falls back to a first command.
  - MCP names differ, which fits a generated tool list.
  - No REPL: the C8 fragment must be plain tool use.
- **Runner-up: Codex.** It has spawn plus per-spawn model, the same `mcp__s__t` naming, and SessionStart. It cannot scope writes per agent: its PreToolUse has no `agent_type`, and subagents inherit the parent's sandbox.
- oh-my-pi has the same write-scope gap as Codex, and per-call model is off by default. pi needs a third-party subagent extension first.

### 5.4 Backlog placement (F21 or F27)

Measured in the clone [scratch]:

- **(a) A child under closed F21.** With a `parent: F21` child added (items are created by hand; `backlog-write` has no create op), the check reports `umbrella-closed-early — F21 is closed but its children F37 are not`. Then `backlog-write item F21 --set status=planned --unset commit` exits 0, and the check reports nothing new. Run before the child exists, the same op is refused with `umbrella-open`. So (a) is mechanically cheap. What it costs is that F21's record is rewritten: its `commit:` is dropped, its evidence "closed with its last child; children F22…F26" stays and is no longer true, and F21 (which `tests: [F27]`) reopens on work that has nothing to do with the release.
- **(b) A new top-level umbrella with `tests: [F27]`, with children.** It passes; the only findings were `index-stale` and an order clash I chose on purpose. `tests:` checks only that each id is a criterion (`backlog-rules.mjs:94-95`), so two umbrellas may test one criterion.
- Also: F21 was closed by `closeTree` with its last child (`backlog-write-item.mjs:105-130`) while its own "Done when" (F28 closed, F27 judged) did not hold. That is not a fault of this study's subject, but it is worth a ruling.

**Recommend (b)**, for the reasons (a) costs, not for a tool limit. Add a top-level umbrella "Track B2: harness portability" with `tests: [F27, <new criterion>]`, beside F21 and F28. **Do not widen F27**, because F28 (publish) depends on F27, and widening it would gate the release on a second harness. Add a separate criterion instead. If the owner prefers one criterion, the widened wording would be: *"Met when: One outside person, or a fresh session given only the README, completes B3's quickstart on Claude Code and on one other named harness (OpenCode first); the friction points are logged per harness."*

### 5.5 Proposed items (PROPOSALS ONLY, nothing written)

| # | Title | Done when | depends |
|---|---|---|---|
| P0 | Re-map closed commits after the history rewrite | `backlog-check --check` exits 0 on `main`: each closed item's `commit:` names its merge as it exists now (e.g. F36 `6aff48f` → `ee22df0`, F34 `de08be1` → `e1a85c0`, F23 `16567dd` → `93540ff`), and F5's evidence names the same commit | — |
| U | Track B2: harness portability (umbrella) | every child is closed and the criterion below is judged | tests: [F27, C-H] |
| P1 | Own the per-task scripts | `/step` runs one item to merge with the superpowers plugin absent. Workspace (writes `plan-path`, create-only `.gitignore`), brief and review package are Node built-ins under the core or tools, with tests. `/step` no longer loads the skill or lists `~/.claude/plugins/cache/*superpowers*`. Own implementer, reviewer and re-review templates. The planner's `REQUIRED SUB-SKILL` line is gone. The README and quickstart prerequisites drop the plugin | P0; parent U |
| P2 | Configurable artifact paths, today's default | one project file sets the plans, specs and ledger roots, defaulting to today's. Every reader in §1b uses it. On this repo, `backlog-check` and preflight report nothing new. A toy run with neutral roots passes the quickstart test | P1; parent U |
| P3 | Graph-optional `/step` | with no codebase-memory index, `/step` warns and proceeds. The planner and reviewer fall back to grep; the ledger records `graph: absent` | parent U |
| P4 | Harness adapter contract | `docs/harness-contract.md` defines C1–C8. The Claude Code adapter is described against it. The role prompts' REPL paragraph is a separate per-harness fragment. A test checks that the shipped agents' neutral part names no harness tool syntax | F15, P1; parent U |
| P5 | OpenCode adapter | install can emit `.opencode/agents/*` (per tier, with `permissions` for write scope), a command for `/step`, and a plugin for the digest and read log. The quickstart is completed on OpenCode by a fresh session, with friction logged | P2, P3, P4; parent U |
| C-H | A stranger can run the quickstart on a second harness (criterion) | Met when: one outside person, or a fresh session given only the README, completes the quickstart on a harness other than Claude Code; friction logged | P5 |

### 5.6 README changes

- **"What is specific to Claude Code"**: say now that the agents' "Working in scripts" paragraphs assume **the REPL tool scripting model** (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`), which no agent declares in `tools:`. Check the name Claude Code's docs give this mode before writing it. This is a text fix and needs no item. After P4, rename the section "Harnesses", show the core, contract and adapter layering, and list the supported harnesses.
- **Prerequisites line**: now, add that `/step` uses the **newest** installed superpowers version (`sort -V | tail -1`), which is not pinned. After P1, drop the plugin.
- **"Known limits"**: split "Tied to Claude Code and two add-ons" into three entries: harness (Claude Code with the REPL tool scripting model); superpowers (until P1); codebase-memory (required until P3). Add that measures read Claude Code transcripts.
- **"Try it"**: after P5, add an OpenCode line pointing to the same quickstart.
- Say that the `docs/superpowers/` and `.superpowers/sdd/` names are kept as history and are configurable (after P2).

## 6. Found on the way: `backlog-check` fails on `main`

- `node .claude/tools/backlog-check.mjs --check` in the main checkout exits 1 with 15 `closed-not-on-main` errors (F1–F4, F6, F7, F21–F26, F34–F36). Each says "commit … is not a commit in this repository", and `git cat-file -t 16567dd` fails.
- The reflog has one entry, `2026-12-06 19:38 checkout: moving from master to main`.
- The merges exist under other hashes: F36's merge is `ee22df0` (recorded as `6aff48f`), F34's is `e1a85c0` (recorded as `de08be1`, which F5's met evidence also cites), and F23's is `93540ff` (recorded as `16567dd`). That is consistent with a history rewrite after the records were written.
- It is not caused by anything here. But `/step`'s **Hard checks** block on a failing `backlog-check`, so no step can run on this repo until it is fixed, which makes it P0. The re-mapping can be mechanical: match the merge subjects.

## 7. What was not measured

- No harness other than Claude Code was installed or run. Every [M] cell comes from documentation read through a summarising fetch, with quotes where the summary gave them. OpenCode's SessionStart, pi's per-agent write scope and the per-call model in OpenCode are **unknown**, not "no".
- The Node rewrite size is an estimate from the script and comment line counts, not a spike.
- The effect of a graph-optional mode on plan quality and token cost is unmeasured.
- No check was made of whether Claude Code without the REPL tool scripting model can run `/step` at all.
- agent-world's own records (the sibling repo) were not checked against path changes; option (i) leaves them untouched anyway.

## 8. Rulings for the owner

1. P0: re-map the closed commits now, before any step? The re-map is mechanical.
2. Superpowers: reimplement in Node (recommended), or vendor the MIT scripts as they are?
3. Paths: keep `docs/superpowers/` and `.superpowers/sdd/` as the default forever (recommended), or set neutral defaults for new projects only, with this repo pinned to the old ones by config?
4. Second harness: OpenCode (recommended), or another for a reason the matrix does not show (a user base, say)?
5. Placement: a new umbrella beside F21 with its own criterion (recommended), reopening F21, or widening F27, which also gates F28?
6. Codebase-memory: make it optional (P3), or keep it a hard prerequisite on every harness?
7. Measures: accept "not recorded" on non-Claude harnesses, or require each adapter to supply token and duration figures?
8. F21 was auto-closed before its own Done-when held (F28 planned, F27 open). Leave it, or record a ruling?
