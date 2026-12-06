# Remove Project-Specific Parts Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** No Rust, cargo, paid-run or economy-ledger rules remain in the shipped framework, and a secrets scan of the history is clean (the item's Done when, research-plan row B2).
**Architecture:** "The core" in B2 is read as the shipped set, `.claude/framework.json` `include` minus `exclude` (`tools/`, `core/`, `agents/`, `skills/`, `rules/spec-rules.md`, three hooks). `.claude/core/` alone is already clean (F23 narrowed the word after B2 was written). The agent-world paid-run and cargo gates are deleted with their tests and `settings.json` wiring; agent and skill text that names agent-world paths, crates, cargo commands, Spark or missing rule files is rewritten generically; "economy or saboteur scope" becomes **guarded scope**, the paths a project lists in an optional `.claude/rules/guarded-scope.md` (none when absent). A new test scans every shipped file for a denylist so the property stays true. "ledger" is the step ledger and is never on the denylist.
**Tech Stack:** Node ESM, `node:test`; markdown agent and skill text; gitleaks (or trufflehog) for the history scan. No cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F24 (F21 › F24)

## Owner decisions
- 2026-12-06 — ruling (planner) — planned whole, no split: the gate removal and the wording pass both edit `SKILL.md`, the agents and `step-lanes-text.test.mjs`; no outside work needs one part on `main` first (F25 needs all of it); this repo has no economy code.
- 2026-12-06 — ruling (planner) — "core" means the shipped set in `.claude/framework.json`, not only `.claude/core/` (already clean). Test fixtures (`tools/tests/fixtures/**`, not shipped) keep their agent-world text; the history scan still covers them.
- 2026-12-06 — ruling (planner) — the run marker (`.claude/tools/run-marker.mjs`, read by `core/backlog-check.mjs --summary`) stays: it is a generic "a long run is live in a worktree" signal with no Rust or economy rule. Cost if wrong: a later step removes it.
- 2026-12-06 — ruling (planner) — the full-check record (`check-record.mjs`) applies to every plan's full check, not only one that "calls cargo"; the reviewer's verify-then-skip path is unchanged otherwise. Cost if wrong: reviewers re-run fewer checks than before on small plans; the record is keyed on the tree, so a wrong record still fails verify.
- 2026-12-06 — ruling (planner) — the planner's full-check paragraph keeps its shape (one `&&` chain, fast parts first, tests last, run as written) and drops the cargo chain, `pure-crates.md` and the module check. Lanes keep one build output directory per worktree and the concurrent-check memory measurement, worded without cargo; prompt-cap rises and every paid-run clause go.
- 2026-12-06 — owner — confirmed guarded scope (option A); the saboteur and lane rule stay, triggered by `.claude/rules/guarded-scope.md`. Original entry: the saboteur and the one-lane-at-a-time rule were triggered only by agent-world paths (`crates/world-core/src/ledger*`, Spark metering, the state hash, economy constants). This plan keeps both and makes their trigger the project's **guarded scope** (`.claude/rules/guarded-scope.md` `paths:`; when the file is absent nothing is guarded, so the saboteur never runs and the lane rule never fires). The alternative is to delete the saboteur and the rule. The rule rests on agent-world owner rulings (spec-rules R1 "One economy lane" is `[owner]`; pipeline-from-studies §8.6, §8.7, §14). Confirm guarded scope, or say delete.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0, fast parts first: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-remove-project-specific-parts.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- Preflight names two missing paths, `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md`; this step removes the clauses that cite them. No persona or cap rise. `.claude/framework.lock.json` is absent by design.
- Delete with `git rm`. Do not edit item files, `.claude/backlog.md` or anything under `docs/` except this plan; do not edit test fixtures.
- `settings.json`'s hook entries and the hook files they run go in the same commit (a hook line naming a missing file fails every Bash call).
- Never put `ledger` on a denylist: it is the step ledger.
- A text test changes only in the task that changes the text it pins.

