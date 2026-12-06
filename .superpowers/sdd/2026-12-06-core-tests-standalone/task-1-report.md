# Task 1 report: fixture the fff search gate proposal

## Step 1: full suite before any change
`node --test '.claude/tools/tests/*.test.mjs'`: 1845 tests, 1796 pass, 49 fail (item said 50; log: scratchpad t1-full-before.log). Failing tests, by file:

- fff-gate-proposal.test.mjs (39 cases failed: gate script missing): 'blocked:' x20 cases (grep -rn x ., rg x, find . -name y, ag x, /usr/bin/grep x f, cd x && grep y z, cd x; rg y, true || find ., echo a & grep b f, ls\ngrep x f, (cd x && rg y), echo `grep x f`, git status && grep x f, if grep -q x f; then echo y; fi, ! grep x f, { grep x f; }, FOO=1 grep x f, while rg x; do :; done, echo $(grep x f), grep x f | head); 'passed:' x16 cases (13 command cases plus the 3 stdin cases listed last) (git grep x, git log --grep=x, gh search code x, cd x && git grep y, echo 'grep x', git commit -m "use grep", ls, "", echo "a `grep x`", ls # ; grep x, echo a\;grep, cmd 2>&1 >/dev/null, ls &> out, stdin that is not JSON, JSON without tool_input, a non-string command); 'pipe filter, default PIPE_FILTER_ALLOWED=1 ("allowed"): stdin filters pass'; 'pipe filter, PIPE_FILTER_ALLOWED=0 ("blocked"): stdin filters block'; 'the proposal is self-contained: no agent-world path or import'. (20 + 16 + 3 = 39 of the 49.)
- backlog-view-unit.test.mjs: '--pane golden: S7, S7/T1 and the alias S9/P1 print exactly as before'
- ledger-measures.test.mjs: 'step tokens: the two 2026-11-23 ledgers with prose between their rows are summed whole'
- ledger-rebuild-real.test.mjs: "the S39 fixture rebuilds to S39's own lines"; 'the S39 fixture review without its range line is refused'; 'step-resume on the fixture with progress.md removed says Task 1 complete'; 'real pre-S40 ledgers are refused unchanged'; 'the real ledgers are not touched'
- rule-scope.test.mjs: 'partCovers on the real pipeline split: S29 covers §6, S99 is no part'
- rules-compat.test.mjs: 'the globs find at least one plan, one proposal and one spec'
- step-close-measures-text.test.mjs: file-level failure (whole file)

All seven files match the plan's seven; no failing file outside the plan.

## Steps 2 to 4
- Copied `framework-extraction-point:.superpowers/sdd/2026-11-26-settings-and-hooks/proposals/fff-bash-gate` from /home/lestairon/projects/agent-world to `.claude/tools/tests/fixtures/fff-bash-gate/fff-bash-gate` via `git show`; `cmp` against the tag blob exits 0 (bytes unchanged). Mode set to 755 as in the source.
- `fff-gate-proposal.test.mjs`: GATE now points at `fixtures/fff-bash-gate/fff-bash-gate` next to the test; header comment says it is a fixture of the S27 proposal and names source path and tag. No assertion changed.
- `node --test .claude/tools/tests/fff-gate-proposal.test.mjs`: 39 tests, 39 pass.
- Full check: `node .claude/tools/backlog-check.mjs --check` exit 0 ("backlog: 5 items, no contradictions"); the suite after: 1845 tests, 1835 pass, 10 fail, exactly the other six files' tests above (9 tests + the step-close-measures-text file failure); no test newly fails.
- Commit: "F2: fixture the fff gate proposal for its tests".

No prep note: task 2 does not consume anything Task 1 produces.

## Summary
did: fff-gate-proposal.test.mjs now runs its gate cases against a committed byte-identical fixture of the S27 fff-bash-gate under tests/fixtures/fff-bash-gate/, so all 39 of its tests pass standalone.
found: baseline was 49 failures (not 50) over the plan's seven files; 39 of them were this file; the "self-contained" test still passes because the fixture holds no agent-world path.
differs: none
open: none
safe: none; no pinned values changed, no assertion touched.
