# Task 1 review

Toy seed matches Task 1: slugify module and passing test, a one-section spec, CLAUDE.md naming the test command and backlog check, settings.json wiring all three hooks (guard-write-scope as PreToolUse Write|Edit), a planned item T1 whose gap is real (`slugify('  Hello World! ')` gives `-hello-world-`), and a smoke test that copies, git-inits, installs, then runs backlog-check, preflight and the toy tests, with settings.json byte-identical after init. Nothing shipped changed.

Implementer concern (preflight requires guarded-scope.md and the plans/specs/tools-tests dirs although CLAUDE.md calls guarded scope optional): not blocking. The plan says Step 3 fixes preflight findings in the toy and never in preflight, which is what was done. The extra files (guarded-scope.md, three .gitkeep) are outside the plan's Files list, but the summary's differs line reports them. The preflight/CLAUDE.md mismatch belongs in a backlog item or a deferred record at close-out.

## Findings
critical: none
important: none
minor:
- note test file line: the cmds array is lines 19-29, not 20-30 — check: soft
- preflight-vs-optional guarded scope is a real framework inconsistency; it should be recorded (backlog item or deferred record) at close-out so the toy's workaround is not taken as the contract — check: soft

pinned_values_unplanned: none
full check: EXIT=0 (record task-1-check-1.json)
amend: none
range: 75e0538..76b420a
verdict: approved
fault: —
why: toy and smoke test meet Task 1; the reused check record passes (1387+ pass, 0 fail); the preflight concern is outside this step and does not block

## Summary
did: examples/toy seed (slugify module, test, spec, CLAUDE.md, settings.json wiring the three hooks, backlog with planned T1 "slugify trims leading and trailing dashes") plus toy-example.test.mjs that copies, git-inits, installs, and runs backlog-check, preflight and the toy tests
found: installed preflight fails on a bare project: it needs docs/superpowers/plans, docs/superpowers/specs, .claude/tools/tests and a .claude/rules/guarded-scope.md with a non-empty paths list
differs: toy carries .gitkeep dirs and a guarded-scope.md guarding .claude/settings.json to satisfy preflight (fixed in the toy, preflight untouched)
open: the shipped framework's preflight treats guarded-scope.md and those dirs as required though CLAUDE.md calls guarded scope optional
safe: none
