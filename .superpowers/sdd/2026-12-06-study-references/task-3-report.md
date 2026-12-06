# Task 3 report

Worktree .worktrees/F34-study-references, base b08c551, commit da4f713 "F34: prefix agent-world item references in docs/studies".

- Dry-run: 1187 changed lines (1187 "+" and 1187 "-"), 60 .md files, 0 binary skipped; dry-run insertion count (agent-world: in + lines minus - lines) 2358.
- --apply exit 0: "1187 changed lines, 60 files written". Second dry-run: "total: 0 changed lines".
- git diff --name-only HEAD -- docs/studies equalled the dry-run file list (60, all .md); no ?? lines under docs/studies.
- Brief's mechanical check (agent-world: stripped from new side, compared with HEAD): "differences: 0 insertions: 2358".
- Spot checks: returns-and-orchestrator.md:94 keeps bare S1 (agent-world:S25 prefixed); session-ideas/study.md:575 keeps bare S1/S10; no agent-world:S1/S3/S5 in the three economy studies.
- Full check (backlog-check, validate-plan, node --test): EXIT=0, 1911 pass 0 fail, log task-3-check-1.log, record task-3-check-1.json written (key 9f5217aa...).
- Commit: staged by path only (git diff --cached --name-only empty before, 60 .md after); git show --name-only HEAD lists the same 60 files; nothing else swept in.
- Read-only --scan after commit: exit 0, prefixed 2358, code 282, quote 32, metric 45, path 11, link 1, listed 3, not-prose 4117, total 6849; "checked: 74 ids against agent-world".

## Summary
did: ran scripts/study-refs.mjs dry-run (1187 changed lines, 60 .md files), --apply, then a second dry-run (total 0); docs/studies now writes every agent-world item reference as agent-world:S<n> (2358 insertions), commit da4f713
found: the plan's Step 2 compares "insertions" with the dry-run total, but the dry-run counts lines (1187) and the check counts insertions (2358); the dry-run's own + lines minus - lines give 2358 too, so the two agree; after the commit --scan exits 0, prefixed 2358, checked 74 ids against agent-world (no unknown), listed 3, no bare reference
differs: none (only the plan's wording gap, lines against insertions, above)
open: none
safe: no agent-world writes, no hand edits, no pinned values changed; 60 files staged by path from the dry-run list, git show --name-only HEAD lists exactly those 60 .md files and nothing else; ledger files stayed untracked

## Fix round 1

The classifier's path rule no longer treats a `-<lowercase>` suffix as a path: a token is a path only when its word carries a file extension after it (`S43-slug.md`, `pane-S32.txt`, `pane-S19-2.txt`) or a `/` before it (`step/S50-routing-reversal-check`, `.worktrees/S9-...`). Link text is a reference: the word is cut at `](`, so `[S52](...S52-layer-labels.md)` prefixes the text and leaves the target bare. Checked against all 11 former path tokens: exactly 4 moved (replay.md:149 S18-style, speculation-and-lanes/study.md:181 S15-sized, returns-and-orchestrator.md:162 S25-sized, layer-labels/study.md:4 [S52]); the other 7 stay path. Re-applied with the committed script: dry-run 4 lines, apply, second dry-run total 0; --scan exit 0 (prefixed 2362, path 7, checked 74). Diff check b08c551..worktree: differences 0, insertions 2362. Full check EXIT=0, 1913 pass (1911 + 2 new tests); record task-3-check-2. Commit d975af2: scripts/lib/study-refs.mjs, the test file and the 4 study .md files only.

## Summary
did: 60 study .md files prefixed with agent-world: (2362 insertions: 2358 in da4f713, 4 in d975af2); the path rule now needs an extension or a '/', link text is a reference; dry-run 0, scan exit 0 with path 7, diff check 0 differences
found: the earlier "no bare reference" was wrong: S18-style (replay.md:149), S15-sized (study.md:181), S25-sized (returns-and-orchestrator.md:162) and [S52] link text (layer-labels/study.md:4) were hidden as class path; now prefixed
differs: path rule departs from the plan's -<lowercase> slug ruling, as the review asked; [S52] link text ruled a reference
open: the earlier open: none was wrong (four citations were bare); after this round none
safe: no agent-world writes, no pinned values changed, 6 files committed, progress.md and ledger left unstaged
