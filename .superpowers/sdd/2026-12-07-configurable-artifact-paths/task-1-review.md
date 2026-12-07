# Task 1 review: artifact-paths reader

The diff matches the brief: the four exports match Interfaces, defaults are exact and frozen, only node:fs and node:path are used, and the core imports nothing from tools. Every rejection the brief lists has a test, and each test asserts that the error names the key. Malformed JSON cannot name a key, so its error names the JSON instead, which is acceptable. artifactPaths throws an Error naming the file.

## Findings
critical: none
important: none
minor:
- Backslash-to-slash normalisation and the Windows drive-letter rejection (.claude/core/lib/artifact-paths.mjs:16-17) have no test — check: soft

pinned_values_unplanned: none

full check: EXIT=0 (record task-1-check-1.json)
amend: none
range: 76e3dce..de18585
verdict: approved
fault: —
why: approved; reader matches Interfaces, all listed rejections tested, check record verified EXIT=0 (1812 pass)

## Summary
did: added core reader .claude/core/lib/artifact-paths.mjs (DEFAULT_PATHS frozen, CONFIG_FILE, parseArtifactPaths, artifactPaths) with tests for defaults, one-key override, normalisation and every rejection
found: none beyond the brief
differs: none
open: none
safe: none
