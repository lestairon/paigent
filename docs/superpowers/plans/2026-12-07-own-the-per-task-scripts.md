# Own the Per-Task Scripts Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `/step` runs an item to merge with the superpowers plugin absent: the workspace, task-brief and review-package scripts are the project's own TypeScript, run by Node directly, with tests; the spawn prompt templates are the project's own; the skill, the planner, the README and the quickstart no longer name the plugin.
**Architecture:** Four new modules under `.claude/tools/sdd/` (shipped, since `.claude/framework.json` includes `tools/`): `repo.ts` (which git working tree), `workspace.ts` (ledger directory per plan, `plan-path` marker, create-only `.gitignore`), `task-brief.ts` (one task's text, cut with `planTasks` from `.claude/core/lib/plan-rules.mjs`), `review-package.ts` (`git log/diff` of a range into one file). Each CLI keeps the upstream usage, `-C DIR` and exit codes. Three prompt templates under `.claude/skills/step/templates/`. Tests are `node:test` `.test.mjs` files that spawn `node <script>.ts` against temporary git repositories.
**Tech Stack:** TypeScript run by Node's type stripping (erasable syntax only: no enums, namespaces or parameter properties; imports name the `.ts`/`.mjs` extension); Node built-ins (`node:fs`, `node:path`, `node:child_process` `execFileSync`); `node:test`; Markdown.
**Spec:** docs/studies/2026-12-07-harness-portability/study.md
**Backlog item:** F39 (F37 › F39)

## Owner decisions
- 2026-12-07 — owner — reimplement the scripts rather than vendor them, in TypeScript that Node runs directly: type stripping, no npm, no build step, no `tsc` (item Decisions: "Yes, with TS, I will slowly port the app to TS").
- 2026-12-07 — owner — no type casts in TS: no `as X`, no `as unknown as X`, no `any`. Narrow with `typeof`/`instanceof`/guards instead.
- 2026-12-07 — ruling (planner) — the scripts live in `.claude/tools/sdd/` with the upstream names (`workspace.ts` for `sdd-workspace`, `repo.ts` for `sdd-repo`); `repo.ts` is imported, not spawned, by the other three. Cost if wrong: a rename.
- 2026-12-07 — ruling (planner) — `task-brief.ts` cuts tasks with `planTasks` (`### Task <integer>:` outside fences, ending at the next level 1–3 heading), the same parser `validate-plan` uses, instead of porting the awk (letter ids like `6b`, `## Tarea` hints). Plans this pipeline runs pass `validate-plan` first, so they have exactly that heading form. Cost if wrong: a plan with `## Task 1` headings gets exit 3 instead of a brief.
- 2026-12-07 — ruling (planner) — the templates are rewritten short, not copied, so no MIT notice is carried; any sentence copied verbatim from upstream brings the notice "MIT License, Copyright (c) 2025 Jesse Vincent" into the file's head.
- 2026-12-07 — ruling (planner) — `docs/superpowers/` and `.superpowers/sdd/` stay as they are (F40). Old plans keep their "REQUIRED SUB-SKILL" line: they are history, and validate-plan does not check it.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-own-the-per-task-scripts.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- `node .claude/tools/preflight.mjs --quiet` is excluded from the full check because it fails on `main` itself (missing optional/installed-only paths; a separate defect, reported to the owner).
- TypeScript is only what Node strips: run each script as `node .claude/tools/sdd/<name>.ts`; no `package.json`, no `tsconfig.json`, no npm, no build output. No `as` casts, no `any`, no non-null `!` used to dodge a type. Tests must not assert an empty stderr (some Node versions print an ExperimentalWarning for type stripping); assert on stdout, files and exit codes.
- Node: type stripping is on by default from Node 22.18 / 23.6; the repo is built on v24.
- No file named `prompts.md` and no word from `shipped-generic.test.mjs`'s DENY (`/\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//`) in a shipped file.
- Keep the opening words of section 4 item 1 ("1. `task-brief") and section 5 item 1 ("1. `review-package") of `.claude/skills/step/SKILL.md`: `step-read-ahead-text.test.mjs`, `step-unit-text.test.mjs` and `step-review-text.test.mjs` cut sections by them.
- Every `.claude/...` path the skill or an agent names must exist when preflight runs (`preflight-rules.mjs` checks them); Task 5 lands after the scripts and templates exist.
- Do not edit `.claude/core/` (import from it only), old plans, `.superpowers/sdd/` contents, or test fixtures.

## Review Focus
- Behaviour parity with the upstream bash (excerpts in Context): `plan-path` marker form (repo-relative inside the repo, absolute outside), collision handling (`<slug>`, `<slug>-<parent>`, `<slug>-<parent>-<n>`), legacy marker-less adoption, `.gitignore` written only when absent, exit codes 2/3, output file names.
- A test that would pass against a broken script: each test must create the precondition (existing `.gitignore` with other content; a second plan with the same basename; an empty range) and assert the exact result.
- No casts or `any` anywhere in the `.ts` files.
- No remaining `plugins/cache`, `superpowers:` skill load, or "REQUIRED SUB-SKILL" instruction in `.claude/skills/`, `.claude/agents/`, `README.md`, `docs/quickstart.md`.

## Deferred records
- F23-D1 — left — deferred-backfill core-path cleanup; this step only adds new files in `.claude/tools/tests/`
- F24-D1 — left — unit-pane backlog-view work, unrelated
- F24-D2 — left — shipped-generic.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — preflight guarded-scope requirement is preflight-rules work; this step edits no preflight file
- F34-D2 — left — study-refs.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup is not edited here; meets only by sharing `.claude/tools/tests/`
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context

#### Item F39 Scope (whole)
~~~text
Done when: /step runs an item to merge with the superpowers plugin absent. The workspace, task-brief and review-package scripts are reimplemented in TypeScript that Node runs directly (type stripping, no npm, no build step), with tests; the workspace writes `plan-path` and never overwrites a project's `.gitignore`; the prompt templates are the project's own; allowed-tools has no plugin-cache entries; the planner's "REQUIRED SUB-SKILL" line is gone; README and quickstart no longer list the plugin.

The existing `docs/superpowers/` and `.superpowers/sdd/` paths stay as they are (F40).
~~~

#### Study §1a (who reads what the scripts write)
~~~text
| [sp] scripts/sdd-workspace | creates <repo>/.superpowers/sdd/<plan-stem>/, writes the plan-path marker, writes a create-only .gitignore (*) | its plan-path feeds a HARD check: core/backlog-write.mjs:244-247 ledger … rebuild returns "no <dir>/plan-path" without it; step-resume.mjs:62, close-measures.mjs:236 and backlog-view/snapshot.mjs:73 read it too |
| [sp] scripts/task-brief | extracts ### Task N text into task-<N>-brief.md | the implementer reads the brief (implementer.md:16) |
| [sp] scripts/review-package | git log/diff --stat/diff -U10 BASE..HEAD into review-<b7>..<h7>.diff |
| [sp] scripts/sdd-repo | git rev-parse --show-toplevel with error text | called by the other three |
| [sp] implementer-prompt.md 154, task-reviewer-prompt.md 209, re-review-prompt.md 116 | spawn prompt templates; /step already overrides parts (SKILL.md:400) |
| agents/planner.md:50 | every plan carries "For agentic workers: REQUIRED SUB-SKILL: …" | TEXT ONLY: no rule in core/ checks it |
~~~
Study §3: upstream licence "MIT License, Copyright (c) 2025 Jesse Vincent". Templates: "own short templates in skills/step/ … at about 150–250 lines; rewriting beats vendoring because the overrides already disagree with upstream".

#### Upstream sources
The originals are readable on this machine at `~/.claude/plugins/cache/claude-plugins-official/superpowers/7.0.2/skills/subagent-driven-development/` (`scripts/sdd-workspace`, `scripts/sdd-repo`, `scripts/task-brief`, `scripts/review-package`, `implementer-prompt.md`, `task-reviewer-prompt.md`, `re-review-prompt.md`). The behaviour the port keeps:

sdd-repo:
~~~bash
# Usage: sdd-repo [--with-commit]
if root=$(git rev-parse --show-toplevel 2>/dev/null); then
  if [ "$with_commit" = false ] || git -C "$root" rev-parse --verify --quiet HEAD >/dev/null; then
    printf '%s\n' "$root"; exit 0
  fi
  said=$(git -C "$root" rev-parse --verify HEAD 2>&1 >/dev/null) || true
else
  said=$(git rev-parse --show-toplevel 2>&1 >/dev/null) || true
fi
echo "SDD scripts must run from inside the git working tree you're executing in, with at least one commit (current directory: $PWD). If this is a new project, run 'git init' and make a first commit, then rerun." >&2
echo "git said: ${said%%$'\n'*}" >&2
exit 2
~~~

sdd-workspace (comments trimmed):
~~~bash
# Usage: sdd-workspace [-C DIR] PLAN_FILE
if [ "${1:-}" = "-C" ]; then
  [ -d "${2:-}" ] || { echo "bad -C directory: ${2:-}" >&2; exit 2; }
  cd "$2"; shift 2
fi
[ $# -ne 1 ] && { echo "usage: sdd-workspace [-C DIR] PLAN_FILE" >&2; exit 2; }
plan=$1
[ -f "$plan" ] || { echo "no such plan file: $plan" >&2; exit 2; }
slug=$(basename "$plan" .md)   # empty, "." or ".." -> "cannot derive a workspace name from: $plan", exit 2
root=<physical path of sdd-repo's toplevel>
base="$root/.superpowers/sdd"
plan_abs=<physical dir of plan>/<basename>
case "$plan_abs" in "$root"/*) plan_id=${plan_abs#"$root"/} ;; *) plan_id=$plan_abs ;; esac
owns() {   # existing marker must equal plan_id; missing marker: mkdir -p, write plan_id + "\n", own it
  if [ -e "$1/plan-path" ]; then [ "$(cat "$1/plan-path")" = "$plan_id" ]
  else mkdir -p "$1"; printf '%s\n' "$plan_id" > "$1/plan-path"; fi
}
dir="$base/$slug"
if ! owns "$dir"; then
  parent=$(basename "$plan_dir"); dir="$base/$slug-$parent"
  if ! owns "$dir"; then n=2; while ! owns "$base/$slug-$parent-$n"; do n=$((n+1)); done; dir="$base/$slug-$parent-$n"; fi
fi
# Create-only: a repo may commit its own .gitignore here; overwriting it would revert that on every run.
[ -e "$base/.gitignore" ] || printf '*\n' > "$base/.gitignore"
cd "$dir"; pwd     # prints the workspace's absolute path
~~~
(`cat` strips the trailing newline, so the comparison is on the marker with trailing newline removed.)

task-brief:
~~~text
Usage: task-brief [-C DIR] PLAN_FILE TASK_NUMBER [OUTFILE]
Default OUTFILE: <sdd-workspace of PLAN>/task-<N>-brief.md
Exit 2: usage, bad -C, no such plan file. Exit 3: "task <N> not found in <plan> (no heading matching 'Task <N>')" and no file left.
Success prints: "wrote <out>: <line count> lines". The brief is the task's heading line through the line before the next task/section boundary.
~~~

review-package:
~~~bash
# Usage: review-package [-C DIR] PLAN_FILE BASE HEAD [OUTFILE]
repo=$(sdd-repo --with-commit)
git rev-parse --verify --quiet "$base" || { echo "bad BASE: $base" >&2; exit 2; }   # same for HEAD
git merge-base --is-ancestor "$base" "$head" || { echo "HEAD is not a descendant of BASE: ${base}..${head}" >&2; exit 3; }
[ "$(git rev-list --count "${base}..${head}")" -gt 0 ] || { echo "empty commit range: ${base}..${head}" >&2; exit 3; }
out=${4:-<workspace>/review-<short base>..<short head>.diff}
{ echo "# Review package: ${base}..${head}"; echo; echo "## Commits"; git log --oneline "${base}..${head}"; echo
  echo "## Files changed"; git diff --stat "${base}..${head}"; echo
  echo "## Diff"; git diff -U10 "${base}..${head}"; } > "$out"
echo "wrote ${out}: ${commits} commit(s), <bytes> bytes"
~~~

#### `.claude/core/lib/plan-rules.mjs` planTasks (import, do not edit)
~~~js
export function planTasks(text) {
  const tasks = []
  let current = null
  for (const { text: t, line } of outsideFences(text)) {
    if (!isSectionBoundary(t)) continue
    const m = /^### Task (\d+):\s*(.*?)\s*$/.exec(t)
    if (current) current.end = line
    current = m ? { n: Number(m[1]), title: m[2], line, end: 0 } : null
    if (current) tasks.push(current)
  }
  if (current) current.end = String(text).split(/\r?\n/).length + 1
  return tasks
}
~~~
Check whether `line` is 1-based before slicing (`end` for the last task is line count + 1, which says it is).

#### `.claude/skills/step/SKILL.md` today
Line 5 (allowed-tools) ends with: `…, Bash(git merge --abort), Bash(ls -d ~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts), Bash(~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts/*)`. Other entries use the form `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/<tool>.mjs *)`.

Section 4, lines 325–333:
~~~text
## 4. Tasks

Load `superpowers:subagent-driven-development` and follow its substance for the
per-task mechanics (ledger, briefs, review packages, fix loop), with these
overrides: this skill's sequencing and caps win; the agents spawned are the
project's `implementer` and `reviewer`, with that skill's prompt templates as
the prompt. Its scripts `sdd-workspace`, `task-brief` and `review-package` are in
`ls -d ~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts | sort -V | tail -1`.
Run them with `-C <worktree>`. For a lane, ...
~~~
Line 348: `1. \`task-brief <plan> <N>\`; spawn \`implementer\` with the plan path, …`. Line 511: `1. \`review-package <plan> <branch base> HEAD\`, then spawn \`reviewer\` …`. Line 399–400: "For this project's `reviewer` this overrides the re-review template's "Do not re-run the suite" whenever the reviewer runs the check (it re-runs the suite)."

#### `.claude/agents/planner.md` line 50
~~~text
- the title `# <Name> Implementation Plan`, then the line "For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans";
~~~

#### README.md line 48 and docs/quickstart.md lines 13–15
~~~text
- **Prerequisites for `/step`**: Claude Code, signed in; the superpowers plugin (`/step` runs its subagent-driven-development scripts); and the codebase-memory MCP server (`/step` stops when the project is not indexed). Node.js and git are needed for the tools.
~~~
~~~text
- **The superpowers plugin** installed in Claude Code. `/step` runs its
  subagent-driven-development scripts, which it looks for under
  `~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts`.
~~~
The quickstart's Node line: "**Node.js**, a current release (built on v24). The tools and the toy's tests use built-ins only; no `npm install`." `toy-example.test.mjs` runs the quickstart's shell block; do not edit the block.

### Task 1: Repository and workspace scripts

**Files:**
- Create: `.claude/tools/sdd/repo.ts`
- Create: `.claude/tools/sdd/workspace.ts`
- Test: `.claude/tools/tests/sdd-workspace.test.mjs`

**Interfaces:**
- Consumes: `git` on PATH.
- Produces: `repo.ts` exports `repoRoot(cwd: string, withCommit: boolean): string` (throws an error carrying the upstream two-line message and exit code 2). `workspace.ts` exports `workspaceFor(cwd: string, plan: string): string` and runs as a CLI `node .claude/tools/sdd/workspace.ts [-C DIR] PLAN_FILE` (prints the absolute workspace path) only when it is the entry module (compare `import.meta.filename` with `process.argv[1]` resolved). Shared `-C` parsing may live in `repo.ts` as an exported helper.

- [ ] **Step 1: Write failing tests** in `sdd-workspace.test.mjs`, each in a fresh `git init` temp dir (removed in `after`): prints `<root>/.superpowers/sdd/<slug>` and writes `plan-path` holding the repo-relative path plus newline; a plan outside the repo gets an absolute marker; a second plan with the same basename in another directory gets `<slug>-<parent>`, a third `<slug>-<parent>-2`; a marker-less existing directory is adopted; `.gitignore` is `*\n` when absent and an existing `.gitignore` with other content is left byte-identical; `-C <dir>` works from another cwd; usage error, bad `-C`, missing plan and a non-repo cwd exit 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-workspace.test.mjs` and see it fail.
- [ ] **Step 3: Implement** `repo.ts` and `workspace.ts` with `execFileSync('git', …)`, `fs.realpathSync` for physical paths, no casts, no `any`.
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own sdd workspace and repo scripts in TypeScript`

### Task 2: Task-brief script

**Files:**
- Create: `.claude/tools/sdd/task-brief.ts`
- Test: `.claude/tools/tests/sdd-task-brief.test.mjs`

**Interfaces:**
- Consumes: `workspaceFor` and `-C` parsing from Task 1; `planTasks` from `.claude/core/lib/plan-rules.mjs`.
- Produces: `node .claude/tools/sdd/task-brief.ts [-C DIR] PLAN_FILE TASK_NUMBER [OUTFILE]`; default out `<workspace>/task-<N>-brief.md`; prints `wrote <out>: <n> lines`.

- [ ] **Step 1: Write failing tests**: a three-task plan yields task 2's text exactly (heading through the line before `### Task 3`), a `#### ` sub-heading stays inside, a `### Task 9:` inside a `~~~` fence is not a boundary, the last task runs to end of file (or the next `## `/`### ` section), `Task 1` never matches `Task 10`; explicit OUTFILE is honoured; missing task exits 3 with the upstream message and leaves no file; usage and missing plan exit 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-task-brief.test.mjs` and see it fail.
- [ ] **Step 3: Implement** with `planTasks`; validate TASK_NUMBER as a positive integer (otherwise exit 2).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own task-brief script in TypeScript`

### Task 3: Review-package script

**Files:**
- Create: `.claude/tools/sdd/review-package.ts`
- Test: `.claude/tools/tests/sdd-review-package.test.mjs`

**Interfaces:**
- Consumes: `repoRoot(cwd, true)`, `workspaceFor`, `-C` parsing from Task 1.
- Produces: `node .claude/tools/sdd/review-package.ts [-C DIR] PLAN_FILE BASE HEAD [OUTFILE]`; default out `<workspace>/review-<short base>..<short head>.diff`; prints `wrote <out>: <k> commit(s), <bytes> bytes`.

- [ ] **Step 1: Write failing tests**: a two-commit range writes the four sections in order (`# Review package: B..H`, `## Commits` with both subjects, `## Files changed`, `## Diff` with `-U10` context) to the default name; bad BASE exits 2; HEAD not descending from BASE exits 3; empty range (BASE = HEAD) exits 3; a repo with no commit exits 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-review-package.test.mjs` and see it fail.
- [ ] **Step 3: Implement** with `execFileSync('git', ['-C', repo, …])` (never a shell string).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own review-package script in TypeScript`

### Task 4: The project's own prompt templates

**Files:**
- Create: `.claude/skills/step/templates/implementer.md`
- Create: `.claude/skills/step/templates/task-review.md`
- Create: `.claude/skills/step/templates/re-review.md`

**Interfaces:**
- Consumes: the upstream `implementer-prompt.md`, `task-reviewer-prompt.md`, `re-review-prompt.md` (read for substance), `.claude/agents/implementer.md` and `reviewer.md` (which already carry the role rules).
- Produces: three short spawn-prompt templates with `<placeholders>` the orchestrator fills (plan path, task number, brief path, ledger dir, digest, review package path, range, marker path). They hold only what the agent files do not: the per-spawn inputs and the return contract pointer. The re-review template says the reviewer runs the check as `reviewer.md` **The check.** says (no "do not re-run the suite").

- [ ] **Step 1: Write the three templates**, rewritten in this project's words (see Owner decisions on the MIT notice); no word from the DENY pattern.
- [ ] **Step 2: Run the full check** (`shipped-generic.test.mjs` scans them).
- [ ] **Step 3: Commit** — `feat(F39): own spawn prompt templates for /step`

### Task 5: Point /step and the planner at the project's scripts

**Files:**
- Modify: `.claude/skills/step/SKILL.md`
- Modify: `.claude/agents/planner.md`
- Test: `.claude/tools/tests/step-own-scripts-text.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–4 paths.
- Produces: allowed-tools without the two `~/.claude/plugins/cache/…` entries and with `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/workspace.ts *)`, `…/task-brief.ts *)`, `…/review-package.ts *)`; section 4's opening names those scripts and the templates in `.claude/skills/step/templates/`, keeps "Run them with `-C <worktree>`" and the per-task mechanics (ledger, briefs, review packages, fix loop) as this skill's own, and loads no plugin skill; the line-400 sentence refers to the project's re-review template; planner.md's Plan format bullet drops the "For agentic workers: REQUIRED SUB-SKILL" line (the title line alone).

- [ ] **Step 1: Write failing test** `step-own-scripts-text.test.mjs`: SKILL.md and planner.md contain no `plugins/cache`, no `superpowers:` and no `REQUIRED SUB-SKILL`; allowed-tools names the three `.claude/tools/sdd/*.ts` entries; section 4 names `.claude/tools/sdd/` and `.claude/skills/step/templates/`; every `.claude/tools/sdd/*.ts` and template path the skill names exists.
- [ ] **Step 2: Run it** and see it fail.
- [ ] **Step 3: Edit** SKILL.md (line 5, lines 327–332, line 400) and planner.md line 50, keeping "1. `task-brief" and "1. `review-package" openings (commands may be written as `task-brief` with the mapping to `node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/task-brief.ts -C <worktree>` stated once in section 4).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): /step and planner use the project's own scripts`

### Task 6: README and quickstart drop the plugin

**Files:**
- Modify: `README.md`
- Modify: `docs/quickstart.md`
- Test: `.claude/tools/tests/step-own-scripts-text.test.mjs`

**Apart:** user-facing docs, judged on wording for strangers, apart from the pipeline-text change of Task 5.

**Interfaces:**
- Consumes: Task 5's test file.
- Produces: README's `/step` prerequisites line without the plugin; the quickstart's Prerequisites list without the plugin bullet; both say Node runs the `.ts` scripts directly, which needs a release with type stripping on by default (22.18 or later; built on v24). The quickstart's shell block is unchanged.

- [ ] **Step 1: Add a failing test case**: README.md and docs/quickstart.md contain no `superpowers plugin` and no `plugins/cache`.
- [ ] **Step 2: Run it** and see it fail.
- [ ] **Step 3: Edit** the two prose passages quoted in Context.
- [ ] **Step 4: Run the test**, then the full check (`readme.test.mjs` and `toy-example.test.mjs` must pass).
- [ ] **Step 5: Commit** — `docs(F39): README and quickstart no longer need the superpowers plugin`
