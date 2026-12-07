# Configurable Artifact Paths Implementation Plan

**Goal:** One project file, `.claude/paths.json`, sets the plans, specs and ledger directories (defaults `docs/superpowers/plans`, `docs/superpowers/specs`, `.superpowers/sdd`); every reader in core, tools, the write-scope hook, preflight and install's printed lines uses it; this repo gets no new check or preflight findings; a toy run with other paths passes. No existing file moves.
**Architecture:** One core reader `.claude/core/lib/artifact-paths.mjs` (`artifactPaths(root)` → `{ plans, specs, ledger }`, repo-relative, no trailing slash, defaults when the file or a key is absent, an error for an absolute path or a `..` segment). The file is a project file: it is not in `.claude/framework.json`, so install never writes or removes it. Core and tool readers take the roots from it (functions that had a hard-coded root get it as a parameter with today's value as default). The write-scope hook accepts the tokens `@plans`, `@specs`, `@ledger` besides literal directories and resolves them through the reader; agents' frontmatter uses the tokens. Agent and skill text names the directories by role ("the plans directory") with the config key, so preflight's backticked-path rule does not demand today's default in a project that set others.
**Tech Stack:** Node built-ins (ES modules), `node:test`, bash (the hook), TypeScript by type stripping (`.claude/tools/sdd/workspace.ts`), Markdown.
**Spec:** docs/studies/2026-12-07-harness-portability/study.md §1, §2
**Backlog item:** F40 (F37 › F40)

## Owner decisions
- 2026-12-07 — owner — keep `docs/superpowers/` and `.superpowers/sdd/` as the default (item Decisions, study question 3); no existing file moves (F5).
- 2026-12-07 — ruling (planner) — the file is `.claude/paths.json`, JSON `{ "plans": "...", "specs": "...", "ledger": "..." }`, every key optional. JSON because core already reads JSON with built-ins only. Cost if wrong: a rename of one file and one constant.
- 2026-12-07 — ruling (planner) — the hook reads the config through tokens (`@plans`, `@ledger`) rather than agents carrying literal paths, because agent files are shipped and `install sync` would overwrite a project's edit. A literal argument still works as before.
- 2026-12-07 — ruling (planner) — `.claude/rules/spec-rules.md` keeps its `paths:` glob `docs/superpowers/specs/**` (Claude Code reads it literally and the file is shipped); preflight's `ruleFindings` reads a glob under the default specs directory as satisfied when the configured specs directory exists. A project with other specs paths loses the rule's auto-load only; recorded as a known limit in README. Cost if wrong: one more config-driven rewrite later.
- 2026-12-07 — ruling (planner) — comments that cite old plans by path (`core/lib/{backlog-parse,deferred-records,plan-rules,split-rules}.mjs` heads, `orchestrator-measures.mjs`) and test fixtures stay: they are history, not readers.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-configurable-artifact-paths.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- `node .claude/tools/preflight.mjs --quiet` stays outside the full check (it fails on `main`, F39-D2), but Task 5 compares its findings on this repo before and after: no new finding.
- Defaults are exactly `docs/superpowers/plans`, `docs/superpowers/specs`, `.superpowers/sdd`. With no `.claude/paths.json`, every behaviour on this repo is unchanged: no existing test assertion changes its expected value.
- No file under `docs/superpowers/` or `.superpowers/sdd/` moves; no item record is edited.
- The shipped set stays generic (`shipped-generic.test.mjs`); `.claude/paths.json` is not added to `.claude/framework.json`, and this repo does not create one.
- No type casts or `any` in `.ts` files. Core (`.claude/core/`) imports nothing from `.claude/tools/`.

## Review Focus
- A reader still hard-coding a root: after Task 6, `git grep -n -e 'superpowers/sdd' -e "'.superpowers', 'sdd'" -e 'superpowers/plans' -e 'superpowers/specs' -- .claude ':!.claude/backlog' ':!*/tests/*'` may list only the defaults in `artifact-paths.mjs`, the spec-rules glob, comments citing old plans, and text that names the default as default.
- The hook: a token resolving to nothing, a config with `..` or an absolute path, and a token in a task worktree must each be tested; the hook must still never fail a session (exit 0 on any error).
- check-record's `inScope` must exclude the configured ledger, not only the default: a moved ledger left in scope changes every key.
- Tests that pass with the reader ignored: each reader test sets a non-default root and asserts the non-default path is used.

## Deferred records
- F23-D1 — left — deferred-backfill's lib path expansion is separate; this step changes only its ledger root
- F24-D1 — left — unit-pane world prefixes, unrelated; routes.mjs changes only its ledger root
- F24-D2 — left — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — the guarded-scope requirement and `.claude/tools/tests` dir stay; this step only makes the plans/specs requirement follow the config
- F34-D2 — left — study-refs.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup, unrelated
- F39-D1 — left — a history finding about red runs in F39; nothing to build
- F39-D2 — left — preflight's false findings on main are a separate defect; Task 5 adds none
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context

#### Item F40 Scope
~~~text
Done when: one project file sets the plans, specs and ledger directories, defaulting to `docs/superpowers/plans`, `docs/superpowers/specs` and `.superpowers/sdd`; every reader (core, tools, hooks, preflight, install's printed lines) uses it; this repo gets no new check or preflight findings; a toy run with other paths passes. No existing file moves (F5).
~~~

#### Study §1b (the readers) and §2 option (i)
~~~text
| docs/superpowers/plans/ | agents/planner.md 26 (guard args), 29, 49, 112; skills/step/SKILL.md:131 (finds the plan by directory); tools/install.mjs:14 (printed guard line); tools/lib/task-commits.mjs:6 (EXCL regex); comments in core/lib/{...}.mjs | guard args: HARD; planner text: HARD←TEXT (preflight); SKILL.md:131 and task-commits: behaviour; install line: TEXT; comments: TEXT |
| docs/superpowers/specs/ | rules/spec-rules.md:3 (paths: glob) | HARD←TEXT (preflight ruleFindings: the glob's directory must exist) |
| .superpowers/sdd/ | agents: planner (guard, 118), reviewer (guard 24, 27, 43), implementer 16; SKILL.md 167-202, 595; core/lib/split-rules.mjs:353 (previousCopyPath); core/backlog-check.mjs:80 (history lookup, soft); tools/lib/check-record.mjs:10 (inScope: the key hashes the worktree minus this directory); tools/context-pack.mjs 68, 91; tools/deferred-backfill.mjs and its lib; tools/backlog-view/{routes,snapshot}.mjs; tools/lib/view-paths.mjs:13 (servable roots); hooks/guard-write-scope.sh:11 (comment) | guard args: HARD; check-record: HARD; the rest: soft readers or TEXT |
(i) Configurable roots, today's default (plansDir, specsDir, ledgerDir in one project file read by core and adapter) — changes the readers that hard-code the root; breaks nothing: old records keep literal paths, which still exist; one config reader (about 40 lines) plus about 15 call sites.
~~~
HARD←TEXT: preflight's `missingPaths` requires every backticked repo path in an agent, skill or rule file whose first segment exists; `ruleFindings` requires a rule glob's directory.

#### Current hard-coded sites (worktree, at plan time)
~~~text
.claude/tools/lib/check-record.mjs:10   const SDD = '.superpowers/sdd'
.claude/tools/lib/check-record.mjs:19   export function inScope(path) { const p = str(path); return p !== '' && p !== SDD && !p.startsWith(SDD + '/') }
.claude/tools/lib/task-commits.mjs:6    export const EXCL = [/^\.superpowers\//, /^docs\/superpowers\/plans\//, /(^|\/)backlog\/index[^/]*$/]
.claude/tools/lib/view-paths.mjs:13     export const ALLOWED_TOP = ['.claude/backlog/', 'docs/', 'bench/', '.superpowers/', 'prompts/', 'scripts/']
.claude/tools/context-pack.mjs:15       '  --out   where the pack is written; default <root>/.superpowers/sdd/context-packs/<id>.md',
.claude/tools/context-pack.mjs:68       const ledger = plan === '' ? null : join(root, '.superpowers', 'sdd', basename(plan).replace(/\.md$/, ''), 'progress.md')
.claude/tools/context-pack.mjs:91       const out = p.opts.out ?? join(root, '.superpowers', 'sdd', 'context-packs', id + '.md')
.claude/core/backlog-check.mjs:80       readFileSync(join(dir, '.superpowers', 'sdd', stem, 'progress.md'), 'utf8')   (inside historyLookup(root), per worktree dir)
.claude/core/lib/split-rules.mjs:347    export function previousCopyPath(proposalPath, version) { ... return '.superpowers/sdd/' + base + '/split-v' + (version - 1) + '.md' }  (only caller: tools/backlog-view/snapshot.mjs:173)
.claude/tools/lib/deferred-backfill.mjs:149   const path = `.superpowers/sdd/${dir}/progress.md`
.claude/tools/backlog-view/routes.mjs:94,117,355,419,472   `.superpowers/sdd/${dir}/...`
.claude/tools/backlog-view/snapshot.mjs:73,153   `.superpowers/sdd/${e.name}/plan-path`, `.superpowers/sdd/${progress}/progress.md`
.claude/tools/sdd/workspace.ts:16       const base = join(root, '.superpowers', 'sdd')
.claude/tools/install.mjs:14            "    command: bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh\" docs/superpowers/plans .superpowers/sdd",
.claude/agents/planner.md:26            command: bash "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh" docs/superpowers/plans .superpowers/sdd
.claude/agents/planner.md:29,49,112,118; reviewer.md:24 (guard .superpowers/sdd), 27, 43; implementer.md:16
.claude/skills/step/SKILL.md:131 (finds the plan in docs/superpowers/plans/), 167-202 (.superpowers/sdd/context-packs/<id>.md, split-v<N>.md), 597
.claude/rules/spec-rules.md:3           - "docs/superpowers/specs/**"
~~~

#### Hook (`.claude/hooks/guard-write-scope.sh`), the parts the change touches
~~~bash
HERE="${BASH_SOURCE[0]%/*}"
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." 2>/dev/null && pwd)}"
[[ $# -eq 0 ]] && exit 0
command -v node >/dev/null 2>&1 || exit 0
node -e '
  const { resolve, relative, isAbsolute, sep } = require("node:path")
  const [root, ...allowed] = process.argv.slice(1)
  ...
    const inside = (dir) =>
      within(resolve(root, dir)) || (wtName !== "" && within(resolve(root, ".worktrees", wtName, dir)))
    if (allowed.some(inside)) return
  ...
' "$ROOT" "$@" 2>/dev/null
exit 0
~~~
Pinned self: hooks run from the main checkout, so the token-aware hook and the token frontmatter land together at merge; in the worktree nothing runs them before then. The tokens resolve from `<ROOT>/.claude/paths.json` (main checkout), which also governs worktrees (the hook already maps the same relative dir into `.worktrees/<name>/`).

#### Preflight
`preflight-rules.mjs` `checkConfig({ files, exists, isExecutable })` runs `missingPaths` (backticked paths whose first segment exists) on agent, skill and rule files, and `ruleFindings` (each `paths:` glob's literal prefix must exist) on rule files. `preflight.mjs` builds the inputs from `--root`.

#### Workspace (`.claude/tools/sdd/workspace.ts`)
`workspaceFor(cwd, plan)`: `const root = realpathSync(repoRoot(cwd, false)); const base = join(root, '.superpowers', 'sdd')`; writes `plan-path`, create-only `.gitignore` in `base`.

#### Toy test
`.claude/tools/tests/toy-example.test.mjs` runs the one `sh` block of `docs/quickstart.md` line by line in bash against a copy of `examples/toy` (install init, backlog check, preflight, the toy's tests); `quickstartCommands(markdown)` is exported.

### Task 1: The artifact-paths reader

**Files:**
- Create: `.claude/core/lib/artifact-paths.mjs`
- Test: `.claude/core/tests/artifact-paths.test.mjs` (new)

**Interfaces:**
- Consumes: nothing.
- Produces: `DEFAULT_PATHS` (frozen `{ plans: 'docs/superpowers/plans', specs: 'docs/superpowers/specs', ledger: '.superpowers/sdd' }`), `CONFIG_FILE = '.claude/paths.json'`, `parseArtifactPaths(text)` → `{ ok: true, paths } | { ok: false, error }` (null text → defaults), `artifactPaths(root)` → paths (reads `<root>/.claude/paths.json`; throws an `Error` naming the file on invalid content).

- [ ] **Step 1: Tests first (red).** Absent file → defaults; `{}` → defaults; one key set → that key replaced, others default; trailing slash and `./` stripped; absolute path, `..` segment, empty string, non-string value, unknown key, malformed JSON → `ok: false` with the key named; `artifactPaths` on a temp dir with a file.
- [ ] **Step 2: Implement** with `node:fs` and `node:path` only. Run the tests: green.
- [ ] **Step 3: Full check** (Global Constraints).
- [ ] **Step 4: Commit** `feat(F40): artifact-paths reader with today's defaults`

### Task 2: Core readers take the ledger root

**Files:**
- Modify: `.claude/core/lib/split-rules.mjs` (`previousCopyPath(proposalPath, version, ledger = DEFAULT_PATHS.ledger)`), `.claude/core/backlog-check.mjs` (`historyLookup` reads each worktree dir's `artifactPaths(dir).ledger`, falling back to the default on a config error, as its other failures do)
- Test: `.claude/core/tests/split-rules.test.mjs`, `.claude/core/tests/backlog-check-history-paths.test.mjs` (new)

**Interfaces:**
- Consumes: Task 1 `DEFAULT_PATHS`, `artifactPaths`.
- Produces: `previousCopyPath` with an optional third parameter; `--summary` history found under a configured ledger.

- [ ] **Step 1: Tests first (red).** `previousCopyPath('x/p-split.md', 3, 'led')` → `'led/p/split-v2.md'`; existing assertions unchanged. History test: a temp main checkout with `.worktrees/F1-x/` holding an item with `plan:`, `.claude/paths.json` `{ "ledger": "ledgers" }` and `ledgers/<stem>/progress.md` with a history line; `backlog-check --summary` shows it.
- [ ] **Step 2: Implement.** Run the tests: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): core readers use the configured ledger`

### Task 3: Tool readers use the configured paths

**Files:**
- Modify: `.claude/tools/lib/check-record.mjs` (`inScope(path, ledger = DEFAULT_PATHS.ledger)`; its callers pass `artifactPaths(root).ledger`), `.claude/tools/check-record.mjs`, `.claude/tools/lib/task-commits.mjs` (`excludes(paths)` builds the regexes from plans and ledger's first segment; `EXCL` stays as `excludes(DEFAULT_PATHS)`), `.claude/tools/lib/view-paths.mjs` (`allowedTop(paths)` adds the configured roots' top segments to today's list; `ALLOWED_TOP` unchanged), `.claude/tools/context-pack.mjs`, `.claude/tools/lib/deferred-backfill.mjs`, `.claude/tools/deferred-backfill.mjs`, `.claude/tools/backlog-view/routes.mjs`, `.claude/tools/backlog-view/snapshot.mjs`, `.claude/tools/sdd/workspace.ts`, and any caller of `EXCL`/`ALLOWED_TOP` that has a root
- Test: `.claude/tools/tests/artifact-paths-tools.test.mjs` (new)

**Interfaces:**
- Consumes: Task 1 `artifactPaths`, `DEFAULT_PATHS`; Task 2 `previousCopyPath(..., ledger)`.
- Produces: every tool reader resolves the ledger (and plans, where it reads plans) from the root it already has; the backlog-view snapshot carries `paths` per root.

- [ ] **Step 1: Tests first (red).** In one test file, each against a temp repo with `.claude/paths.json` `{ "plans": "work/plans", "ledger": "work/ledgers" }`: `inScope('work/ledgers/x/a.md', 'work/ledgers')` false and `'.superpowers/sdd/x'` true; `excludes` drops `work/plans/p.md`; `allowedTop` includes `work/`; `context-pack.mjs --item` writes `work/ledgers/context-packs/<id>.md` and reads a sibling's `work/ledgers/<stem>/progress.md`; `workspace.ts` creates `work/ledgers/<stem>/plan-path`; the deferred-backfill lib names `work/ledgers/<dir>/progress.md`; the backlog-view snapshot finds a ledger by `plan-path` under `work/ledgers`.
- [ ] **Step 2: Implement.** Existing tests keep their expected values. Run all tool tests: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): tool readers use the configured paths`

### Task 4: The write-scope hook resolves path tokens; install prints them

**Files:**
- Modify: `.claude/hooks/guard-write-scope.sh` (an argument `@plans`, `@specs` or `@ledger` resolves through `.claude/core/lib/artifact-paths.mjs` under `$ROOT`; a config error falls back to defaults; header comment shows the token form), `.claude/tools/install.mjs` (the printed example line becomes `guard-write-scope.sh" @plans @ledger` and one line says the tokens read `.claude/paths.json`)
- Test: `.claude/tools/tests/guard-write-scope.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: Task 1 `artifactPaths`.
- Produces: the token form agents use in Task 6.

- [ ] **Step 1: Tests first (red).** Hook with `@ledger`: default config allows `.superpowers/sdd/x.md`, denies `src/a`; with `{ "ledger": "led" }` allows `led/x.md` and `.worktrees/F1-x/led/x.md`, denies `.superpowers/sdd/x.md`; a malformed config behaves as defaults; literal args unchanged; exit 0 in all. Install: the printed text contains `@plans @ledger` and `.claude/paths.json`.
- [ ] **Step 2: Implement.** Run both test files: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): write-scope hook resolves @plans/@specs/@ledger; install prints the token form`

### Task 5: Preflight follows the configured paths

**Files:**
- Modify: `.claude/tools/lib/preflight-rules.mjs` (`checkConfig` takes `paths`; `missingPaths` skips a backticked path under a default root when that root is configured elsewhere and the configured one exists; `ruleFindings` maps a glob under the default specs root onto the configured one), `.claude/tools/preflight.mjs` (passes `artifactPaths(root)`)
- Test: `.claude/tools/tests/preflight.test.mjs`

**Interfaces:**
- Consumes: Task 1 `artifactPaths`.
- Produces: no preflight finding for default-path text in a project that configured other existing directories.

- [ ] **Step 1: Record the baseline.** Run `node .claude/tools/preflight.mjs --exit-zero` on the worktree and save its findings in the task report.
- [ ] **Step 2: Tests first (red).** With `paths` set to `{ plans: 'w/plans', specs: 'w/specs', ledger: 'w/led' }` and those dirs existing but not the defaults: an agent naming `docs/superpowers/plans/` and a rule with `paths: ["docs/superpowers/specs/**"]` give no finding; with `paths` omitted, the existing findings are unchanged.
- [ ] **Step 3: Implement.** Run the test: green. Re-run preflight on the worktree: the same findings as Step 1, none new.
- [ ] **Step 4: Full check.**
- [ ] **Step 5: Commit** `feat(F40): preflight follows the configured artifact paths`

### Task 6: Agents, skill and docs name the directories by role

**Files:**
- Modify: `.claude/agents/planner.md` (guard args `@plans @ledger`; lines 29, 49, 112, 118 say "the plans directory" / "the ledger directory" with "(`.claude/paths.json` keys `plans`, `ledger`; default docs/superpowers/plans, .superpowers/sdd)" once), `.claude/agents/reviewer.md` (guard `@ledger`; 27, 43), `.claude/agents/implementer.md` (16), `.claude/skills/step/SKILL.md` (131, 167-202, 597: same wording; the plan lookup reads the plans directory from `.claude/paths.json`), `README.md` and `CLAUDE.md` (one line on `.claude/paths.json`; README "Known limits": spec-rules auto-load uses the default specs glob)
- Test: `.claude/tools/tests/artifact-paths-text.test.mjs` (new)

**Interfaces:**
- Consumes: Task 4 tokens; Task 5 preflight.
- Produces: shipped text that holds for any configured paths.

- [ ] **Step 1: Tests first (red).** The planner's and reviewer's frontmatter guard commands use `@plans`/`@ledger` and no literal default root; no shipped agent or skill file has a backticked `docs/superpowers/plans`, `docs/superpowers/specs` or `.superpowers/sdd` path; the text names `.claude/paths.json`.
- [ ] **Step 2: Rewrite the text.** Keep the opening words the existing `step-*-text.test.mjs` tests cut sections by. Run the tool tests: green.
- [ ] **Step 3: Full check**, and the Review Focus `git grep`; paste its output into the task report.
- [ ] **Step 4: Commit** `docs(F40): agents and /step name the artifact directories by role`

### Task 7: A toy run with other paths

**Files:**
- Modify: `.claude/tools/tests/toy-example.test.mjs` (a second test)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Interfaces:**
- Consumes: Tasks 1-6.
- Produces: the end-to-end proof of the item's last clause.

- [ ] **Step 1: Write the test.** Copy `examples/toy` to a temp dir, run the quickstart commands as the first test does up to the install line, then before the checks write `.claude/paths.json` `{ "plans": "work/plans", "specs": "work/specs", "ledger": "work/ledgers" }`, create those directories (moving the toy's `docs/superpowers/*` contents there and removing `docs/superpowers`), then run the remaining lines (backlog check, preflight, the toy's tests): each exits 0. Also run `node .claude/tools/sdd/workspace.ts work/plans/<a plan>.md` in it and assert the directory is under `work/ledgers`, and the hook with `@ledger` allowing `work/ledgers/x.md`.
- [ ] **Step 2: Run it: green.** If a line fails, the fix belongs to the task that owns that reader; report it rather than patching here.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `test(F40): the toy passes with non-default artifact paths`
