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


## Fix wave 1 re-review

Fix f98dd2e: docs/quickstart.md (sh block and section 3), examples/toy/CLAUDE.md and the T1 item now say `node --test 'tests/*.test.mjs'`; toy-example.test.mjs builds the child env through childEnv(), which drops NODE_TEST_CONTEXT.
- (a) Mutant: in a scratch clone, quickstart.md reverted to `node --test tests/` and committed; the smoke test fails (exit 1, "Cannot find module '/tmp/toy-.../toy/tests'"). The false pass is gone.
- (b) No other directory-argument `node --test` in shipped files, the toy or the doc; only the plan text (lines 51, 53) and the task-1 brief still quote `node --test tests/`.
- (c) A copy of examples/toy under plain sh without NODE_TEST_CONTEXT: `node --test 'tests/*.test.mjs'` exits 0, 1 pass.
- (d) Full check run by the reviewer: 1387 pass, 0 fail.

## Findings
critical: none
important: none
minor:
- the plan's Task 1 text (Interfaces "Done when: `node --test tests/`" and Step 1) still names the directory form; historical, but a reader copying from the plan gets the failing command — check: soft

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: 7d6b91e..f98dd2e
verdict: approved
fault: —
why: the glob command works under Node 24, the reverted command now fails the smoke test, full check EXIT=0

## Summary
did: examples/toy seed plus docs/quickstart.md and toy-example.test.mjs; fix wave 1 replaced `node --test tests/` with `node --test 'tests/*.test.mjs'` in the quickstart, the toy CLAUDE.md and T1, and the smoke test's child env drops NODE_TEST_CONTEXT
found: on Node 24 `node --test <dir>` does not expand a directory; a nested node --test inheriting NODE_TEST_CONTEXT runs its target as a plain script and exits 0, which hid that; installed preflight also needs guarded-scope.md and the plans, specs and tools-tests dirs
differs: the toy carries .gitkeep dirs and a guarded-scope.md to satisfy preflight; the test also overrides TOY besides PIPELINE; the test command is the glob form, not the plan's `node --test tests/`
open: the close-out live /step run (hook approval and indexing claims); the preflight inconsistency is to become a deferred record at close-out
safe: none
