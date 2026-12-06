# Core Tests Standalone Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `node --test '.claude/tools/tests/*.test.mjs'` passes in agent-pipeline (the item's Done when), each test that read agent-world data given a fixture under `.claude/tools/tests/fixtures/` or dropped with a reason written next to where it was, and the one pre-existing non-data failure (`backlog-view-unit.test.mjs` '--pane golden', stale goldens) fixed by regenerating its goldens.
**Architecture:** Test-only change. Seven test files read files that stayed in agent-world (`.superpowers/sdd/` ledgers, `docs/superpowers/plans/`, backlog item S35). Each read is redirected to a committed fixture copied from agent-world at tag `framework-extraction-point`, or the test is removed with a one-line `// Dropped (F2): <reason>` comment where it stood. No tool code under `.claude/tools/*.mjs` or `.claude/tools/lib/` changes.
**Tech Stack:** Node `node:test`, plain ESM.
**Spec:** docs/research-plan.md
**Backlog item:** F2 (F1 › F2)

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit (plan rev 2), fast parts first, run from the worktree root in bash; it must exit 0. It is the whole suite minus the test files a later task still owns, so the exclusion list shrinks each task and is empty at Task 4. Implementer, reviewer and orchestrator run the exact command named for the task:
  - Task 1: `node .claude/tools/backlog-check.mjs --check && node --test $(ls .claude/tools/tests/*.test.mjs | grep -v -e /ledger-measures.test.mjs -e /ledger-rebuild-real.test.mjs -e /rule-scope.test.mjs -e /rules-compat.test.mjs -e /step-close-measures-text.test.mjs -e /backlog-view-unit.test.mjs)`
  - Task 2: `node .claude/tools/backlog-check.mjs --check && node --test $(ls .claude/tools/tests/*.test.mjs | grep -v -e /rule-scope.test.mjs -e /rules-compat.test.mjs -e /step-close-measures-text.test.mjs -e /backlog-view-unit.test.mjs)`
  - Task 3: `node .claude/tools/backlog-check.mjs --check && node --test $(ls .claude/tools/tests/*.test.mjs | grep -v -e /step-close-measures-text.test.mjs -e /backlog-view-unit.test.mjs)`
  - Task 4: `node .claude/tools/backlog-check.mjs --check && node --test '.claude/tools/tests/*.test.mjs'` (unrestricted)
  No file may newly fail: an excluded file is excluded only because a later task owns it, and no file is added to a list.
- Baseline (Task 1 report, 2026-12-06): 49 failing tests, not 50: 39 in fff-gate-proposal, 1 in ledger-measures, 5 in ledger-rebuild-real, 1 in rule-scope, 1 in rules-compat, a file-level failure in step-close-measures-text, and 1 in backlog-view-unit ('--pane golden'), which the first plan missed. rules-text.test.mjs does not fail and is out of the plan.
- Fixture source: `git -C /home/lestairon/projects/agent-world show framework-extraction-point:<path>` (agent-world sits at /home/lestairon/projects/agent-world; if not, ask, do not guess). Copy bytes unchanged; name the source path and tag in a comment in the test that reads it.
- Fixture or drop: fixture when the test checks pipeline behaviour (a parser, a gate, a ledger rebuild); drop when the test pins agent-world's own history or prose (a real ledger's line position, an S35 item's wording, "the real ledgers are not touched") that this repo does not carry. Never weaken an assertion to pass.
- Edit no file outside `.claude/tools/tests/`.
- Plan rev 2 (2026-12-06): full check per task, corrected baseline, backlog-view-unit goldens in Task 4. Task 1's built work (e6914e6) is unchanged.

## Review Focus
- Every dropped test has a reason comment; every fixture names its source and is read via a path inside `.claude/tools/tests/fixtures/`.
- No test still reads `.superpowers/sdd/`, `docs/superpowers/plans/<agent-world plan>` or `.claude/backlog/items/S*`.
- Assertions on fixtures are unchanged in strength (same expected numbers, same lines).

## Deferred records
- none

### Context
Item F2 Scope: "Done when: `node --test '.claude/tools/tests/*.test.mjs'` passes here, with each test that read agent-world data given a fixture or dropped with a reason." The research plan has no `#### Rules` block, so no rule trace. No open deferred records exist in `.claude/backlog/items/`.

