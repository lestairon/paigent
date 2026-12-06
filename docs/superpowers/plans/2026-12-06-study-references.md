# Study References Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** Every reference to an agent-world item in `docs/studies` is written `agent-world:S<n>`, nothing else in a study changes, and one scan shows F5's studies clause (the item's Done when).
**Architecture:** A pure classifier `scripts/lib/study-refs.mjs` finds every `S<n>` token in a file and gives it one class: `prefixed`, `reference` (to be prefixed) or a named leave-bare class. A CLI `scripts/study-refs.mjs` uses it in three modes: dry-run (default; prints every proposed change), `--apply` (writes), and `--scan` (lists every token not prefixed with its class; exits 1 on a `reference` left bare; checks each prefixed id against agent-world with F4's levels). The rewrite is deterministic: it never reads agent-world. The scripts live outside `.claude/`, so install never ships them; their tests live in `.claude/tools/tests/`.
**Tech Stack:** Node ESM, `node:test`, `node:assert/strict`, `node:fs` temp dirs; no dependencies, no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F34

## Owner decisions
- 2026-12-06 — owner — scope is `docs/studies` only; pipeline text in `.claude/`, fixtures under `.claude/tools/tests/fixtures/` and step ledgers keep their bare ids.
- 2026-12-06 — owner — a bare id that is not an item in agent-world stays bare and is listed in this plan with its reason.
- 2026-12-06 — owner — the step changes nothing in a study except the references: every changed line differs from its old text only by `agent-world:` inserted before an `S<n>`.
- 2026-12-06 — ruling (planner) — (a) what is a reference. A token is `(?<![A-Za-z0-9_])S\d+(?![0-9])` (it catches both ends of `S29-S31` and `pane-S19.txt`; the narrower regex with `-` and `:` in the lookbehind hid 49 tokens). It is a reference unless a leave-bare class below takes it. Measured false-positive classes before ruling (planner scan, 2026-12-06): economy metric names S1, S3, S5 in three economy studies (49 tokens: spark-cap-stranding S5 11, S1 2; spark-allowance-test S5 3, S1 2, S3 1; economy-levers S5 14, S1 8, S3 8), e.g. "mean S1 5.0 coins", "S5 fails/200", "S3 / M2 forged share"; file names and paths (pane-S19.txt, `.claude/backlog/items/S32-orchestrator-….md`, `.worktrees/S9-v0-e-world-substance`); test-fixture and example ids S95, S96, S97, S98, S99 (all in non-md data files); one session label (`returns-and-orchestrator.md:94` "S1 compacted between S25's plan and T1", S1 = the first session); one example id pair (`session-ideas/study.md:575` "no S1/S10 prefix case in the CLI test", ids used as a test-case shape). No version, hash or "S3 storage" sense was found. Why: the classes are named and counted from real lines; everything else in study prose is an item citation. Cost if wrong: a reference left bare is caught by the scan (exit 1); a non-reference prefixed shows in the dry-run and the reviewer's diff, and a listed-occurrence entry fixes it.
- 2026-12-06 — ruling (planner) — (b) file types. Only `.md` files are rewritten. Every other file under `docs/studies` is left whole, class `not-prose`: `.csv`, `.json`, `.txt` (pane dumps, prompt logs, id corpora), `.log` are recorded measurements or captured output; `.mjs`, `.sh`, `.rs`, `.html`, `.patch`, `.diff`, `.toml` and the rest are code or patches whose strings and keys scripts read (e.g. `classify.mjs` STEPS = ['S32', …] matches ids in data). Why: F5 says studies "cite their evidence", which is the prose; rewriting data edits recorded history and could break a study script, and leaving all non-md files whole makes "a rewrite cannot break a study script" true by construction: no study script reads a study `.md` (planner grep of `docs/studies/**/*.{mjs,sh}` for `readFileSync` and `.md`: they read agent-world ledgers, transcripts and their own data; `s65-saving.mjs` cites `study.md:46` only as a source string). Cost if wrong: a later step rewrites one data type; the scan's `not-prose` class names every such token.
- 2026-12-06 — ruling (planner) — (c) placement. Prefixed already (`agent-world:` right before) → class `prefixed`, skipped (idempotence). Fenced blocks (```` ``` ```` or `~~~`), inline code spans, markdown link targets `](…)` and URLs → left (`code`, `link`): they hold commands (`/step S26`), quoted briefs and paths, where a prefix makes a runnable command invalid. Blockquote lines (`>` first) → left (`quote`): they are the owner's verbatim prompts (31 tokens). A token inside a file name or path → left (`path`): its whitespace-delimited word, trimmed of surrounding punctuation, has a `.<letter>` anywhere after the token (`pane-S19.txt`, `pane-S19-2.txt`, `pane-S32.txt:11`, `pane-S32.txt's`), or a `-<lowercase>` slug right after it (`S9-v0-e-world-substance`), or a `/` before it, except where the `/` joins two ids (`S30/S31`): an `S<n>/S<m>` pair is prefixed at both ends like a hyphen range (planner count: 5 such pairs in md prose outside code, `session-ideas` S30/S31 and S1/S10, `libraries-and-decoupling` S57/S58, S56/S57, S41/S42; S1/S10 is a listed entry). Headings are rewritten: no study links to a heading anchor (planner grep for `](…#…)` in docs/studies: none). Ranges and lists: every id is prefixed (`agent-world:S20 to agent-world:S25`, `agent-world:S26-agent-world:S31`, `agent-world:S20, agent-world:S21`). Record, task and part suffixes keep their form after the prefix (`agent-world:S23-D1`, `agent-world:S7/T1`, `agent-world:S8/P1`); F4's xref token matches the item part. Why: one insertion per citation, nothing reflowed, commands and quotes untouched. Cost if wrong: a class flips in one function and the rewrite is re-run on a fresh checkout of the old text. (amended 2026-12-06, see the amendment ruling below)
- 2026-12-06 — ruling (orchestrator) — amends ruling (c) after review: the rules now in force are (i) a token is a path only when its word has a file extension after it or a `/` before it, so `S18-style`, `S15-sized` and `S25-sized` are references; the `-<lowercase>` slug rule is withdrawn, since it hid four citations, three in prose and one as link text (`.superpowers/sdd/2026-12-06-study-references/task-3-review.md`); (ii) link text (`[S52]`) is a reference, link targets `](…)` stay bare; (iii) blockquote tokens stay bare only when they are the owner's verbatim prompts: `logic-layer-plans/study.md:181` is a study-authored question and was prefixed by the orchestrator, so the quote class is now 31 tokens, all in `session-ideas/study.md` (`.superpowers/sdd/2026-12-06-study-references/task-4-review.md`); (iv) a fenced bare `S13` (`economy-levers/notes.md:268`) and an `S9/P2` in code (`recursive-decomposition/trial/m5.md:60`) stay bare by the fence/code rule and are named as known deliberate cases in the evidence file. Why: the built result, approved by the task re-reviews, follows these rules, and the plan must say what was decided. Cost if wrong: a later pass can prefix those two by hand; the scan lists them under `code`.
- 2026-12-06 — ruling (planner) — (d) location. `scripts/study-refs.mjs` and `scripts/lib/study-refs.mjs` at the repo root, outside `.claude/`; `.claude/framework.json` is not touched. Why: install copies only manifest paths under `.claude/`, so the one-off migration never ships to the research repo or agent-world, and no manifest exclude semantics need checking. The tests stay in `.claude/tools/tests/` (already excluded from the manifest) and import `../../../scripts/…`. Cost if wrong: two files move and two imports change.
- 2026-12-06 — ruling (planner) — the leave-bare list is code plus one data file: the classes above are rules in `scripts/lib/study-refs.mjs`; the not-an-item ids `S95, S96, S97, S98, S99` are a constant there (the rewrite never consults agent-world); the economy metric rule is (file under `docs/studies/2026-12-03-spark-cap-stranding/`, `docs/studies/2026-12-04-spark-allowance-test/` or `docs/studies/2026-12-03-economy-levers/`) and token in `S1, S3, S5` → class `metric`; single occurrences are entries in `scripts/study-refs-leave.json`, keyed by file, line and token, each with a reason. The rewrite adds no lines, so line keys stay valid after it. Initial entries: `docs/studies/2026-11-25-context-reuse/returns-and-orchestrator.md` line 94 `S1` (session label), `docs/studies/2026-11-26-session-ideas/study.md` line 575 `S1` and `S10` (example ids of a prefix test case). Why: classes cover thousands of tokens; listing them one by one is unreviewable. Cost if wrong: a missed metric is visible in the dry-run as a prefixed `S1`/`S3`/`S5` in an economy study.

## Requirements (orchestrator; recorded, not planner rulings)
- a. The rewrite is a committed, deterministic, idempotent script (a second run changes nothing) with a dry-run that prints every proposed change and an apply mode, and a test; its tests live in `.claude/tools/tests/`.
- b. A scan mode lists any remaining bare id in docs/studies and exits 1 if one is neither prefixed nor on the explicit leave-bare list; every prefixed id is checked against agent-world: sibling absent → warn "unchecked", exit 0; sibling present without the id → fail.
- c. Tasks: the script and its tests first, in separate earlier tasks; the rewrite as one task whose diff the reviewer checks mechanically (strip `agent-world:` before `S<n>` from the new side, compare with the old, zero other differences over all of docs/studies); the scan evidence last.
- d. F5 is not edited or marked met (the orchestrator proposes that after the merge); the agent-world repo is not touched.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-study-references.md && node --test '.claude/tools/tests/*.test.mjs'`.
- Preflight names `.claude/rules/prompts.md`, `.claude/rules/pure-crates.md` (agent-world rules) and `.claude/framework.lock.json` (an install-target file) as missing: none touches this step; no persona or cap rise.
- `scripts/lib/study-refs.mjs` is pure (no IO): text and a repo-relative path in, tokens out. File reads and writes, and the agent-world lookup, are in `scripts/study-refs.mjs`.
- agent-world is found only through `siblingLookup(root)('agent-world')` from `.claude/tools/lib/backlog-load.mjs` (beside the main checkout; from this worktree `../agent-world` resolves to `.worktrees/agent-world`, which does not exist). Never a relative path. Nothing is written to agent-world.
- No item file, fixture, ledger or `.claude/` text is edited. Study files change only in Task 3.
- The study scripts' own tests (`docs/studies/**/scripts/*.test.mjs`, e.g. `s50-check.test.mjs`, `s64-parse.test.mjs`, `s65-tree-probe.test.mjs`) are outside the full check's glob; Task 3 changes no `.mjs`, so they are unaffected.
- No reader of study text is in the full check: `.claude/` names `docs/studies` only as paths (`lib/unit-pane.mjs` `HIDDEN_RESULTS`, asserted as a path string by `unit-pane-rows.test.mjs`, `unit-pane-notice.test.mjs`; comments in `pass-usage.mjs`, `spawn-label.mjs`, `transcript-measures.mjs`; fixture ledgers). None reads a study's contents, so the rewrite keeps the full check green.
- Writes: Task 1 and 2 create the new top-level `scripts/`; `.claude/tools/lib/view-paths.mjs` already lists `scripts/` in `ALLOWED_TOP`. The implementer's write guard: none in `.claude/agents/implementer.md`.
- The wide token regex adds no token followed by a letter or `_` in md prose (planner count 0), and every md id outside code, fences and quotes is an agent-world item (planner check: none missing), so the rewrite prefixes no id that the scan would reject.
- The scan, not `backlog-check`, is the evidence for F5's studies clause: the checker resolves `repo:id` only in items' `depends` and evidence, and study documents are not items.

## Review Focus
- Task 1: every class in the rulings has a test with a real-shaped line, including both ends of `S29-S31` and `S30/S31`, `pre-S24` (reference), `pane-S19.txt`, `pane-S19-2.txt`, `pane-S32.txt:11`, `pane-S32.txt's` (path), the `S1/S10` leave entry taking both ids as `listed`, `S23-D1` (prefix before the item part), the economy metric rule's directory limit (S5 in `speculation-and-lanes/design.md` is a reference), blockquotes and fences; rewrite twice equals rewrite once.
- Task 2: the agent-world levels: sibling absent → "unchecked" warning, exit 0; present without a prefixed id → exit 1; a `reference` left bare → exit 1; `--apply` touches only `.md` files.
- Task 3: the mechanical diff check gives zero differences and an insertion count consistent with the dry-run (amended 2026-12-06: the dry-run total counts changed lines, while the mechanical check counts insertions, 2358, then 2362, then 2363; a line can carry several insertions). The reviewer runs it over the task's range: `git diff --name-status <base> <tip> -- docs/studies` shows only `M` lines on `.md` files, and the Task 3 command with `HEAD` replaced by `<base>` and `fs.readFileSync(f)` by `git show <tip>:f` (both refs given) prints `differences: 0`.
- Path rule: `pane-S19-2.txt` must not become `pane-agent-world:S19-2.txt` (an insertion the diff check cannot catch); the dry-run is read for it.
- Task 4: the scan output has no `reference` line and its counts per class add up to the token total.

## Deferred records
- none

### Context
Item F34 Scope: "Done when: every reference to an agent-world item in docs/studies is written agent-world:S<n>, no id is invented or changed, nothing else in a study changes, and the F5 studies clause can be shown by one scan. Pipeline text in .claude/, test fixtures and ledgers keep their bare ids." Evidence sizing (orchestrator): "6568 bare S references in 102 of 129 text files, 84 distinct ids, 81 of them items in agent-world and S95, S96, S99 not".

Planner re-measure, 2026-12-06, over the 129 md/mjs/csv/json/txt/sh files (62 md, 35 mjs, 14 csv, 8 json, 6 txt, 4 sh): narrow regex `(?<![A-Za-z0-9_:\-])S\d+(?![A-Za-z0-9_])` gives 6685 tokens in 102 files, 86 distinct ids; the wide token regex of ruling (a) gives 6741. By type (narrow): md 2710, csv 2425, json 894, txt 473, mjs 152, sh 31. Ids not in agent-world (92 item files at /home/lestairon/projects/agent-world/.claude/backlog/items/): S95 (2), S96 (1), S97 (1), S98 (1), S99 (19), all in `layer-labels/data/id-readers.txt` and `id-examples.json` plus `layer-labels/study.md:38` inside a code span (`S99 T1`): fixture names and id-form examples, not references to a missing item. No token is already prefixed (0 `agent-world:S`). Other text files under docs/studies with tokens, all `not-prose`: 11 `.log` fixtures in `task-wall-clock/scripts/fixtures/s64/` (84 tokens), `levers-mock.html` 15, `study.patch` 4, `arm.patch` 3, `sim.patch` 2. Approximate md rewrite count: about 2,270 insertions in about 60 files (the dry-run count in Task 3 is the authoritative one).

F5 (`.claude/backlog/items/F5-history-stays.md`) Scope: "Met when: closed S items stay in agent-world, the studies here cite their evidence as `agent-world:` references, and no S id is reused here." Spec row M7 (docs/research-plan.md) still says `rust-repo:`: "Closed S items stay in the Rust repo. The studies move to `agent-pipeline` with their evidence rewritten as `rust-repo:` references, and no S id is reused"; F5 and the item name the repo `agent-world`, which this plan follows.

CLAUDE.md, Cross-repo references: "A sibling repo resolves at `../<repo>` beside the main checkout: when it is absent the check warns `xref-unchecked`; when it is present without the id the check fails with `xref-unknown`."

`.claude/tools/lib/backlog-load.mjs`:
~~~js
// → (repo) => the sibling's parsed items, null when <dirname(main checkout)>/<repo>
// has no .claude/backlog/items/, or 'self' when repo is the main checkout's own
// directory name. Cached per repo.
export function siblingLookup(root) {
  const main = resolve(mainCheckoutOf(root) ?? root)
  ...
    cache.set(repo, existsSync(join(dir, '.claude', 'backlog', 'items')) ? loadItems(dir) : null)
~~~
Items come back from `loadItems` as parsed items with `meta.id` (as `validate-plan.mjs` reads them: `parseItem(...).meta.id`).

`.claude/framework.json`: include `tools/`, `agents/`, `skills/`, `rules/spec-rules.md`, three hooks; exclude `tools/tests/`. Nothing under `scripts/` is a manifest path.

validate-plan and a directory in **Files:** (`.claude/tools/lib/plan-rules.mjs` lines 101-102): `if (!task.body.some((l) => /^\*\*Files:\*\*/.test(l))) { findings.push({ rule: 'task-files', … }) }` — only the line's presence is checked. Deferred matching (`lib/deferred-match.mjs`): `dirOf(path)` returns a path ending `/` unchanged and `pathsMeet` treats it as a directory, so `docs/studies/` meets only records under it; the one open record, F7-D1 (touches `docs/research-plan-keys.md`, dir `docs/`), meets no Files path of this plan.

Real lines (for tests):
- `retrial-s32/results.md:5`: "from the owner's set (S26 to S32, S43 to S47), not a step that built the pane (S30, S31, …"
- `s20-review/study.md:10`: "S29-S31 keep for readability and traceability; S9 needs none of them."
- `context-reuse`: "had none (pre-S24 text)."
- `retrial-s32/answers-full.md:3`: "the item `.claude/backlog/items/S32-orchestrator-cost-and-review-gaps.md` (\"item\")"; line 29: "(S23-D1)"
- `recursive-decomposition`: "ns.md and pane-S19-2.txt,", "pane-S32.txt's"
- `economy-levers/notes.md:22`: "No paid run can fail S5: paid runs last 3 to 5 days"; line 147: "| S13 s1 | `02030a3` | 14.7 |"
- `spark-cap-stranding/report.md:28`: "which is not built (S13 Task 17, ruling 4 option ii). Should S5 on it bind the cap"
- `speculation-and-lanes/design.md:11`: "S11 (fast-ticks-parallel-seeds) and S5 (v0-d1-economy)."
- `s57-economy-settings/study.md:156`: "[decided, S9 2026-11-09]"
- `session-ideas/study.md:358`: "> A new session asks for progress.md file to continue with S2, is it needed?"
- `repeated-work/study.md:136`: "start `/step S26` in a new session"
- `logic-layer-plans/layer.md:1`: "# S18 split during planning: logic layer"

### Task 1: Classifier and rewrite library

**Files:**
- Create: `scripts/lib/study-refs.mjs`
- Test: `.claude/tools/tests/study-refs.test.mjs`

**Interfaces:**
- Consumes: nothing (pure).
- Produces: `tokens(text, path, leave) → [{ line, col, id, cls, word }]`, classes checked in this order, first match wins: prefixed > not-prose > code/link/quote > listed > not-item > metric > path > reference; with `cls` one of `prefixed`, `reference`, `not-prose`, `code`, `link`, `quote`, `path`, `not-item`, `metric`, `listed`; `rewrite(text, path, leave) → { text, changes: [{ line, old, new }] }` inserting `agent-world:` before each `reference`; constants `NOT_ITEMS` (`S95…S99`), `METRIC_DIRS`, `METRIC_IDS`. `leave` is the parsed `study-refs-leave.json` array of `{ file, line, token, reason }`.

- [ ] **Step 1: Write failing tests** in `.claude/tools/tests/study-refs.test.mjs`, one per class, using the real lines in Context: range ends (`S29-S31` → both prefixed; `S26 to S32` → both), list, `pre-S24` reference, `pane-S19.txt` and the `.claude/backlog/items/S32-…md` code span left, `S23-D1` → `agent-world:S23-D1`, heading rewritten, fenced block and `/step S26` code span left, blockquote left, link target left, `S5` in an economy-levers path → `metric` but in `speculation-and-lanes/design.md` → reference, `S13` in economy-levers → reference, `S99` → `not-item`, a `.csv`/`.mjs` path → every token `not-prose`, a leave entry → `listed`; `rewrite(rewrite(x).text).changes` is empty; each change's new line with `agent-world:` (before `S\d`) removed equals its old line.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/study-refs.test.mjs`; expect failures.
- [ ] **Step 3: Implement** `scripts/lib/study-refs.mjs` per rulings (a), (b), (c) and the leave-bare ruling; no IO, no agent-world lookup.
- [ ] **Step 4: Run** the test file, then the full check; both exit 0.
- [ ] **Step 5: Commit** `F34: study-refs classifier and rewrite library` with the trailer line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Task 2: study-refs CLI: dry-run, apply, scan

