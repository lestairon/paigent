# Task 3 review: harness contract doc and README Harnesses section

Range: ab9d94e..3c8bb88 (one commit, 3c8bb88). Reviewed from the review package; no hunk was cut off.

## Check

`check-record.mjs verify` reused the implementer's record task-3-check-1.json for tip 3c8bb88: no failed entries, node 1881 pass / 0 fail (core 383 + tools 1498, as the report says); the log tail ends `ℹ fail 0` then `EXIT=0`.

## Pinned values

readme.test.mjs HEADINGS third entry 'What is specific to Claude Code' -> 'Harnesses': named by the plan (Task 3 Step 5). No other pinned value changed. pinned_values_unplanned: none.

## Spec

- Test (Step 1): harness-contract-text.test.mjs checks every item the brief lists: C1-C8 headings in order, Needs / Required (yes|optional) / Claude Code per section, the five `## ` headings, >= 8 checklist lines, the marker lines from fragmentMarkers('claude-code'), the named strings, and the README Harnesses section strings and Prerequisites bullet; section reading skips fences.
- Doc (Step 3): all eight C sections with the content the brief gives; C4 and C5 carry Without it; Prompt fragments shows both markers in a ~~~text block with blank lines around each; Adapter-owned parts names F15; Measures and a nine-item checklist (C1-C8 plus the neutrality test). The split into one-fact bullets follows the brief's "one fact per bullet".
- README (Step 4): three-layer list with the core sentence unchanged, the supported-harnesses sentence, "The Claude Code adapter contains:", the four old bullets unchanged, the two new bullets before the unchanged Prerequisites bullet; install block and Known limits untouched. Five headings kept.

## Claims checked against the code

- guard-write-scope.sh:30 `ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." ...)}"`: two levels above its own path. True.
- read-log.sh:23 falls back to the payload's `cwd`; its header (line 2) names matcher `Read|mcp__codebase-memory-mcp__get_code_snippet`, as do .claude/settings.json:18 and examples/toy/.claude/settings.json:25; install.mjs:12 prints `Read`. True.
- session-digest.sh runs backlog-check --summary then preflight --quiet. True.
- check-record.mjs:49, run-marker.mjs:61, .claude/tools/sdd/repo.ts:26 use `git rev-parse --show-toplevel`; step-measures.mjs:267 `--root` defaults to cwd. True.
- Planner frontmatter guard args `@plans @ledger`, reviewer `@ledger`; saboteur tools Read/Glob/Grep/Bash; planner has no Bash. True.
- Measures "exit 1: not recorded": only partly true, see the finding.

## Findings

critical: none
important: none
minor:
- docs/harness-contract.md:109 says on another harness the measures "find no transcript and exit 1: not recorded". step-measures.mjs:269-275 and close-measures.mjs:233-235 exit 2 ("unreadable directory") when the default transcript root `~/.claude/projects/<checkout>` does not exist, which is the usual case on a harness that never ran Claude Code; exit 1 "not recorded: no transcripts matched" comes only when the directory exists and nothing matches. The wording comes from the brief (Task 3 Step 3, Measures), so the implementer followed the plan; worth correcting when F43 touches the doc ("exit 2 when the transcript directory is absent, exit 1 when no transcript matches; either way not recorded"). — check: soft

Summary check: the five lines match the diff. The differs line is accurate and the split is within the brief's "one fact per bullet".

amend: none
full check: EXIT=0 (record task-3-check-1.json)
range: ab9d94e..3c8bb88
verdict: approved
fault: —
why: every brief item is built and tested, hook and tool claims match the code, full check record verified EXIT=0; one minor exit-code inaccuracy inherited from the brief

## Summary
did: wrote docs/harness-contract.md (C1-C8 each with Needs, Required, Claude Code and, for C4/C5, Without it; Prompt fragments with the marker block; Adapter-owned parts naming F15; Measures; a 9-item conformance checklist), renamed the README section to Harnesses with core/contract/adapter layers, supported harnesses and two new adapter bullets, and added harness-contract-text.test.mjs (5 tests)
found: nothing the plan did not say; graph-optional-text, step-own-scripts-text and artifact-paths-text still pass against the new README; the measures exit 2, not 1, when the transcript directory is absent (doc line 109 follows the brief's "exit 1")
differs: C7's no-project-dir fallbacks are bullets labelled "No project-dir variable:" (one fact per bullet) rather than prose in the Claude Code line; C1, C3, C6 split their Needs/Claude Code text over several bullets
open: none
safe: readme.test.mjs HEADINGS 'What is specific to Claude Code' -> 'Harnesses' (planned, Step 5)
