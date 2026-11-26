# Task 2 review: Cargo-in-run-worktree hook

Commit range: 26fd96d..35d54bc (35d54bc feat(hooks): deny cargo in a live run's worktree (S27 Task 2))
Verdict: approved
full check: EXIT=0

## Full check (run by the reviewer)
1. `node --test '.claude/tools/tests/*.test.mjs'`: tests 855, pass 855, fail 0.
2. `backlog-check --check --root <wt>`: "backlog: 36 items, no contradictions", exit 0.
3. `preflight --root <wt>`: "preflight: configuration matches the repo", exit 0, no `- ✗` line (the new hook path resolves).
Last line of the combined run: `EXIT=0`.

## Against the task text
- Files: only `.claude/hooks/cargo-run-gate.sh` (new, mode 100755), `.claude/settings.json` (+5 lines, one entry), `.claude/tools/tests/cargo-run-gate.test.mjs` (new). Nothing on the do-not-change list touched; nothing under `owner/`.
- settings.json entry is exactly the Interfaces value, second in the `"matcher": "Bash"` hooks list after paid-run-gate.sh; no other key changed.
- Hook shape follows Step 2: HERE resolution as in paid-run-gate.sh, stdin read with builtins, inline module JS importing cargo-gate.mjs by pathToFileURL, exit 3 on bad JSON, early silent return when `hasCargo` is false, `run-marker.mjs where` via spawnSync (cwd CLAUDE_PROJECT_DIR else payload cwd, 2 s timeout, failure gives bad), ENOENT gives none and other read errors bad, `parseMarker`, live downgraded to dead unless `process.kill(pid,0)` succeeds or throws EPERM, `cargoDecision({command, cwd, home, marker})`. node under `timeout 4` when present; non-zero status gives `ask` only when the raw input contains `cargo`. stderr of node goes to /dev/null; the hook always exits 0.
- Reason prefix `No cargo in a live run's worktree: ` is asserted by every decision test; the `\x27` escape in the single-quoted JS renders the apostrophe correctly (seen in live output).
- Tests: the nine Step 1 cases are all present, each asserting exit 0 and the decision; case 9 also asserts the temp dir is outside git before relying on it.

## Reviewer's own runs of the hook (live marker: pid of a running `sleep`, worktree <tmp>/run)
- `grep cargo Cargo.toml`, `git commit -m "cargo test fix"`, `echo cargo build` with cwd in the run worktree: no output (no deny on a mention).
- `cargo test` in `<tmp>/run2` (sibling prefix): no output. `cargo build` in `<tmp>/run/.worktrees/x`: no output (nested-worktree ruling).
- `CARGO_TARGET_DIR=/x cargo build` in the run worktree: deny (ruling). Plain `cargo build` there: deny. `--manifest-path <tmp>/run/Cargo.toml` from elsewhere: deny.
- `cd - && cargo build`: ask (directory unknown). `xargs cargo build`: no output, the named blind spot.
- A marker with a relative `worktree` ("run") and a live pid gives ask ("run marker worktree is missing or not absolute") for cargo both in `<tmp>/run` and elsewhere: Task 1's parseMarker reads it as bad, the fail-safe direction.
- A marker with pid 1 gives ask ("pid is not an integer above 1"), from Task 1's parseMarker; fail-safe direction holds.

## Findings
critical: none
important: none
minor:
- The task brief (task-2-brief.md) carried only the task text; the plan's `### Context` sections it names ("paid-run-gate.sh", "Hook test precedent", "Preflight's hook check", plan lines 286-332) were not included, so the implementer read paid-run-gate.sh itself. The plan has the excerpts; the defect is in brief assembly by the orchestrator, not in the plan or the commit. — check: soft
- Review Focus asks for "the rulings' rows (nested `.worktrees/<x>`, sibling path, relative marker worktree, `CARGO_TARGET_DIR`)" next to the hook tests, but Task 2's Step 1 lists only nine cases, so those rows are covered at module level (Task 1) and not through the hook. The reviewer ran all four rows (nested, sibling, relative marker worktree, CARGO_TARGET_DIR) through the hook by hand and they behave per the rulings. Plan wording, not a unit gap. — check: soft

fault: —

pinned_values_unplanned: none

(No golden hash or cap constant changed; the only fixed strings, the settings entry and the reason prefix, are the plan's).

summary lines checked against the diff and plan: all five accurate (mode 100755, the 855 count, the \x27 rendering, one settings entry, --manifest-path deny all confirmed); copied unchanged.

## Summary
did: PreToolUse Bash hook cargo-run-gate.sh denies cargo whose cwd (payload cwd or a cd target) or --manifest-path is inside a live run marker's worktree, asks on a bad/unlocatable/stale marker or unreadable input mentioning cargo, else silent; registered second after the paid-run gate
found: the brief's quoted Context sections (paid-run-gate.sh, hook test precedent) were not in the brief, so paid-run-gate.sh was read; the reason prefix's apostrophe cannot appear in the single-quoted inline JS, so it is written \x27 there
differs: none
open: none
safe: no cargo run; settings.json gains only the one hook entry; no pinned values changed; 855 tests, backlog-check and preflight exit 0
