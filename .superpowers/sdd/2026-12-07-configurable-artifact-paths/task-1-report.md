# Task 1 report

Commit de18585. Focused test green; full check EXIT=0 (task-1-check-1.log).
Normalisation: strips leading ./, trailing and doubled slashes; rejects absolute, '..', empty (incl. "./"), non-string, unknown key, malformed JSON, non-object. Errors start with the key name.

## Summary
did: added core reader .claude/core/lib/artifact-paths.mjs (DEFAULT_PATHS frozen, CONFIG_FILE, parseArtifactPaths, artifactPaths) with tests for defaults, one-key override, normalisation and every rejection
found: none beyond the brief
differs: none
open: none
safe: none
