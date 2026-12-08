# Task 5 report: install --harness opencode

Commit 324ff15.

## What changed
- `.claude/tools/lib/install.mjs`: `GENERATED` (the three .opencode prefixes), `isGenerated(p)` (safePath and a prefix), `allowed` = safePath && (isGenerated || !isProtected); `generatedFiles(source, commit, harness, { paths, models })` returns { files (sorted), contents (Buffers), errors }: empty when no harness, an `unknown harness` error for any other name, else `openCodeFiles` with read = readAt at the commit (null on a git error).
- `.claude/tools/install.mjs`: `--harness opencode` (else usage exit 2) and `--model <tier>=<provider/model>` (tier in TIERS, else exit 2) on init and sync; USAGE names both and the tiers. Harness and models come from the flags, else the lock. The target's paths come from `artifactPaths` only when a harness is in play. Sync's oldFiles add the old commit's generated files under the lock's harness. Generator errors exit 1 before any write, naming each path. The lock gains `harness` and `models` only when set. Init with a harness prints the `opencode: <n> files generated under .opencode/ ...` line.
- Tests: `install-opencode.test.mjs` (new, 9 tests covering brief cases 1-11; case 11 also checks that a later flagless sync restores a removed generated file) and two added cases in `install-lib.test.mjs` (isGenerated; planInstall writes and deletes a generated path, and still never the bad list plus `.opencode/opencode.json` and `.opencode/agents/../x`). Case 7 drops the opencode fragment source `.claude/adapters/opencode/fragments/saboteur.md`, which also covers the fragment-missing path the task-4 review found untested.

## Tests
- Before the implementation (implementation files stashed): 8 failing, 2 passing (the usage and no-harness cases, which describe behaviour already present).
- After: install-opencode, install-lib, install-cli and toy-example: 27 pass, 0 fail; install-cli and toy-example unedited.
- Full check: task-5-check-1.log, core 383 pass, tools 1541 pass, 0 fail, EXIT=0; record task-5-check-1.json.

## Summary
did: install.mjs init and sync take --harness opencode and repeatable --model <tier>=<provider/model>; they generate the 10 .opencode files (8 role-tier agents, commands/step.md, plugins/pipeline.js) from the source commit with the target's .claude/paths.json, list them in the lock's files with harness and model overrides, and sync regenerates, updates or deletes them from the lock
found: the shared reviewer text names .superpowers/sdd, so the paths.json test checks only the frontmatter; generator errors print git's own "does not exist" noise on stderr beside the named path
differs: the target's paths.json is read only when a harness is set (new or locked), so an install without --harness reads nothing new; a malformed paths.json then exits 1
open: none
safe: no guarded scope; no pinned values changed; allowed now admits .opencode/{agents,commands,plugins}/ only, isProtected unchanged
