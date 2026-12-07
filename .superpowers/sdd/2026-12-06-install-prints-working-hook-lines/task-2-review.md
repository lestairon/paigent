# Task 2 review

Range c21c609..ec54890. Diff: CLAUDE.md and docs/quickstart.md wording equal the plan's Step 1 and 2 text verbatim; examples/toy/.claude/settings.json loses only the PreToolUse block (still parses; no guard-write-scope left under examples/); toy-example.test.mjs line 63 reduced to the two hooks plus a negative assertion.

Findings
- minor: the plan lists toy-example.test.mjs as "run, unchanged", but it pinned guard-write-scope.sh in the toy settings.json, so Step 2b (the plan's own ruling) makes it fail. The edit is a necessary consequence of the ruling and is the exact re-pin (two names, plus assert.doesNotMatch(/guard-write-scope/) on settings.json, which is sound: it matches any mention, wider than the "command" line, and the toy settings now has none). Plan defect, not a unit defect — check: soft
- Review Focus 3 holds: the quickstart sentence says two hooks, guard per agent; the test running the quickstart block passes. No stale "all three" remains in docs/quickstart.md.
- Summary lines checked: did, found, differs, open, safe are accurate against the diff. The `differs:` line is true and the pinned change is real.

pinned_values_unplanned: toy-example.test.mjs required-hook list (three names to session-digest.sh and read-log.sh) and the new negative assertion; not named in the plan. Judged a necessary, correct consequence of the plan's toy ruling.

full check: EXIT=0 (record task-2-check-1.json; check-record verify exit 0, node pass 1773 fail 0, log tail EXIT=0)
amend: none
range: c21c609..ec54890
verdict: approved
fault: —
why: docs match the printed text and the plan wording; toy PreToolUse removed; the unplanned toy-example test re-pin is necessary and sound; full check record EXIT=0

## Summary
did: CLAUDE.md and docs/quickstart.md now say init prints the session-digest and read-log settings lines and that guard-write-scope.sh is wired per agent; the toy settings drop the no-op PreToolUse guard so the quickstart's claim holds
found: toy-example.test.mjs line 63 required guard-write-scope.sh in the toy settings.json, so the plan's "run, unchanged" could not pass after Step 2b
differs: toy-example.test.mjs edited (hook list reduced to the two, negative assertion for the guard added), which the plan listed as unchanged
open: none
safe: no guarded scope; pinned value changed: toy-example.test.mjs required-hook list from three names to session-digest.sh and read-log.sh


## Re-review 1

Scope: plan rev 1 (11f1888) against the first review's pinned_values_unplanned. Code range unchanged (c21c609..ec54890; HEAD adds only the plan and ledger).

Findings
- The plan diff (9434323..11f1888) touches the plan file in five places only: the toy-settings ruling, a Global Constraints bullet, a Review Focus bullet, task 2's Files list, and a new Step 2c. Nothing else changed.
- The ruling and Step 2c name the re-pin as the code does: the required-hook list goes from session-digest.sh, read-log.sh, guard-write-scope.sh to session-digest.sh and read-log.sh, plus assert.doesNotMatch(/guard-write-scope/) on the toy settings.json. This equals the diff of toy-example.test.mjs at ec54890 (one line reduced, one assertion added). Files now lists the test as Modify, no longer "run, unchanged". The previous minor finding is resolved.
- Re-run of validate-plan.mjs on the revised plan: exit 0. backlog-check --check: exit 0 (only the existing deferred-stale warnings for F23/F24/F34).

pinned_values_unplanned: none (the toy-example.test.mjs re-pin and negative assertion are now named in the plan).

full check: EXIT=0 (record task-2-check-1.json; check-record verify for ec54890 exit 0, node pass 1773 fail 0, log tail EXIT=0)
amend: none
range: c21c609..ec54890
verdict: approved
fault: —
why: plan rev 1 names exactly the toy-example test re-pin and negative assertion, nothing else changed, validate-plan and backlog-check exit 0, check record accepted for ec54890

## Summary
did: CLAUDE.md and docs/quickstart.md now say init prints the session-digest and read-log settings lines and that guard-write-scope.sh is wired per agent; the toy settings drop the no-op PreToolUse guard; toy-example.test.mjs is re-pinned to the two hooks with a negative guard assertion
found: toy-example.test.mjs required guard-write-scope.sh in the toy settings.json, so the original plan's "run, unchanged" could not pass; plan rev 1 now names the re-pin
differs: none (plan rev 1 matches the commit)
open: none
safe: no guarded scope; pinned value changed and now planned: toy-example.test.mjs required-hook list from three names to session-digest.sh and read-log.sh
