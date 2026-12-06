# Branch review: F3 install command (6efdf3f..ca09b2a)

Done-when: init and sync install a pinned commit into .claude/ (lib resolveCommit + frameworkFiles from git ls-tree at that commit; lock records full commit; sync without --ref uses oldLock.commit) and never write or delete outside (old lock ∪ new files) minus protected prefixes; everything outside .claude/ is protected by isProtected. The project's own hooks and rules of other names are never in the manifest. settings.json untouched; init prints the hook lines. Met.

Reviewed summaries:
- T1 found (report path naming): process note, resolved in task-1-review.md; no code gap.
- T1 differs (lock protected, identical files skipped): within plan; the lock is written only by the CLI, directly (install.mjs).
- T2 found (sync reads source from lock; usage errors exit 2): matches the plan's interface.
- T2 differs (RED step not observed): accepted in task-2-review.md; tests now pass.
- T3: none.

## Findings
critical: none
important: none
minor:
- A hand-edited lock can still list a project file of a non-protected path under .claude/ (e.g. .claude/hooks/my-hook.sh) and sync would delete it. This is within the plan's stated bound (old lock ∪ new files), so it is a note for a later step, not a defect. — check: soft
- Writes follow symlinked directories in the target (writeFileSync through join), so a target with .claude/tools as a symlink would write outside .claude/. Edge case, not in the plan. — check: soft

pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: 6efdf3f..ca09b2a
verdict: approved
fault: —
why: full check passes (1858 tests), Done-when met, lib bounds every action by safePath and isProtected

## Summary
did: F3 adds .claude/framework.json, lib/install.mjs (resolveCommit, frameworkFiles, readAt, planInstall, isProtected, safePath), the install.mjs init/sync CLI with a lock that pins the full commit, lib and CLI tests on temp git repos, and a CLAUDE.md line
found: sync reads source from the lock; the lock file itself is protected from plans; a hand-edited lock can name a non-protected .claude/ project file for deletion; writes follow target symlinks
differs: T2 RED step not observed separately
open: none
safe: none
