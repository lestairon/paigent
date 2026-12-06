# Task 3 report

Range 2f1bac1..bcf449d. Rewrote the example in .claude/rules/spec-rules.md: prose "At most one lane at a time touches guarded scope.", Group "one guarded lane at a time, and main gets only checked trees.", R1 "One guarded lane" (stage run, [owner] kept), Never "both touch guarded scope (owner 2026-11-24)", Says quoting the prose exactly. R2 and retired R3 unchanged.

rules-text.test.mjs needed no edit: its example test checks checkSpecRules(body) is empty, at least two live rules, one retired, one [owner] rule; it pins no economy wording. validate-plan.mjs --rules on spec-rules.md exits 0. grep for economy|saboteur in spec-rules.md: none.

Full check (task-3-check-1.log): EXIT=0, 1384 tests pass. The plan's check has no cargo, so no check record was written.

Other tests still carry economy wording in their own fixtures (spec-rules.test.mjs, spec-rules-check.test.mjs, fixtures/rules/*); they are self-contained and outside Task 3's files. Task 4's denylist walks the shipped set (framework.json), which should exclude tests; not verified here.

## Summary
did: the spec-rules.md example now teaches one-guarded-lane-at-a-time (prose, Group, R1 name, Never, Says all say guarded scope); it still checks clean with ids, stage and [owner] tag form kept
found: rules-text.test.mjs pins no economy wording, so no test edit was needed; other tests keep economy wording in their own fixtures
differs: none
open: none
safe: none
