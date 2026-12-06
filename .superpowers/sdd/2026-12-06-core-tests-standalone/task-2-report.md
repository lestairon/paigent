# Task 2 report

Commit 5a68142 "F2: ledger tests read fixtures, not agent-world ledgers".

- ledger-measures: the 2026-11-23 test reads fixtures/ledger-measures/<name>/progress.md (source comment added); totals 1272562 and 794096 unchanged.
- ledger-rebuild-real: readReal now reads fixtures/ledger-rebuild/aw/, which mirrors agent-world framework-extraction-point paths: S39 progress.md and plan, plus plan-path, progress.md, task-1-review.md and plan for 2026-11-27-unit-pane-and-page and 2026-11-25-deferred-records, all via git show, bytes unchanged. Scratch root still copies this repo's .claude/backlog. "the real ledgers are not touched" dropped with a // Dropped (F2) reason comment.
- Own run: 23 pass, 0 fail. Full check (Task 2 command): task-2-check-1.log, EXIT=0, pass 1822, fail 0.
- No prep note: Task 3 shares no file or interface with Task 2.

## Summary
did: ledger-measures and ledger-rebuild-real now read byte-identical agent-world fixtures (fixtures/ledger-measures/, fixtures/ledger-rebuild/aw/ mirroring repo paths); 4 of 5 rebuild tests kept, both files pass alone, Task 2 full check EXIT=0 (1822 pass, 0 fail).
found: the two pre-S40 ledgers and their plans copy straight from the tag, so "real pre-S40 ledgers are refused unchanged" is fixtured, not dropped.
differs: none
open: none
safe: no assertion changed, no pinned values changed; only .claude/tools/tests/ edited.
