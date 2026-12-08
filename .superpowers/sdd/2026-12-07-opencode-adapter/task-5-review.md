# Task 5 review: install --harness opencode

Range ea07387..324ff15 (one commit, 324ff15). Files: .claude/tools/install.mjs, .claude/tools/lib/install.mjs, .claude/tools/tests/install-lib.test.mjs (cases added only), .claude/tools/tests/install-opencode.test.mjs (new). install-cli.test.mjs and toy-example.test.mjs are unedited.

## Check
check-record.mjs verify exited 0 for tip 324ff15 (record task-5-check-1.json): node 1924 pass, 0 fail (core 383 + tools 1541, matching the report), log tail ends EXIT=0. Not re-run.

## Spec
- GENERATED, isGenerated, allowed = safePath && (isGenerated || !isProtected), isProtected unchanged: lib/install.mjs:25-31. Matches the brief.
- generatedFiles(source, commit, harness, {paths, models}) returns {files, contents, errors}; [] with no harness; read maps git errors to null: lib/install.mjs:53-63. Matches.
- CLI --harness (only opencode, else exit 2) and repeatable --model tier=provider/model (tier in TIERS, else exit 2) on init and sync: install.mjs:33-38. USAGE updated: install.mjs:10-12.
- Lock {source, ref, commit, files, harness?, models?}, harness/models only when set, sync takes them from the lock unless flags given: install.mjs:60-61, 97-100.
- sync oldFiles = frameworkFiles(old) + generatedFiles(old, lock.harness).files: install.mjs:66-69. Generator errors exit 1 before any write: install.mjs:72-76. init prints the opencode line once: install.mjs:104.
- Tests: all 11 brief cases are present across 9 tests in install-opencode.test.mjs, plus both install-lib cases. They assert real behaviour (file bytes, lock keys, exit codes, stderr path, untouched old files).
- Review Focus (install): the change cannot write outside .claude/ or .opencode/{agents,commands,plugins}/ (allowed gates both frameworkFiles and planInstall); without --harness the lock keys and output are as before (test 'init without --harness', keys asserted exactly). The Focus line "sync deletes a generated file that the new generation no longer emits" holds only in part: planInstall deletes a locked .opencode path (install-lib.test.mjs, plan level), but see the minor on lib/install.mjs:53-58 below for a case where it does not.
- Pinned values: the test pins anthropic/claude-sonnet-4-5 (plan DEFAULT_MODELS, Task 4) and the opencode line (quoted in the brief). Both are planned.

## Findings
critical: none
important: none
minor:
- install.mjs:63 `if (harness || oldLock?.harness)` repeats a condition: harness at :60 is already `o.harness ?? oldLock?.harness`. Dead disjunct. — check: soft
- install.mjs:99 writes `models` to the lock even when no harness is set (`init --model opus=x/y` with no --harness records models that generate nothing). Harmless, and a later sync --harness would use them, but nothing says so. — check: soft
- lib/install.mjs:57 (readAt through execFileSync with default stdio) lets git's own "does not exist" stderr through beside the named path on a generator error, as the implementer's found line says. Cosmetic; the path is still named. — check: soft
- install.mjs:66-69: errors from generating the OLD commit are dropped silently; if an old locked commit cannot be generated (a source rewrite), its generated files fall out of `locked` and a sync would report them as conflicts instead of updating them. An edge case only for a rewritten source. — check: soft

- lib/install.mjs:53-58 with install.mjs:66-69: the old generation's file list comes from the running installer's openCodeFiles and ROLES, not the old commit's generator (the brief mandates this import). If a later installer drops a role, that role's file is missing from oldFiles, falls out of locked in planInstall, and is orphaned, not deleted, so the Focus line's delete does not hold for that case. No fixture can trigger it today. — check: soft
- install.mjs:61: `sync --model sonnet=a/b` replaces the whole locked models map, dropping a locked opus override. It fits the brief's "unless the flags are given", but a user would expect a merge. — check: soft

pinned_values_unplanned: none

## Summary check
All five lines match the diff. The differs line (paths.json read only with a harness; malformed exits 1) is true at install.mjs:62-65 and artifact-paths.mjs artifactPaths throwing on a parse error.

## Note check (task-6-prep.md)
Every line names the right file and line at 324ff15 (USAGE :10, HARNESSES :13, init line :14/:104, --model :34, lock :97, harness/models :60, paths :64, generator error :72-73, GENERATED lib :25, generatedFiles lib :53) and describes what the code does. No finding.

full check: EXIT=0 (record task-5-check-1.json)
amend: none
range: ea07387..324ff15
verdict: approved
fault: —
why: every brief interface and all 11 test cases are built and the install Review Focus holds; the check record verifies EXIT=0 (node 1924 pass, 0 fail); only minor polish remains

## Summary
did: install.mjs init and sync take --harness opencode and repeatable --model <tier>=<provider/model>; they generate the 10 .opencode files (8 role-tier agents, commands/step.md, plugins/pipeline.js) from the source commit with the target's .claude/paths.json, list them in the lock's files with harness and model overrides, and sync regenerates, updates or deletes them from the lock
found: the shared reviewer text names .superpowers/sdd, so the paths.json test checks only the frontmatter; generator errors print git's own "does not exist" noise on stderr beside the named path
differs: the target's paths.json is read only when a harness is set (new or locked), so an install without --harness reads nothing new; a malformed paths.json then exits 1
open: none
safe: no guarded scope; no pinned values changed; allowed now admits .opencode/{agents,commands,plugins}/ only, isProtected unchanged
