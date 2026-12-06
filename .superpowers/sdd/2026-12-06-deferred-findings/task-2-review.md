# Task 2 review: installer refuses symlinks inside .claude (F3-D2)

Diff matches the brief: symlinkIn with lstat per component, planInstall.symlinks over writes, deletes and LOCK, CLI refusal before conflicts and before any write. Lib test covers symlinked dir, file, .claude, plain, missing, symlinked root; CLI test covers init, init --force, sync with outside dir and target unchanged and no lock on init.

Rulings on implementer concerns:
- Red run of Step 2 not observed: process deviation only; the tests assert behaviour absent before the commit (symlinkIn did not exist, CLI had no refusal), so they could not pass on the base. No finding.
- ENOTDIR: a path component that is a regular file; all earlier components were already lstat-checked as non-symlinks, so no symlink can sit below it, and the later write fails on its own. No escape and no plan-stated behaviour changed. No finding.
- Imports symlinkSync, readdirSync, renameSync (CLI test) and symlinkSync, symlinkIn (lib test) are all used in the committed tests. None dead.

Findings: none.

full check: EXIT=0 (backlog-check, validate-plan, 1881 tests pass, 0 fail; run by reviewer)
amend: none
range: f9f8b1c..ddb9053
verdict: approved
fault: —
why: symlink refusal built as briefed with lib and CLI tests for every mode and the full check passes

## Summary
did: symlinkIn(target, p) lstat-walks p from .claude down and returns the first symlinked component (ENOENT/ENOTDIR end the walk, the target root is never checked); planInstall returns symlinks over every write, delete and the lock path; the CLI refuses with "install: symlinks in target; nothing written:" and exit 1 before conflicts and any mkdir/write/unlink
found: ENOTDIR also ends the walk (a file where a directory is expected), treated like ENOENT; no symlink can escape through it since every earlier component was already lstat-checked and nothing below a regular file exists
differs: tests were written and run together with the implementation, so the step-2 failing run was not recorded separately
open: none
safe: no pinned values changed; read-only lstat added before any write; init, init --force and sync each covered by a CLI test
