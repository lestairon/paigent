# Task 4 review

Reviewed range d975af222fc149296f142506b7f826a1810b0c2c..9d64e452328a5d1e4bbc2ceba47f24b61642bebf (one file: study-refs-scan.txt, 4513 lines).

## What I ran

- check-record verify for task 4 exited 1 (clean-at-review: the ledger tree has untracked files); so I ran the plan's full check myself: backlog-check, validate-plan and node --test, 1913 tests pass, 0 fail.
- node scripts/study-refs.mjs --scan from the worktree root at HEAD 9d64e45 (scripts identical to d975af2): exit 0. Its output is byte-identical to the saved file's verbatim part (lines 1 to the `checked:` line). Diffed in the REPL, identical true.
- Figures confirmed: exit 0; no line ends in "reference" (0); class counts 4117/282/45/32/7/3/1 plus 2362 prefixed = 6849 = total; binary skipped 0. "checked: 74 ids": 74 is the number of distinct prefixed ids (recomputed with the library over docs/studies; 2362 prefixed tokens). The CLI prints that line only after the sibling lookup found agent-world, and no "unknown:" line is present. The date and `exit: 0` lines are present.
- Legend checked against scripts/lib/study-refs.mjs: not-prose (non-md files; the extension list csv, json, txt, log, mjs, sh, html, patch matches the scan exactly), metric (S1, S3, S5 in the three named dirs only; all 45 are in those dirs, contexts read, all are metric names), path (7 rows are exactly the names listed), listed (3 rows = scripts/study-refs-leave.json), link (1: layer-labels/study.md:4, link target; its text is prefixed). Counts line adds up. HEAD sha in the legend is correct.

## Independent look for hidden bare references

Looked at: all 125 inline-code-span tokens in 13 md files; all 157 fenced-block tokens in md files (detail read for logic-layer-plans, economy-levers/notes.md, retrial-s19/s32 m5-briefs, trial/m5.md; the tables in model-routing/s50-findings.md, s50-proposal.md and s65-discovery.md are data and were skimmed); all 32 quote, 7 path, 3 listed and 1 link tokens with their lines; samples of the non-md files (s50-check.mjs, classify.mjs, s65-saving.mjs, id-readers.txt, levers-mock.html, analyze.mjs). In all: 15+ study .md files across 11 study directories (logic-layer-plans, recursive-decomposition x3 subdirs, speculation-and-lanes, repeated-work, layer-labels, model-routing, task-wall-clock, economy-levers, spark-cap-stranding, session-ideas, spark-allowance-test).

Result: the inline code spans are commands, paths, branch names, commit subjects and id-format examples (layer-labels is about id forms); nothing there is a prose citation, with one borderline (m5.md:60). The 31 session-ideas blockquote tokens are the owner's verbatim prompts. Hidden citations found: see findings 1 and 3.

## Findings

### Important
- 1. docs/studies/2026-11-24-logic-layer-plans/study.md:181: this blockquote line is not an owner prompt; it is the study's own drafted question to the owner ("Reading layer.md (...) next to the S18 plan header up to ### Context ..., can you follow this?"). Its S18 is a bare agent-world item citation in the study author's prose, hidden by the quote class. The plan's ruling (c) says blockquotes are the owner's verbatim prompts and counts 31 tokens; the scan shows 32, so the commit contradicts the plan's own count, and the legend line "quote 32: blockquote lines (the owner's verbatim prompts)" is false for one of them. S18 is already among the 74 prefixed ids, so after a fix the counts become quote 31, prefixed 2363, total 6849, and "checked: 74 ids" stays. Scope: the fix edits docs/studies/2026-11-24-logic-layer-plans/study.md, which is outside Task 4's Files and a Task 3 deliverable (Task 3 is complete); the orchestrator must authorize that study-file edit (then re-run the scan and regenerate the evidence file) or record line 181 as left by ruling and correct the legend to say so. — check: soft
- 2. The evidence file claims more than the scan shows: "No line above ends in \"reference\": no bare agent-world item reference is left in docs/studies." The scan shows only that no token is classed reference. Bare citations remain by ruling inside fences, blockquotes and non-md files (session-ideas/study.md blockquotes, the quoted layer.md at logic-layer-plans/study.md:34,68,74,90, code comments in scripts such as analyze.mjs:199). F5's clause cites this file, so the sentence should say "no token is classed reference; the leave-bare classes below are deliberate". The code legend (282: "commands such as /step S26, quoted paths") also understates what fences hold: quoted spec text and a draft item body (finding 3). — check: soft
- 3. summary open: says "none", but the legend overclaims (finding 2) and logic-layer-plans/study.md:181 holds a bare S18 hidden by the quote class (finding 1). — check: soft