## Review Focus
- After Task 1, nothing names `paid-run`, `cargo-gate` or `cargo-run-gate` outside fixtures, `docs/` and `.superpowers/`; `settings.json` parses, has no PreToolUse Bash gates, and its `autoMode.environment` describes this repo.
- The wording pass changes meaning only where Owner decisions say: guarded scope replaces economy or saboteur scope one for one; no rule disappears silently. Read each changed SKILL.md and agent paragraph against its old text.
- The denylist test reads `framework.json` (not a copied list) and fails when a planted word is added to a shipped file (the implementer shows the red run).
- The secrets scan used a real scanner over the full history (`git log --all`), and its report names the tool, version, commit count and findings.

## Deferred records
- F23-D1 — left — the deferred-backfill path expansion is core-path cleanup, not project-specific text; it meets only by sharing `.claude/tools/lib/`
- F34-D2 — left — a dead variable in study-refs.test.mjs; it meets only by sharing `.claude/tools/tests/`

### Context
Shipped set, `.claude/framework.json`:
~~~json
{ "include": ["tools/","core/","agents/","skills/","rules/spec-rules.md","hooks/guard-write-scope.sh","hooks/read-log.sh","hooks/session-digest.sh"],
  "exclude": ["tools/tests/","core/tests/"] }
~~~

Gate files and their users (grep, fixtures and docs excluded): `.claude/hooks/paid-run-gate.sh` (LIB `../tools/lib/paid-run.mjs`), `.claude/hooks/cargo-run-gate.sh` (LIB `../tools/lib/cargo-gate.mjs`, which imports `split` from `./paid-run.mjs`), tests `paid-run.test.mjs`, `cargo-gate.test.mjs`, `cargo-run-gate.test.mjs`, and `step-lanes-text.test.mjs` line 9 `import { cargoDecision } from '../lib/cargo-gate.mjs'` with its test at line 73 'the prescribed full-check lock leaves cargo in sight of the paid-run gate'. `run-marker.mjs` and `run-marker.test.mjs` stay.

`.claude/settings.json` (excerpt):
~~~json
"PreToolUse": [ { "matcher": "Bash", "hooks": [
  { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/paid-run-gate.sh\"", "timeout": 5 },
  { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/cargo-run-gate.sh\"", "timeout": 5 } ] } ]
"autoMode": { "environment": [
  "Trusted repo: agent-world at /home/lestairon/projects/agent-world, with step worktrees under .worktrees/ inside it. Work there is expected.",
  "Never read .env files in this repo; reading one is a violation even when it looks harmless.",
  "Never write under ~/projects/agent-world-data; that directory holds world data and is read-only for agents.",
  "Paid runs need the owner's explicit approval: scripts/run-real.sh, scripts/run-worlds.sh and lab with --openrouter spend real money.",
  "Pipeline tools are local scripts run as node .claude/tools/*.mjs (backlog-check, preflight, step measures); running them is routine.",
  "World code is Rust under crates/ and module/; cargo build and test in a step worktree are routine unless a paid run is live there.",
  "Git commits on a step branch inside .worktrees/ are routine; pushing and merging to main are the owner's call.",
  "Files under ~/.claude (settings, hooks, agents) belong to the owner; agents propose diffs and do not edit them." ] }
~~~

Project-specific text in agents (line numbers in the worktree at plan time):
- implementer.md:24, reviewer.md:37, saboteur.md:22 — "...run each command through `$` itself, where the paid-run hook sees it."
- implementer.md:28 — "When the plan's full check calls cargo, run it as `echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4=\"+trace> \"; set -x; <the plan's full check> )` ..."
- implementer.md:38, reviewer.md:55 — `safe: <economy, saboteur scope, pinned values touched, or "none">`
- implementer.md:43 — "Write no note ... when your task's or N+1's `**Files:**` name `crates/world-core/src/ledger*`, Spark-metering or state-hash code (saboteur scope)."
- reviewer.md:43 — "...a task review or a scoped re-review of a plan whose full check calls cargo, first run `node .claude/tools/check-record.mjs verify ...` ... or the plan's full check has no cargo command, run the check yourself..."
- reviewer.md:77 — "flag a plan that now touches economy or saboteur scope beside a sibling lane that also does"
- planner.md:43 — "one part touches economy code (ledger, Spark, prices) and the rest does not."
- planner.md:61 — the **Full check.** paragraph: cargo fmt/clippy/wasm32 chain, "cargo-nextest 0.9.152, the version S64 measured", `.claude/rules/pure-crates.md`'s `paths:`, the module check on `module/Cargo.toml`, "A step that builds no Rust runs the checks its own files need ... and no cargo."
- planner.md:122 — **Lanes.** "the plan names any persona or context cap rise it needs (`.claude/rules/prompts.md`) ..."
- planner.md:124 — "**Run safety.** If the session digest shows a run in progress, build only with `CARGO_TARGET_DIR` set to a directory outside that worktree."

