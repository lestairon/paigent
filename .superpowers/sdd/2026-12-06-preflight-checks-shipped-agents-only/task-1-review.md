# Task 1 review

Diff matches the task text and Review Focus: lock first, then manifest, then all; unreadable lock reads as null without throwing (tested, stderr empty); manifest matching uses the frameworkFiles prefix rule on .claude/-prefixed paths with exclude honoured; missing lists only lock-named agents or exact manifest agent entries; unknown-agent still uses exists. preflight.mjs stays read-only; no forbidden file touched; no pinned values changed. All Step 1 test cases present.

## Findings
critical: none
important: none
minor: none
pinned_values_unplanned: none

full check: EXIT=0 (record task-1-check-1.json)
amend: none
range: 3112e25c0799ebd011f731086f89f99ed17c5b34..bf0d6bc66bb5f8dcb7dc44d8733bcc26a7808c96
verdict: approved
fault: —
why: implementation and tests match task 1 and Review Focus; reused check record verified, 1772 pass 0 fail
## Summary
did: preflight now checks only shipped agents (lock files, else manifest include/exclude, else all) via shippedAgents in lib/preflight-agents.mjs, and reports each absent shipped agent as missing-agent
found: this repo's preflight already exits 1 on pre-existing missing-path findings (CLAUDE.md brace glob, lock, guarded-scope.md); output identical before and after
differs: none
open: none
safe: none
