# Branch review: F6 deferred findings

Range f3b3aff..bd0f731, 3 tasks. Full check (backlog-check, validate-plan, node --test: 1881 pass, 0 fail) run by reviewer.

## Task summaries
- T1 found (lib test now passes oldFiles): resolved in the Task 1 commit (install-lib.test.mjs). open: none.
- T2 found (ENOTDIR ends the walk): resolved, sound, in lib/install.mjs symlinkIn. open: none.
- T3 found (self test rewritten to four cases): resolved in the Task 3 commit (backlog-xref.test.mjs). open: none.

## Review Focus
- T1: locked = old lock files intersect shipped set; dropped shipped files still deleted; init passes oldFiles=[] and never uses locked. Met.
- T2: symlink check precedes conflicts and every mkdir/write/unlink; target root not walked. Met.
- T3: depends and evidence share checkSelfRef; bare ids still checkLocal; own id in depends is self-dependency. Met.

## Findings
critical: none
important: none
minor: none

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: f3b3aff54de567894d97153ec524999666aa0b47..bd0f731c26fcec3b3b465818830681f8bf994637
verdict: approved
fault: —
why: all three deferred records fixed as ruled, Review Focus met, full check EXIT=0

## Summary
did: F6 fixes F3-D1 (sync owns only lock entries the old commit shipped, via oldFiles from frameworkFiles(source, oldLock.commit)), F3-D2 (symlinkIn lstat-walk; planInstall reports symlinks over writes, deletes and the lock; CLI exits 1 before any write, --force included) and F4-D1 (checkSelfRef gives one finding for a self-repo repo:id in depends and evidence); CLAUDE.md documents the self-repo rule
found: none beyond the task reviews; the two rewritten existing tests (install-lib oldFiles, backlog-xref self case) are resolved in their task commits as the plan's rulings require
differs: tests written with the implementation in Tasks 2 and 3 (failing runs not recorded separately); no behaviour differs from the plan
open: none
safe: no pinned values or economy touched; read-only lstat added before writes; depends self-repo missing id changed unknown-dependency to xref-unknown as F4-D1 rules
