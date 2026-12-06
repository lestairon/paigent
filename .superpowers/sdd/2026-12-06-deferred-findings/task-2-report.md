# Task 2 report

Commit: ddb9053 F6: installer refuses symlinks inside .claude (F3-D2)

Files: .claude/tools/lib/install.mjs, .claude/tools/install.mjs, tests install-lib/install-cli (one new test each).

Full check: task-2-check-1.log EXIT=0, 1881 pass, 0 fail. Check record written (pass 1).

pinned_values_changed: none

## Summary
did: symlinkIn(target, p) lstat-walks p from .claude down and returns the first symlinked component (ENOENT/ENOTDIR end the walk, the target root is never checked); planInstall returns symlinks over every write, delete and the lock path; the CLI refuses with "install: symlinks in target; nothing written:" and exit 1 before conflicts and any mkdir/write/unlink
found: ENOTDIR also ends the walk (a file where a directory is expected), treated like ENOENT
differs: tests were written and run together with the implementation, so the step-2 failing run was not recorded separately
open: none
safe: no pinned values changed; read-only lstat added before any write; init, init --force and sync each covered by a CLI test