What each file reads that is missing here (checked 2026-12-06: `.superpowers/` has no progress.md; `docs/superpowers/plans/` holds only .gitkeep; `.claude/backlog/items/S35-measure-pipeline-changes.md` does not exist; `docs/superpowers/specs/` holds 8 specs; `.claude/rules/spec-rules.md`, `.claude/agents/planner.md`, `.claude/agents/reviewer.md`, `.claude/skills/step/SKILL.md` exist):
- `fff-gate-proposal.test.mjs`: `const GATE = join(..., '.superpowers', 'sdd', '2026-11-26-settings-and-hooks', 'proposals', 'fff-bash-gate')`; every case spawns `bash GATE`. Last test: "the proposal is self-contained: no agent-world path or import".
- `ledger-rebuild-real.test.mjs`: `const S39 = '2026-11-28-model-routing-from-data'`, `const PRE_S40 = ['2026-11-27-unit-pane-and-page', '2026-11-25-deferred-records']`, `const sdd = (name) => '.superpowers/sdd/' + name`, `readReal(sdd(name) + '/plan-path')` and `writeFileSync(join(root, planPath), readReal(planPath))`; fixture dir `fixtures/ledger-rebuild/s39` exists already (plan-path, progress.md, task-1-review.md). Tests: "the S39 fixture rebuilds to S39's own lines" (compares to `readReal(sdd(S39) + '/progress.md')`), "...range line is refused", "step-resume on the fixture...", "real pre-S40 ledgers are refused unchanged", "the real ledgers are not touched".
- `ledger-measures.test.mjs`: test "step tokens: the two 2026-11-23 ledgers with prose between their rows are summed whole" reads `../../../.superpowers/sdd/${name}/progress.md` for `2026-11-23-backlog-view` (expects 1272562) and `2026-11-23-k3-shock-rerun` (expects 794096).
- `rules-compat.test.mjs`: globs `docs/superpowers/plans` (plans, `-split.md` proposals) and `docs/superpowers/specs`; "the globs find at least one plan, one proposal and one spec".
- `rule-scope.test.mjs`: `SPLIT = docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md`; "partCovers on the real pipeline split: S29 covers §6, S99 is no part".
- `rules-text.test.mjs`: passes in the Task 1 baseline; no task touches it.
- `step-close-measures-text.test.mjs` fails at file level (the top-level S35 read throws), so the whole file is red until Task 4.
- `backlog-view-unit.test.mjs` '--pane golden' (not agent-world data; also fails in agent-world main): `golden(name, r.stdout)` in `pane-golden.mjs` compares with `fixtures/pane-text/<name>` and rewrites the file when `PANE_TEXT_WRITE=1`. The goldens `server-S7.txt`, `server-S9-P1.txt` hold `summary\n  summary row hidden: acceptance re-run failed`, the output when the summary row is hidden. `lib/unit-pane.mjs` now has `export const SUMMARY_ROW = true` ("SUMMARY_ROW is the one switch, read only as the default of summaryOf's show option; show false gives hidden true"), so the pane prints did/found/differs/open/safe. The switch was turned on deliberately after the goldens were written; the goldens are stale, not the code. Other tests still pin the hidden notice with an explicit `show: false` (unit-pane-notice, unit-pane-rows, new-step-hidden.txt), so they are unaffected. Fix: regenerate the three server-*.txt goldens; no code change.
- `step-close-measures-text.test.mjs`: `readFileSync(here + '../../backlog/items/S35-measure-pipeline-changes.md')`; test "S35 Scope has exactly one Change under test line".

### Task 1: Fixture the fff search gate proposal
**Files:**
- Create: `.claude/tools/tests/fixtures/fff-bash-gate/fff-bash-gate`
- Modify: `.claude/tools/tests/fff-gate-proposal.test.mjs`
- Test: `.claude/tools/tests/fff-gate-proposal.test.mjs`

**Interfaces:**
- Consumes: agent-world `framework-extraction-point:.superpowers/sdd/2026-11-26-settings-and-hooks/proposals/fff-bash-gate`
- Produces: the fixture path as `GATE`

- [ ] **Step 1: Run the full suite; record every failing test name and file in the report.**
- [ ] **Step 2: Copy the gate script from agent-world unchanged into the fixture; point `GATE` at it; update the header comment to say it is a fixture of the S27 proposal.**
- [ ] **Step 3: `node --test .claude/tools/tests/fff-gate-proposal.test.mjs` passes, all cases. Run Task 1's full check from Global Constraints; it exits 0.**
- [ ] **Step 4: Commit: "F2: fixture the fff gate proposal for its tests"**

