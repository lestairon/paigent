# Branch review: F24 remove project-specific parts

Range cbb3c33..8b29aa4, 6 commits. Full check run by me from the worktree root: 1386 tests pass, 0 fail.

## Review Focus
- Gates: cargo-run-gate.sh, paid-run-gate.sh, cargo-gate.mjs, paid-run.mjs and their tests are deleted; settings.json parses, has no PreToolUse Bash gate, and autoMode.environment describes agent-pipeline. A search of .claude/ outside tests for paid-run, cargo, crates/, world-core, Spark and economy finds hits only in the F24 backlog item's rulings, which are not shipped.
- Wording: guarded scope replaces economy and saboteur scope, defined once in SKILL Lanes (owner ruling A). Task 2's review read each changed paragraph against its old text. Two pinned asserts were dropped, together with the clauses they pinned.
- Denylist test: shipped-generic.test.mjs reads framework.json include minus exclude and keeps ledger off the list.
- Secrets scan: gitleaks v8.30.1 ran through docker (owner-approved) over --log-opts=--all. It covered 443 commits: 392 scanned and 51 merges with no diff of their own. It reported 40 generic-api-key hits, all sha256 tree digests in check-record JSON files, so no secret was found. secrets-scan.md names the tool, version, commit count and findings.

## Reviewed found/open lines
- T1 found (gate names left in four agent and skill files): resolved in 2f1bac1 and 8b29aa4.
- T2 found (planner-size and step-lanes pinned asserts dropped): resolved in 2f1bac1. Each assert left with the clause it pinned, which follows the rule that a test changes in the task that changes its text.
- T3 found: nothing to resolve.
- T4 found (crates/ in view-paths, unit-pane and preflight-rules): resolved in 6160150.
- T4 open (unit-pane world-code fact is always 0 because safeOf worldPrefixes has no production caller): left open, deferred by the task 4 review as a known minor. It is carried below as a minor, with a follow-up to feed it from guarded scope.
- T5 found (the 40 digest false positives; merges skipped): resolved in secrets-scan.md.

## Findings
critical: none
important: none
minor:
- safeOf worldPrefixes has no production caller, so the unit pane's world-code fact always reads 0 (carried from task 4). A later step could feed it from guarded-scope.md — check: soft
- shipped-generic.test.mjs has an unused 'relative' import (carried from task 4) — check: soft
pinned_values_unplanned: none (ALLOWED_TOP.length 7 -> 6 is a served-tops test count, not a golden hash or cap)

full check: EXIT=0
amend: none
range: cbb3c33..8b29aa4
verdict: approved
fault: —
why: full check EXIT=0, the shipped set is clean of project terms, the gitleaks scan of all history found no secret, and only two carried minors remain

## Summary
did: removed the paid-run and cargo gates with their tests and settings wiring; rewrote the agent, skill and spec-rules text generically, with guarded scope (optional .claude/rules/guarded-scope.md) in place of economy and saboteur scope; added shipped-generic.test.mjs, a denylist scan of the framework.json shipped set; ran a gitleaks history scan (clean); updated CLAUDE.md
found: the denylist test also caught crates/ in view-paths, unit-pane and preflight-rules; the 40 gitleaks hits are check-record sha256 digests
differs: planner-size-text.test.mjs edited outside Files; safeOf takes worldPrefixes with no production caller; the gitleaks report stays uncommitted because it holds author emails
open: the unit-pane world-code fact is always 0 until a caller passes prefixes (minor); unused 'relative' import (minor)
safe: guarded scope replaces economy and saboteur scope one for one; no golden hash or cap changed
