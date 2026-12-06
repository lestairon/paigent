# Task 1 report

Commit 76b420a. Test first: toy-example.test.mjs failed (no examples/toy), then passed. Full check EXIT=0 (task-1-check-1.log), record written.

Toy backlog id prefix T (checker does not enforce a prefix). guard-write-scope.sh wired as PreToolUse Write|Edit with no args (allows all), so settings names all three hooks.

## Summary
did: examples/toy seed (slugify module, test, spec, CLAUDE.md, settings.json wiring the three hooks, backlog with planned T1 "slugify trims leading and trailing dashes") plus toy-example.test.mjs that copies, git-inits, installs, and runs backlog-check, preflight and the toy tests
found: installed preflight fails on a bare project: it needs docs/superpowers/plans, docs/superpowers/specs, .claude/tools/tests and a .claude/rules/guarded-scope.md with a non-empty paths list
differs: toy carries .gitkeep dirs and a guarded-scope.md guarding .claude/settings.json to satisfy preflight (fixed in the toy, preflight untouched)
open: the shipped framework's preflight treats guarded-scope.md and those dirs as required though CLAUDE.md calls guarded scope optional
safe: none


## Fix report (branch fix wave 1)
- Red seen: with NODE_TEST_CONTEXT removed from the child env and the doc still on `node --test tests/`, toy-example.test.mjs failed (exit 1, "Cannot find module .../tests"). It had passed before only because the inherited NODE_TEST_CONTEXT made the nested run treat the target as a plain script.
- Replaced `node --test tests/` with `node --test 'tests/*.test.mjs'` in docs/quickstart.md (sh block and section 3), examples/toy/CLAUDE.md, T1's Done-when line; no other directory-argument use found. Verified on a copy of examples/toy (1 pass). Full check task-1-check-2.log EXIT=0.

## Summary
did: examples/toy seed (slugify module, test, spec, CLAUDE.md, settings.json wiring the three hooks, backlog with planned T1) plus toy-example.test.mjs that copies, git-inits, installs, runs backlog-check, preflight and the toy tests; fix: toy tests run as node --test 'tests/*.test.mjs' everywhere, and the smoke test's child env drops NODE_TEST_CONTEXT
found: installed preflight needs docs/superpowers/plans, specs, .claude/tools/tests and a guarded-scope.md with paths; a directory argument to node --test fails on Node 24, and inherited NODE_TEST_CONTEXT hid it (red seen after removing it)
differs: toy carries .gitkeep dirs and a guarded-scope.md guarding .claude/settings.json to satisfy preflight (preflight untouched)
open: the shipped preflight treats guarded-scope.md and those dirs as required though CLAUDE.md calls guarded scope optional
safe: none