### Task 2: Ledger tests read fixtures, not real ledgers
**Files:**
- Create: `.claude/tools/tests/fixtures/ledger-measures/2026-11-23-backlog-view/progress.md`, `.claude/tools/tests/fixtures/ledger-measures/2026-11-23-k3-shock-rerun/progress.md`, and under `.claude/tools/tests/fixtures/ledger-rebuild/` the files the kept tests need (the S39 plan text named in `s39/plan-path`, and the S39 real progress.md if the line-position test is kept)
- Modify: `.claude/tools/tests/ledger-rebuild-real.test.mjs`, `.claude/tools/tests/ledger-measures.test.mjs`
- Test: `.claude/tools/tests/ledger-rebuild-real.test.mjs`, `.claude/tools/tests/ledger-measures.test.mjs`

**Interfaces:**
- Consumes: agent-world ledgers at `framework-extraction-point`
- Produces: none

- [ ] **Step 1: ledger-measures: copy the two 2026-11-23 progress.md files to fixtures; read them from there; expected totals unchanged.**
- [ ] **Step 2: ledger-rebuild-real: fixture the S39 plan and real progress.md so the three S39 tests run from `fixtures/ledger-rebuild/`; the scratch root copies this repo's `.claude/backlog` as before. Drop "real pre-S40 ledgers are refused unchanged" and "the real ledgers are not touched" with reason comments (they guard agent-world's own ledgers, which this repo does not hold), unless fixturing the two pre-S40 ledgers is a straight copy, in which case fixture the first and drop only the second.**
- [ ] **Step 3: both files pass on their own. Run Task 2's full check from Global Constraints; it exits 0.**
- [ ] **Step 4: Commit: "F2: ledger tests read fixtures, not agent-world ledgers"**

### Task 3: Rule tests read fixture plans
**Files:**
- Create: `.claude/tools/tests/fixtures/rules-compat/plans/` (at least one plan and `2026-11-24-pipeline-from-studies-split.md` from agent-world)
- Modify: `.claude/tools/tests/rules-compat.test.mjs`, `.claude/tools/tests/rule-scope.test.mjs`
- Test: `.claude/tools/tests/rules-compat.test.mjs`, `.claude/tools/tests/rule-scope.test.mjs`

**Interfaces:**
- Consumes: agent-world plans at `framework-extraction-point`
- Produces: a fixture plans dir read by both rules-compat and rule-scope

- [ ] **Step 1: rules-compat: point `PLANS` at the fixture dir (specs stay on this repo's `docs/superpowers/specs`); choose fixture plans that validate clean against those specs and the current backlog via `--root`; if a plan needs agent-world backlog items, drop the per-plan sweep with a reason and keep the proposal and spec checks.**
- [ ] **Step 2: rule-scope: read the split from the fixture dir; same assertions.**
- [ ] **Step 3: both files pass on their own; rules-text.test.mjs still passes (it did not fail at baseline and is not edited). Run Task 3's full check from Global Constraints; it exits 0.**
- [ ] **Step 4: Commit: "F2: rule tests read fixture plans"**

### Task 4: Drop the S35 item test, refresh the pane goldens, close the suite
**Files:**
- Modify: `.claude/tools/tests/step-close-measures-text.test.mjs`, `.claude/tools/tests/fixtures/pane-text/server-S7.txt`, `.claude/tools/tests/fixtures/pane-text/server-S7-T1.txt`, `.claude/tools/tests/fixtures/pane-text/server-S9-P1.txt` (only those whose bytes change)
- Test: `.claude/tools/tests/step-close-measures-text.test.mjs`, `.claude/tools/tests/backlog-view-unit.test.mjs`

**Interfaces:**
- Consumes: Tasks 1 to 3
- Produces: a passing full suite

- [ ] **Step 1: Drop "S35 Scope has exactly one Change under test line" and the S35 read, with a reason comment (it pins an agent-world backlog item); the SKILL.md tests stay.**
- [ ] **Step 2: backlog-view-unit '--pane golden': run `PANE_TEXT_WRITE=1 node --test .claude/tools/tests/backlog-view-unit.test.mjs`, then `git diff` the goldens. Accept only if the sole change in each is the summary block (the hidden-notice line replaced by the did/found/differs/open/safe and severity lines the pane now prints, SUMMARY_ROW = true); any other changed line stops the task and is reported. Do not touch unit-pane.mjs, server.mjs or lib code. Rerun without PANE_TEXT_WRITE; it passes.**
- [ ] **Step 3: Run Task 4's full check from Global Constraints (whole suite, unrestricted); it exits 0.**
- [ ] **Step 4: Commit: "F2: drop the S35 item test, refresh stale pane goldens; core suite passes standalone"**