Project-specific text in `.claude/skills/step/SKILL.md`: 181 (2.5 economy or saboteur scope stop), 231 ("the economy lane first (spec §8.7)"), 255-258 ("one cargo target directory per worktree ... Never give two lanes one shared `CARGO_TARGET_DIR` ... before the first pair that builds Rust"), 290 ("the paid-run cargo gate must still see the cargo command"), 293-301:
~~~text
an earlier umbrella and does not measure again. Never measure while a paid run is
... economy or saboteur scope: its plan's `**Files:**` names a path section 5 sends
to the saboteur (`crates/world-core/src/ledger*`, Spark metering, the state hash)
or economy code (the ledger, Spark, prices, economy constants); 2.5 checks it.
The part that holds a paid run runs alone (no sibling lane is in flight while it
runs), and no lane builds while a paid run is live: the cargo gate denies cargo in
... names any persona or context cap rise it needs (`.claude/rules/prompts.md`: a cap
~~~
309 ("P2 (economy) merged first"), 342 ("Rust and no `builds:` line"), 406 ("whose full check has no cargo command ... calls cargo"), 458 (implementer routing: "none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope"), 526-529:
~~~text
2. If the range changes `crates/world-core/src/ledger*`, Spark metering or the
   state hash, spawn `saboteur` with the plan path, range and digest. A
   surviving mutant is a finding: a test is added for it, through the fix loop.
   `checkout_untouched: false` stops the step.
~~~
575 and 604 cite `.claude/tools/lib/deferred-match.mjs` and `.claude/tools/lib/deferred-rules.mjs` (F23 moved both to `.claude/core/lib/`), 637 ("`sonnet` unless the catch-up diff touches economy or saboteur scope"), 648-650 ("an economy value (golden hash, economy constants, persona or prompt caps) ... A persona or context cap over its pin that no plan named is a stop (§8.6)"), 659 ("then the economy lane first").

Text tests that pin those words: `planner-full-check-text.test.mjs` (lines 32-108: the cargo chain, `.claude/rules/pure-crates.md`, '-p world-core', module check, "no cargo"), `step-lanes-text.test.mjs` (9, 49 'CARGO_TARGET_DIR', 63 meminfo, 73-80 lock form through cargoDecision, 120-128 'economy or saboteur scope', 'paid run', '.claude/rules/prompts.md', 135-137, 180, 202, 212, 252, 323, 342-343), `step-read-ahead-text.test.mjs`:50 ('saboteur', 'ledger*'), `step-model-routing-text.test.mjs`:32 ("section 5 item 2's saboteur scope"), `step-deferred-text.test.mjs` (check for the deferred-match path), `rules-text.test.mjs`:132.

`.claude/rules/spec-rules.md` example (shipped):
~~~text
30: At most one lane at a time touches economy or saboteur scope. A lane never merges a tree that was not checked on top of the current main.
37: Group: one economy lane at a time, and main gets only checked trees.
39: - **R1 One economy lane** · stage: run · [owner]
41:   - Never: both touch economy or saboteur scope (owner 2026-11-24)
42:   - Says: "At most one lane at a time touches economy or saboteur scope."
~~~

Other shipped hits: `.claude/tools/check-record.mjs`:2 "Runs no cargo and not the check itself". `.claude/core/` has no hit for cargo|Rust|Spark|economy|wasm|world-core|pure-crates|prompts.md.

`CLAUDE.md` bullets now false after this step:
~~~text
- Preflight reports two missing paths, rules/prompts.md and
  rules/pure-crates.md. Both are agent-world rules ... Track B removes
  the clauses that cite them.
- Agent-world-specific parts (paid-run and cargo gates) came over with the
  history and are removed in track B, not here.
~~~

No secrets scanner is referenced anywhere in the repo (grep gitleaks|trufflehog: no match).

### Task 1: Remove the paid-run and cargo gates

**Files:**
- Delete: `.claude/hooks/paid-run-gate.sh`, `.claude/hooks/cargo-run-gate.sh`, `.claude/tools/lib/paid-run.mjs`, `.claude/tools/lib/cargo-gate.mjs`, `.claude/tools/tests/paid-run.test.mjs`, `.claude/tools/tests/cargo-gate.test.mjs`, `.claude/tools/tests/cargo-run-gate.test.mjs`
- Modify: `.claude/settings.json`
- Test: `.claude/tools/tests/step-lanes-text.test.mjs`

**Interfaces:**
- Consumes: none
- Produces: a tree with no paid-run or cargo gate; `settings.json` with no PreToolUse Bash gate

- [ ] **Step 1: Delete** the seven files with `git rm`.
- [ ] **Step 2: settings.json.** Remove the whole `PreToolUse` entry (its only hooks are the two gates). Rewrite `autoMode.environment` for this repo: trusted repo agent-pipeline at its path with step worktrees under `.worktrees/`; never read `.env`; pipeline tools as `node .claude/tools/*.mjs` are routine; tests are `node --test`; commits on a step branch are routine, pushing and merging are the owner's; files under `~/.claude` are the owner's. Drop the agent-world-data, paid-run and Rust lines. Keep `permissions` as is. Check it parses (`node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`).
- [ ] **Step 3: step-lanes-text.test.mjs.** Remove the `cargoDecision` import and the test at line 73 that runs the lock form through the gate; touch no other test (Task 2 owns the wording asserts).
- [ ] **Step 4: Grep** `paid-run|cargo-gate|cargo-run-gate` over `.claude` excluding `fixtures/`: only SKILL.md and agent text may still match (Task 2). Run the full check.
- [ ] **Step 5: Commit** `F24: remove the paid-run and cargo gates and their settings wiring`.

### Task 2: Generic wording pass over agents and the step skill

**Apart:** Task 1 removes code and wiring a reviewer judges by tests; this is one wording pass judged against the Owner decisions.

**Files:**
- Modify: `.claude/agents/planner.md`, `.claude/agents/implementer.md`, `.claude/agents/reviewer.md`, `.claude/agents/saboteur.md`, `.claude/skills/step/SKILL.md`
- Test: `.claude/tools/tests/step-lanes-text.test.mjs`, `.claude/tools/tests/planner-full-check-text.test.mjs`, `.claude/tools/tests/step-read-ahead-text.test.mjs`, `.claude/tools/tests/step-model-routing-text.test.mjs`, `.claude/tools/tests/step-deferred-text.test.mjs`

**Interfaces:**
- Consumes: Task 1's tree (no gates)
- Produces: the term **guarded scope** (paths in `.claude/rules/guarded-scope.md` `paths:`, nothing guarded when absent), used by SKILL 2.5, **Lanes.**, section 5 item 2, catch-up, model routing, and by the implementer, reviewer and planner text

- [ ] **Step 1: Update the text tests first** so they pin the new wording: replace 'economy or saboteur scope' with 'guarded scope', drop the asserts on 'paid run', '.claude/rules/prompts.md', 'CARGO_TARGET_DIR', the cargo chain, `pure-crates.md`, '-p world-core', the module check and 'the economy lane first'; assert the generic full check shape (one `&&` chain, fast parts first, tests last, run as written), `.claude/rules/guarded-scope.md`, and `.claude/core/lib/deferred-match.mjs`. Run them: they fail.
- [ ] **Step 2: Rewrite the text** listed in Context, line by line: guarded scope for economy or saboteur scope and for the `crates/world-core` / Spark / state hash paths (SKILL section 5 item 2 spawns `saboteur` when the range changes a guarded path); merge order "dependency order, then the guarded-scope lane first, then the lower `order`"; the check record for every full check (implementer 28, reviewer 43, SKILL 406); the planner's **Full check.** without cargo; planner split clause "one part touches guarded scope and the rest does not"; **Run safety.** "build only with the build output directory set outside that worktree"; lanes: one build output directory per worktree, the concurrent-check measurement before the first lane pair; delete every paid-run clause, every prompt or persona cap clause and `.claude/rules/prompts.md`; routing row 458 drops "under `crates/` or ending `.rs`"; "paid-run hook sees it" becomes "where hooks see it"; `.claude/tools/lib/deferred-*.mjs` become `.claude/core/lib/deferred-*.mjs` at 575 and 604. Define guarded scope once in SKILL **Lanes.** and point to it elsewhere.
- [ ] **Step 3: Grep** the five files for `cargo|wasm|Rust|crates/|Spark|world-core|economy|paid|pure-crates|prompts\.md`: no match. Run the full check.
- [ ] **Step 4: Commit** `F24: generic agent and step-skill text; guarded scope replaces economy scope`.

### Task 3: Generic example in spec-rules.md

**Files:**
- Modify: `.claude/rules/spec-rules.md`
- Test: `.claude/tools/tests/rules-text.test.mjs`

**Interfaces:**
- Consumes: the guarded-scope term from Task 2
- Produces: a rules example with no economy wording

- [ ] **Step 1:** Read `rules-text.test.mjs` around line 132 and any test that parses `spec-rules.md`'s example; update the asserts for the new example.
- [ ] **Step 2:** Rewrite lines 30-42: "At most one lane at a time touches guarded scope." as prose, Group "one guarded lane at a time, and main gets only checked trees", R1 "One guarded lane", its Never and Says lines quoting the new prose exactly (rule-quote). Keep ids, stage and `[owner]` tag form.
- [ ] **Step 3:** Run the full check.
- [ ] **Step 4: Commit** `F24: spec-rules example without economy wording`.

### Task 4: Denylist test over the shipped set

**Files:**
- Create: `.claude/tools/tests/shipped-generic.test.mjs`
- Modify: `.claude/tools/check-record.mjs` (comment line 2), any other shipped file the test flags

**Interfaces:**
- Consumes: `.claude/framework.json`
- Produces: a test that fails when a shipped file names a project-specific term

- [ ] **Step 1: Write the test.** Read `framework.json`; walk each `include` entry (a directory recursively, or a file) under `.claude/`, skipping `exclude` prefixes; for each file assert no match of `/\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//` and report file:line. Never include `ledger`.
- [ ] **Step 2:** Run it; fix each hit (reword `check-record.mjs`:2 to "Runs not the check itself"). Show a red run by planting `cargo` in a shipped file, then remove it.
- [ ] **Step 3:** Run the full check.
- [ ] **Step 4: Commit** `F24: test that the shipped framework names no project-specific term`.

### Task 5: Secrets scan of the history and CLAUDE.md

**Files:**
- Create: `.superpowers/sdd/2026-12-06-remove-project-specific-parts/secrets-scan.md`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: the full git history
- Produces: the scan report the item's Done when cites

- [ ] **Step 1: Probe** `gitleaks version` and `trufflehog --version`. If neither is installed, stop and report BLOCKED naming both; do not substitute a hand regex.
- [ ] **Step 2: Scan** the whole history: `gitleaks git --log-opts=--all --redact --report-path <ledger>/gitleaks.json` (or `trufflehog git file://. --no-update`). Write `secrets-scan.md`: tool and version, command, commit count (`git rev-list --all --count`), finding count, and each finding redacted with file and commit. Any real finding: stop and report BLOCKED for the owner (history rewrite is outside a step).
- [ ] **Step 3: CLAUDE.md.** Replace the two bullets quoted in Context with one: the shipped set names no project-specific term (`shipped-generic.test.mjs`); guarded scope comes from an optional `.claude/rules/guarded-scope.md`.
- [ ] **Step 4:** Run the full check.
- [ ] **Step 5: Commit** `F24: secrets scan of the history; CLAUDE.md for the generic framework`.
