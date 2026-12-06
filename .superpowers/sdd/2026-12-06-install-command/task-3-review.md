# Task 3 review

Diff: CLAUDE.md only, +7 lines, one new "Install" bullet; the "Pinned self" bullet text is unchanged.

Claims checked against .claude/tools/install.mjs and lib/install.mjs:
- init flags `[--source <dir>] [--ref <ref>] [--force]` match parse(); sync accepts only `--ref`, as written.
- Manifest `.claude/framework.json` and lock `.claude/framework.lock.json` (source, ref, commit, files) match LOCK and the lock write.
- "sync updates and removes files by that lock": planInstall deletes locked files that left the manifest.
- "never touches backlog, settings.json or anything outside .claude/": isProtected blocks those paths.
- "init prints the hook lines": the HOOKS output is printed on init.

Full check (backlog-check, validate-plan, node --test): 1858 pass, 0 fail (log task-3-rev-check.log).
No golden hashes or cap constants touched.

Findings: none.

full check: EXIT=0
amend: none
range: 4d1bf64901df82d57339768fe8727d9c7be27983..ca09b2a80cc7b96d378e9b337e4e8016595e931a
verdict: approved
fault: —
why: the one bullet matches the CLI flags, lock and protections in install.mjs; full check EXIT=0

## Summary
did: CLAUDE.md now tells an agent to install the framework with node .claude/tools/install.mjs init and update it with sync, names the lock file, and says wiring settings.json is the project's job
found: none
differs: none
open: none
safe: none
