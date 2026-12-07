# Task 6 report

Commit aa07291 `docs(F40): agents and /step name the artifact directories by role`.
Red: new test failed (exit 1) before the edits; green after. Full check: task-6-check-1.log, EXIT=0, tools 1462 pass 0 fail; record written (pass 1).

## Review Focus git grep (after this task)
.claude/agents/implementer.md:16:**You receive** the plan path, the task number, the task's brief in the plan's ledger directory (under the ledger directory that `.claude/paths.json` key `ledger` sets; default .superpowers/sdd), and the session digest. When task N-1 left a note for you, you also receive its path `task-<N>-prep.md` and whether it is `used` or `stale` (with the fix's commit range when stale). The note was written before review N-1, so read the reviewed summary first and trust a line only as far as the code still shows it; when it is stale, re-read what the fix range touched. A note is a head start, not part of the plan.
.claude/agents/planner.md:29:You are the planner. You write one plan, or one split proposal when the step should be split, and change nothing else; your writes are limited to the plans directory and the ledger directory (`.claude/paths.json` keys `plans`, `ledger`; default docs/superpowers/plans, .superpowers/sdd), and a hook enforces it.
.claude/agents/reviewer.md:27:You are the reviewer. You judge one task's commit and change no source; your file writes are limited to the ledger directory (`.claude/paths.json` key `ledger`; default .superpowers/sdd) (a hook enforces it for Write and Edit), except command output you redirect into your scratchpad directory under "Working in scripts". If no scratchpad directory is named in your environment, redirect into the task's ledger directory instead.
.claude/core/lib/artifact-paths.mjs:7:  plans: 'docs/superpowers/plans',
.claude/core/lib/artifact-paths.mjs:8:  specs: 'docs/superpowers/specs',
.claude/core/lib/artifact-paths.mjs:9:  ledger: '.superpowers/sdd',
.claude/core/lib/backlog-parse.mjs:2:// Format: docs/superpowers/plans/2026-11-10-pipeline-state.md, Task 1.
.claude/core/lib/backlog-write-ledger-init.mjs:3:// .superpowers/sdd/2026-11-27-readable-pane/progress.md and .claude/skills/step/SKILL.md
.claude/core/lib/deferred-records.mjs:2:// Grammar: docs/superpowers/plans/2026-11-25-deferred-records.md, Context,
.claude/core/lib/plan-rules.mjs:2:// Rules: docs/superpowers/plans/2026-11-11-pipeline-commands.md, Task 3.
.claude/core/lib/split-rules.mjs:3:// Rules: docs/superpowers/plans/2026-11-24-split-during-planning.md, Task 2.
.claude/hooks/guard-write-scope.sh:41:    const DEFAULTS = { plans: "docs/superpowers/plans", specs: "docs/superpowers/specs", ledger: ".superpowers/sdd" }
.claude/links.md:7:| `docs/superpowers/specs/2026-11-10-dev-pipeline-design.md` | How work is tracked and run. | The record for the pipeline. |
.claude/rules/spec-rules.md:3:  - "docs/superpowers/specs/**"
.claude/skills/step/SKILL.md:131:   the plans directory (`.claude/paths.json` key `plans`; default docs/superpowers/plans) whose `**Backlog item:**` names this id first; a
.claude/skills/step/SKILL.md:168:   default .superpowers/sdd/context-packs/<id>.md) and prints its path;
.claude/skills/step/SKILL.md:174:   files (the plan, if any, and the context pack, default .superpowers/sdd/context-packs/<id>.md,
.claude/skills/step/SKILL.md:189:   the context pack, default .superpowers/sdd/context-packs/<id>.md, if 2.3 wrote it. Set them with
.claude/skills/step/SKILL.md:196:   the context pack, default .superpowers/sdd/context-packs/<id>.md, if 2.3 wrote it. Set it with `backlog-write`
.claude/tools/install.mjs:15:  "  The tokens @plans, @specs and @ledger read .claude/paths.json (defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd); a literal directory also works.",
.claude/tools/lib/deferred-backfill.mjs:23:// (default .superpowers/sdd, the configured one from the CLI).
.claude/tools/lib/deferred-backfill.mjs:146:export function planBackfill({ items, loaded, ledgers, files, date, ledger = '.superpowers/sdd' } = {}) {
.claude/tools/lib/orchestrator-measures.mjs:4:// growth and re-writes. Definitions: plan docs/superpowers/plans/
(`.claude/backlog.md` rows listing plan paths omitted: index data, not readers.)

Remaining hits: defaults in artifact-paths.mjs and the hook DEFAULTS, the spec-rules glob, comments citing old plans, links.md (a spec doc link), deferred-backfill default parameter, and text naming the default as default.

## Summary
did: planner and reviewer guards use @plans @ledger; planner, reviewer, implementer and /step text name the plans and ledger directories by role with the .claude/paths.json key and default (unbackticked); README Known limits and CLAUDE.md describe .claude/paths.json; new artifact-paths-text.test.mjs
found: step-read-ahead-text.test.mjs asserts the literal .superpowers/sdd/context-packs/<id>.md in SKILL items 2.3, 2.4, 2.6, 2.7, so /step keeps it as unbackticked "default ..." text
differs: SKILL.md:597 deferred template now reads `<ledger>/<plan>/branch-review.md`
open: none
safe: no pinned values; no guarded-scope paths touched


## Fix round 1

Findings: `.claude/paths.json` in backticks was read by preflight as a missing path (5 new findings; first toy test failed).
Fix (commit 78c6190): removed the backticks around .claude/paths.json in .claude/agents/{implementer,planner,reviewer}.md, .claude/skills/step/SKILL.md (2 places) and CLAUDE.md. README is not scanned by preflight; left as is. artifact-paths-text.test.mjs matches the plain string, so it stays meaningful unchanged.
Preflight in the worktree now shows exactly the 7 baseline findings (guarded-scope.md x5, framework.lock.json, the brace path).
Covering tests: toy-example.test.mjs "the quickstart sh block runs..." and preflight test "an installed preflight ignores a project agent..." (both install from the committed ref, so they failed against the pre-commit run and pass after), artifact-paths-text.test.mjs (3 tests).
Full check (task-6-check-2.log, run on the commit with Task 7's toy test change stashed): core pass 383 fail 0; tools pass 1462 fail 0; EXIT=0. Order note: the check ran after the commit, since the two install tests read the committed ref; a pre-commit run failed only those two.

## Summary
did: agents and /step name the plans and ledger directories by role with the .claude/paths.json key and default; guards use @plans @ledger; README and CLAUDE.md describe .claude/paths.json, now written unbackticked in scanned files so preflight does not flag it
found: preflight reads any backticked .claude/ path as a required file, and install-based tests read the committed ref, not the working tree
differs: SKILL.md:597 deferred template reads `<ledger>/<plan>/branch-review.md`; fix-round check ran after its commit (install tests need it)
open: none
safe: no pinned values; no guarded-scope paths touched
