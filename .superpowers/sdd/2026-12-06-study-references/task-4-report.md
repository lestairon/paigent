# Task 4 report

Ran `node scripts/study-refs.mjs --scan` from the worktree root at HEAD d975af2 (no code change since Task 3's fix round): exit 0, no `reference` class, `checked: 74 ids against agent-world`, per-class counts 4117 not-prose + 282 code + 45 metric + 32 quote + 7 path + 3 listed + 1 link + 2362 prefixed = 6849 = the scan's total. Saved verbatim in `.superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt`, followed by a legend of the leave-bare classes with their counts (a path/code/quote/metric/listed/link/not-prose reader's key), the date and a last line `exit: 0`. The legend states only what the scan's figures and the rulings show.

Full check (task-4-check-1.log): EXIT=0, 1913 tests pass; check record written (pass 1).
Commit holds only the evidence file; nothing else swept in (ledger logs, progress.md and other untracked files left unstaged).

## Summary
did: saved the --scan output at HEAD d975af2 as the evidence file for F5's studies clause: exit 0, no reference class, 74 ids checked against agent-world, class counts summing to 6849, plus a legend naming each leave-bare class and its count
found: the link class (1) is a link target, its text in layer-labels/study.md:4 is already prefixed; path 7 are file or branch names only
differs: none
open: none
safe: no agent-world writes, no pinned values changed, one file committed

## Fix round 1 (review task-4-review.md, fault: input)

Orchestrator ruling: docs/studies/2026-11-24-logic-layer-plans/study.md:181 is a blockquote the study author wrote as a question to the owner, not an owner prompt; its bare S18 is an agent-world citation hidden by the quote class. One exact-string edit changed that line from "the S18 plan header" to "the agent-world:S18 plan header" (git diff: one line changed in that file, nothing else on it). The classifier and scripts are untouched. The Task 4 files list is extended by this fix to that one study file.

Re-run: dry-run total 0 (the prefixed token is class prefixed, so the edit survives a re-run); --scan exit 0 with quote 31, prefixed 2363, total 6849, "checked: 74 ids against agent-world", no unknown. The evidence file was rewritten from that fresh scan (verbatim, then a new legend): the legend no longer says no bare reference is left; it says the scan classifies no token as a bare reference and lists each deliberately bare class with count and rule (not-prose 4117, code 282 incl. economy-levers/notes.md:268 bare S13 and the borderline S9/P2 at trial/m5.md:60, metric 45, quote 31, path 7, listed 3, link 1), and records that the quote class held one study-authored line (study.md:181), now prefixed, after which the ruling's 31 is exact.

Mechanical check over b08c551 to the working tree, docs/studies, 60 .md files: stripping "agent-world:" from both sides, 0 differences; insertions 2363 (2362 before this round, plus 1). Also checked as worded in the ruling, stripping /agent-world:(?=S\d)/ from the new side only and comparing it with the old side read byte-safe from git: 0 differences, and the old side (b08c551) holds 0 occurrences of "agent-world:" in these 60 files. (An earlier run of this check over-reported differences in every file because the REPL's .text() trimmed the final newline of the git show output; it was a harness artefact, not a content difference.) The saved scan output was also re-run at HEAD 7ee6280 and is byte-identical to the evidence file up to the legend (exit 0).

Full check (task-4-check-2.log): EXIT=0, 1913 tests pass; check record written (pass 2).
Commit holds only docs/studies/2026-11-24-logic-layer-plans/study.md and the evidence file; ledger logs, reports and progress.md left unstaged.

## Summary
did: prefixed the one study-authored bare S18 at logic-layer-plans/study.md:181 (agent-world:S18) and rewrote the evidence file from a fresh --scan (exit 0, quote 31, prefixed 2363, total 6849, 74 ids checked) with a legend that claims only that no token is classed reference and names each deliberately bare class, count and rule
found: the quote class held one study-authored line (study.md:181), and the earlier legend overclaimed that no bare reference was left; bare ids remain by ruling in fences (economy-levers/notes.md:268 S13), code (trial/m5.md:60 S9/P2) and non-md files
differs: Task 4 files list extended by this fix to the one study .md file, as the orchestrator ruled
open: none
safe: no agent-world writes, no pinned values changed, 2 files committed, mechanical diff check 0 differences, 2363 insertions