### Minor
- 4. docs/studies/2026-12-03-economy-levers/notes.md:268 (fenced draft item text): "so the S13 repro asserts on its own build again" cites agent-world:S13 (the same study family prefixes S13 at spark-cap-stranding/report.md:28), bare, hidden by the fence. Left by ruling (c) (fences), so minor; name it in the legend as a known fenced case, or prefix it with finding 1. Borderline of the same kind, left by ruling: recursive-decomposition/trial/m5.md:60 `S9/P2` returns 404 (an id as an argument, in code). — check: soft
- 5. summary found: true as far as it goes (link class is a link target; path 7 are file or branch names), but it misses that the quote class holds one study-authored line and that fences hold bare prose ids (findings 1 and 4). — check: soft

critical: none
important: findings 1, 2, 3
minor: findings 4, 5

pinned_values_unplanned: none (no hash or cap constant changed; the counts match the task text)

full check: EXIT=0
amend: none
range: d975af222fc149296f142506b7f826a1810b0c2c..9d64e452328a5d1e4bbc2ceba47f24b61642bebf
verdict: changes_requested
fault: input
why: scan and all figures verified, but ruling (c) counted 31 owner-prompt quotes where the scan has 32 (logic-layer-plans/study.md:181 is study-authored with a bare S18) and the legend overclaims that no bare reference is left

## Summary
did: saved the --scan output at HEAD d975af2 as the evidence file for F5's studies clause: exit 0, no reference class, 74 ids checked against agent-world, class counts summing to 6849, plus a legend naming each leave-bare class and its count
found: the link class (1) is a link target, its text in layer-labels/study.md:4 is already prefixed; path 7 are file or branch names only; but quote 32 holds one study-authored line (logic-layer-plans/study.md:181 S18), and fences hold quoted spec and draft-item prose with bare ids (economy-levers/notes.md:268 S13)
differs: none
open: the legend overclaims "no bare agent-world item reference is left in docs/studies"; one bare S18 citation hidden by the quote class
safe: none beyond: no agent-world writes, no pinned values changed, one file committed

## Re-review 1

