---
id: F36
title: "Install prints hook lines that work"
kind: step
status: in-progress
order: 47
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-install-prints-working-hook-lines.md
branch: step/F36-install-prints-working-hook-lines
---
## Evidence
- 2026-12-06 — found by the same install trial: `install.mjs init` prints `bash .claude/hooks/<name>` for all three hooks (install.mjs:9, 66-67). Two faults: the path is bare (this repo's own settings.json uses `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/..."`, which works from any directory), and `guard-write-scope.sh` is printed as a settings line although, given no allowed directories, it allows everything and exits 0 (guard-write-scope.sh: `[[ $# -eq 0 ]] && exit 0`); it is meant to be wired per agent with its allowed directories, as the reviewer's frontmatter does (`... guard-write-scope.sh .superpowers/sdd`). Matters for F27, since a stranger follows these lines

## Decisions
- 2026-12-06 — owner — asked for this fix after a study comparing MIA's pipeline with this one (an install trial on a clone of MIA); the study's other ideas were not taken

## Scope
Done when: `init` prints the session-digest and read-log lines in the `$CLAUDE_PROJECT_DIR` form the shipped settings use, and does not print guard-write-scope.sh as a settings.json line: it says the guard is wired per agent with its allowed directories, and shows that form; a test asserts the printed text; CLAUDE.md's install paragraph and docs/quickstart.md match what is printed.
