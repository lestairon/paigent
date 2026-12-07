# Branch review: F40 configurable artifact paths

Range 90703cf..d2b8c8c, 7 tasks.

## Done-when
- One project file (.claude/paths.json) with defaults equal to today's dirs: met (artifact-paths.mjs, T1).
- Every reader uses it: met. Searched shipped .claude/ for literal docs/superpowers and .superpowers/sdd: the remaining hits are the reader's defaults, the hook's fallback copy, role text that names the default, history comments the plan keeps (backlog-parse, deferred-records, plan-rules, split-rules, orchestrator-measures, backlog-write-ledger-init), spec-rules.md's glob (planned ruling), links.md (a doc link), and deferred-backfill's default parameter. No reader the plan missed.
- No new check or preflight findings: full check EXIT=0; preflight --quiet gives the same 7 baseline findings.
- Toy run with other paths passes: toy-example.test.mjs second test, inside the full check.
- No existing file moves: the stat shows none.

## Task summaries
- T1-T2, T5, T7: found/open none or resolved in their commits.
- T3 found (close-measures only mapCommits caller with a root; routes takes the snapshot): resolved in T3's commit.
- T4 found (dynamic import; install-cli pin): resolved in T4 and pin planned.
- T6 found (preflight backticked .claude paths; install tests read committed ref): resolved by unbackticked text in 78c6190.

## Findings
critical: none
important: none
minor:
- T3 close-measures import placement and duplicate helper remain — check: soft
- T3 snapshot local named resolveServable shadows the import — check: soft
- T4 hook deny messages show raw @tokens, not resolved dirs — check: soft
- guard-write-scope.sh duplicates DEFAULT_PATHS for its fallback; can drift from artifact-paths.mjs — check: soft

pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: 90703cf..d2b8c8c
verdict: approved
fault: —
why: full check EXIT=0, preflight at its 7-finding baseline, every Done-when line met, only minors remain

## Summary
did: .claude/paths.json (plans, specs, ledger; defaults today's dirs) read by one core reader artifact-paths.mjs and used by backlog-check history, check-record, task-commits, view-paths, context-pack, deferred-backfill, close-measures, workspace.ts, backlog-view, the write-scope hook (@plans/@specs/@ledger tokens), preflight and install's printed lines; agent and skill text names the dirs by role; a second toy test runs with work/ paths
found: preflight treats any backticked .claude/ path as required; the hook's CommonJS node -e loads the ESM reader by dynamic import; the hook keeps its own copy of the defaults for its fallback
differs: resolveServable/refusal gained an optional top parameter; snapshot and close-measures fall back to defaults on a config error while context-pack, deferred-backfill and workspace exit 2; an unknown hook token allows nothing
open: earlier minors kept (T3 close-measures import placement and duplicate helper, T3 snapshot resolveServable shadowing, T4 hook messages show raw tokens); spec-rules.md auto-load keeps the default glob (planned known limit)
safe: install-cli.test.mjs printed hook line re-pinned (planned in T4); no guarded-scope paths touched