Range 9d64e45..7ee6280 (one commit, 7ee6280). Checks run by me:
1. Commit contents: `git diff --name-status` shows exactly two files, docs/studies/2026-11-24-logic-layer-plans/study.md and .superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt. On the study file, a word diff shows exactly `-S18` / `+agent-world:S18` on line 181; nothing else on the line or in the file.
2. Whole-range docs diff b08c551..HEAD: 60 docs/studies files, all .md, none non-md. With both sides written to disk by shell redirect and stripped of "agent-world:", 0 files differ; insertions 2363; the old side holds 0 occurrences of "agent-world:". (My first pass over this with the REPL's .text() showed 2 differing files, study.md of 2026-11-27-pipeline-measures and 2026-11-28-task-size, both only by a trailing newline that .text() trimmed on one side; `git diff` shows both files end in a newline on both sides and only agent-world: insertions. The same artefact the implementer names; I reproduced it.)
3. `node scripts/study-refs.mjs --scan` at HEAD: exit 0, stderr empty, quote 31, prefixed 2363, total 6849, "checked: 74 ids against agent-world". Its output equals the verbatim part of study-refs-scan.txt byte for byte (the file adds one blank separator line before the legend). Dry-run `node scripts/study-refs.mjs`: exit 0, "total: 0 changed lines (dry-run, nothing written)".
4. Legend: claims only that no token is classed reference and that the listed classes are deliberately bare; says plainly it does not show that no bare citation exists in docs/studies. Arithmetic 4117+282+45+31+7+3+1 = 4486, plus 2363 = 6849 holds. The four named cases are real and classed as stated: economy-levers/notes.md:268 (bare S13 in a fenced draft item), trial/m5.md:60 (S9/P2, code span, scan class code), logic-layer-plans/study.md:34,68,74,90 (scan class code). I read all 31 remaining quote-class lines: every one is in session-ideas/study.md (lines 216-497) and is the owner's voice (questions and instructions), so the ruling's 31 is now exact.
5. Report: the harness-artefact sentence is accurate in substance (I hit the same trimmed-newline artefact). One overstatement: it says the earlier run over-reported "in every file"; the effect I reproduced hit only 2 of 60 files. Cosmetic, minor. The report's first section still shows the pass-1 figures (quote 32, prefixed 2362, "open: none") but is labelled as the original pass and followed by the fix-round section, so it is not misleading.
6. Tool-call volume: nothing in the commit suggests a wrong or repeated action. It holds the one-line edit and the regenerated evidence file only, with no stray ledger files, no script or classifier change (scripts/ untouched in the range). The report shows the bulk of the effort was re-verifying a 60-file, 2363-insertion rewrite by two independent mechanical checks and one repeated check after the newline artefact. I cannot see the transcript, so I cannot rule out redundant calls, but the output shows no sign of damage.

First-pass findings: 1 (study.md:181) resolved by the one-line prefix; 2 (legend overclaim) resolved; 3 (summary open: none) resolved, the new open: none is now true; 4 (notes.md:268, m5.md:60) resolved, both named in the legend; 5 (found: line) resolved, the new found: names the quote, fence and code cases.
Summary check: did, found, differs, open and safe match the diff and the scan. "differs" correctly records the Task 4 files-list extension the orchestrator ruled.

### Critical
none
### Important
none
### Minor
- report says the earlier over-report was "in every file"; it affected 2 of 60 files — check: soft

critical: none
important: none
minor: report wording "every file" (cosmetic)

pinned_values_unplanned: none (counts 31 / 2363 / 6849 / 74 match the ruling and the plan's rewrite; no hash or cap changed)

full check: EXIT=0
amend: none
range: 9d64e452328a5d1e4bbc2ceba47f24b61642bebf..7ee6280339cf8bf5da96b24f4515a8f965d934c1
verdict: approved
fault: —
why: one-line S18 prefix is exact, 60-file rewrite shows 0 differences and 2363 insertions, scan is byte-identical to the evidence file, legend now claims only what the scan shows, full check EXIT=0 with 1913 tests

## Summary
did: prefixed the one study-authored bare S18 at logic-layer-plans/study.md:181 (agent-world:S18) and rewrote the evidence file from a fresh --scan (exit 0, quote 31, prefixed 2363, total 6849, 74 ids checked) with a legend that claims only that no token is classed reference and names each deliberately bare class, count and rule
found: the quote class held one study-authored line (study.md:181), and the earlier legend overclaimed that no bare reference was left; bare ids remain by ruling in fences (economy-levers/notes.md:268 S13), code (trial/m5.md:60 S9/P2) and non-md files
differs: Task 4 files list extended by this fix to the one study .md file, as the orchestrator ruled
open: none
safe: no agent-world writes, no pinned values changed, 2 files committed, mechanical diff check 0 differences, 2363 insertions
