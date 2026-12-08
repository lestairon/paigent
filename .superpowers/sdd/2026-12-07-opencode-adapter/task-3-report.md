# Task 3 report: OpenCode plugin

Created .claude/adapters/opencode/plugins/pipeline.js (one export, PipelinePlugin) and .claude/tools/tests/opencode-plugin.test.mjs (8 tests: the brief's 7 cases, plus a digest script that exits non-zero adds nothing).

- Args are captured by callID in before (mapped tools only) and deleted in after; input.args is the fallback.
- readRow and logPath are imported once, lazily, inside a try; a failed import is cached as null.
- The digest runs once per plugin instance (one per process), cached, and is appended once per sessionID only when bash exits 0 with non-empty stdout.
- Every hook step is in try/catch. A mutant that dropped the per-session mark made the test fail.
- Full check: task-3-check-1.log, EXIT=0 (node 1520 tests in the tools run), record written.

## Summary
did: the OpenCode plugin logs read and code-snippet tool results through read-log.mjs (readRow, logPath) to the main checkout's reads.jsonl, and appends the backlog digest once per session to the first tool result
found: nothing the plan lacked; the tests passed on first run because test and plugin were written together, and a mutant dropping the once-per-session mark was caught
differs: none
open: none
safe: no guarded scope; no pinned values changed