**Files:**
- Create: `scripts/study-refs.mjs`, `scripts/study-refs-leave.json`
- Test: `.claude/tools/tests/study-refs-cli.test.mjs`

**Interfaces:**
- Consumes: `tokens`, `rewrite` from Task 1; `siblingLookup` from `.claude/tools/lib/backlog-load.mjs`.
- Produces: `node scripts/study-refs.mjs [--root <dir>] [--apply | --scan]`. Walks every file under `<root>/docs/studies` (sorted, all extensions; binary files with a NUL byte skipped and counted). Dry-run (default) prints `<file>:<line>` with the old and new line for every change and a total, writes nothing, exits 0. `--apply` writes only changed `.md` files and prints the same lines. `--scan` prints one line per non-prefixed token (`<file>:<line> <id> <cls>`), per-class counts and the total; exits 1 when any token is `reference` or when a leave entry matches no token (a dead line key); prints `checked: <n> ids against agent-world` when the sibling is present; then checks each distinct prefixed id: sibling `null` → prints `unchecked: agent-world is not checked out` and exits 0 (if nothing else failed); sibling present and an id missing → `unknown: agent-world:<id>`, exit 1. The leave file holds three entries (amended 2026-12-06): `S1` at `returns-and-orchestrator.md:94`, and `S1` and `S10` at `session-ideas/study.md:575`.

