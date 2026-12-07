---
id: F36
title: "Install prints hook lines that work"
kind: step
status: closed
order: 47
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-install-prints-working-hook-lines.md
branch: step/F36-install-prints-working-hook-lines
commit: ee22df0
---
## Evidence
- 2026-12-06 — found by the same install trial: `install.mjs init` prints `bash .claude/hooks/<name>` for all three hooks (install.mjs:9, 66-67). Two faults: the path is bare (this repo's own settings.json uses `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/..."`, which works from any directory), and `guard-write-scope.sh` is printed as a settings line although, given no allowed directories, it allows everything and exits 0 (guard-write-scope.sh: `[[ $# -eq 0 ]] && exit 0`); it is meant to be wired per agent with its allowed directories, as the reviewer's frontmatter does (`... guard-write-scope.sh .superpowers/sdd`). Matters for F27, since a stranger follows these lines
- 2026-12-06 — 2026-12-06 — built: commits d770860..306a408 on step/F36-install-prints-working-hook-lines (T1 9434323..c21c609, T2 c21c609..ec54890, plan rev 1 11f1888); measures: 7 agents, actions/turn reviewer 2.47, implementer 2.44, planner 1.75, 0 re-writes, attempts 3, orchestrator 8 wait-only of 21 turns; [progress.md](.superpowers/sdd/2026-12-06-install-prints-working-hook-lines/progress.md)
- 2026-12-06 — merged to main as 6aff48f (no push); status closed
- 2026-12-07 — commit remapped 6aff48f → ee22df0: 6aff48f is not in this repository (history rewritten after it was recorded); ee22df0 is the merge with the same subject

## Decisions
- 2026-12-06 — owner — asked for this fix after a study comparing MIA's pipeline with this one (an install trial on a clone of MIA); the study's other ideas were not taken
- 2026-12-06 — ruling — T2 plan amended after review: toy-example.test.mjs required-hook list re-pinned (three names to session-digest.sh, read-log.sh) and a negative guard assertion added; why: the plan's own ruling removes the toy settings' no-op PreToolUse guard, so the test could not stay unchanged; the reviewer judged the re-pin necessary and sound; cost if wrong: restore one JSON block and the test's old list
- 2026-12-06 — ruling — printed hook text fixed in the plan: session-digest and read-log lines in the $CLAUDE_PROJECT_DIR form with escaped quotes, read-log matcher Read only, guard-write-scope.sh described as per-agent with allowed directories; why: matches this repo's settings.json; the extra MCP matcher names a server another project may not have and the shipped set stays generic; cost if wrong: one string in install.mjs and its test
- 2026-12-06 — ruling — examples/toy/.claude/settings.json drops its no-op PreToolUse guard-write-scope.sh entry; why: the same do-nothing line this item fixes; the quickstart says the toy wires what init prints; cost if wrong: restore one JSON block

## Scope
Done when: `init` prints the session-digest and read-log lines in the `$CLAUDE_PROJECT_DIR` form the shipped settings use, and does not print guard-write-scope.sh as a settings.json line: it says the guard is wired per agent with its allowed directories, and shows that form; a test asserts the printed text; CLAUDE.md's install paragraph and docs/quickstart.md match what is printed.