- [ ] **Step 1: Write failing tests** with `mkdtempSync(join(tmpdir(), …))` trees: a parent holding `agent-pipeline/docs/studies/…` and, per case, `agent-world/.claude/backlog/items/S13-x.md`; one case as a worktree (`agent-pipeline/.worktrees/x/.git` a `gitdir:` file with `commondir`, as in `backlog-load.test.mjs`) proving the sibling resolves beside the main checkout. Cases: dry-run lists and writes nothing; `--apply` then a second `--apply` prints no change; `.csv` untouched; `--scan` before apply exits 1, after apply exits 0 with sibling present; sibling absent → "unchecked", exit 0; sibling lacking a prefixed id → exit 1.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/study-refs-cli.test.mjs`; expect failures.
- [ ] **Step 3: Implement** `scripts/study-refs.mjs` and `scripts/study-refs-leave.json`.
- [ ] **Step 4: Run** `node scripts/study-refs.mjs` on the real tree (dry-run only) and read its output for false positives against the rulings; fix the library (with a test) for any, then run the full check; exit 0.
- [ ] **Step 5: Commit** `F34: study-refs CLI with dry-run, apply and scan` with the trailer line.

### Task 3: Rewrite docs/studies

**Files:**
- Modify: `docs/studies/` (the markdown files the dry-run lists; no other file)
- Test: none (the mechanical diff check below)

**Interfaces:**
- Consumes: `node scripts/study-refs.mjs --apply` from Task 2.
- Produces: the prefixed studies.

- [ ] **Step 1: Run** `node scripts/study-refs.mjs` (dry-run) and note the total; then `node scripts/study-refs.mjs --apply`; then `node scripts/study-refs.mjs` again and confirm a total of 0.
- [ ] **Step 2: Check mechanically**: `git diff --stat -- docs/studies` lists only `.md` files; run this check and confirm it prints `differences: 0` and an insertion count consistent with the dry-run (amended 2026-12-06: the dry-run total counts changed lines, 1187 at Task 3 and 1191 after its fix, while this check counts insertions, 2358, then 2362, then 2363 after Task 4's fix; a line can carry several insertions):
~~~sh
node -e "const {execSync:x}=require('child_process');const fs=require('fs');let d=0,n=0;for(const f of x('git diff --name-only HEAD -- docs/studies').toString().split('\n').filter(Boolean)){const o=x('git show HEAD:'+f).toString();const w=fs.readFileSync(f,'utf8');n+=(w.match(/agent-world:(?=S\d)/g)||[]).length-(o.match(/agent-world:(?=S\d)/g)||[]).length;if(w.replace(/agent-world:(?=S\d)/g,'')!==o){d++;console.log('DIFF',f)}}console.log('differences:',d,'insertions:',n)"
~~~
- [ ] **Step 3: Run** the full check; exit 0.
- [ ] **Step 4: Commit** `F34: prefix agent-world item references in docs/studies` with the trailer line.

### Task 4: Scan evidence

**Files:**
- Create: `.superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt`
- Test: none (the scan's exit code)

**Interfaces:**
- Consumes: `node scripts/study-refs.mjs --scan` from Task 2, the tree from Task 3.
- Produces: the evidence file for F5's studies clause.

- [ ] **Step 1: Run** `node scripts/study-refs.mjs --scan` from the worktree root and save its whole output plus a last line `exit: <code>` and the date to the evidence file. It must exit 0, have no `reference` line, contain the line `checked: <n> ids against agent-world` (agent-world is present beside the main checkout) and have per-class counts that add up to the total.
- [ ] **Step 2: Run** the full check; exit 0.
- [ ] **Step 3: Commit** `F34: scan evidence for F5's studies clause` with the trailer line.
