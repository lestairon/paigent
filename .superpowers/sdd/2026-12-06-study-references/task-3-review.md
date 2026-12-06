# Task 3 review: Rewrite docs/studies

Range b08c55154eb63f38ae990e23f5bc7171188a7cab..da4f713c34c88e78ae73f022970da373442d0123 (commit da4f713).

## What I ran

My own scripts (not the implementer's): `verify-t3.mjs` and `verify-t3-bare.mjs` in this ledger dir.

1. Paths: `git diff --name-only` over the range lists 60 files, all `docs/studies/**.md`; `--name-status` has only `M` lines; no other path.
2. Content: a character-aligned walk of old (base) against new (tip) text per file: every difference is an inserted `agent-world:`; 0 files differ; also strip-and-compare (remove every `agent-world:` from both sides) equal for all 60. Pre-existing `agent-world:` in the base texts: 0. Total insertions: 2358 (the implementer's number is right).
3. Placement: every one of the 2358 insertions is followed by `S<digit>`; none sits on a fence line or inside a fenced block, on a blockquote line, inside an inline code span (backtick parity), inside a markdown link target or a URL. Detector found 0 bad. 1187 inserted lines examined by the detector; I read 42 of them across 24 files: headings (`# agent-world:S18 split during planning`, `### agent-world:S19/T1`), table rows (retrial-s19/results-2.md:12 and :38, recursive-decomposition/study.md:263, trial/results.md:20), list items, numbered items, a nested list (command-batching/study.md:139), lines with inline code beside a prefix (316 such lines, e.g. the `Depends on` row of adapt.md:158), ranges (`agent-world:S26-agent-world:S31`, `agent-world:S21-agent-world:S25`, `agent-world:S63-agent-world:S65 under agent-world:S34`), record and task suffixes (`agent-world:S19-D2`, `agent-world:S19/T4`).
4. Leave-bare: returns-and-orchestrator.md:94 has `S1 compacted between agent-world:S25's plan and T1` (S1 bare, S25 prefixed); session-ideas/study.md:575 keeps `S1/S10` bare; `git grep "agent-world:S[135]\b"` over the three economy studies prints nothing (zero matches; its exit 1 is the no-match case).
5. Scan (read-only): `node scripts/study-refs.mjs --scan` exit 0; classes prefixed 2358, code 282, quote 32, metric 45, path 11, link 1, listed 3, not-prose 4117, total 6849 (sums); `checked: 74 ids against agent-world`, no unknown (siblingLookup, sibling present). The 4 economy `S1/S3/S5` tokens the plan measured above 45 (49 in the plan) sit in code spans (economy-levers/notes.md:269, :271), so 45 + 4 = 49.
6. Second dry-run: `total: 0 changed lines`; `git status` of docs and scripts clean after my runs.
7. 1189 versus 1187: `git diff --stat` (default algorithm) shows 1189 insertions and deletions; `--diff-algorithm=minimal` shows 1187, equal to the dry-run. The 2-line gap is diff alignment, not content (item 2 proves content).

## The check, and the plan's wording

The plan's Step 2 command is sound as a content check: it strips only `agent-world:` before `S<digit>` from the new side and compares with HEAD, so any other byte difference prints DIFF; it counts net insertions (2358, agreeing with my aligned count and with the dry-run's per-token count). It has two limits, both covered elsewhere: it uses `git diff --name-only HEAD`, so it only works before the commit (the implementer ran it before; I reran it over the range), and it cannot see placement (code, quotes, paths), which the scan and my placement check cover. The plan's Review Focus and Step 2 say the insertions "equal the dry-run total", but the dry-run total is changed lines (1187), not insertions (2358): a plan wording defect (minor), not a work defect.

## Findings

- important: three citations of agent-world items in prose stay bare because the plan's path rule (`-<lowercase>` right after the token) takes them as paths: speculation-and-lanes/replay.md:149 "S18-style tool steps", speculation-and-lanes/study.md:181 "S15-sized tasks", context-reuse/returns-and-orchestrator.md:162 "S25-sized step". They are references to agent-world:S18, S15 and S25 (the same sentence at replay.md:149 prefixes S18 two words later). The slug rule was meant for `S9-v0-e-world-substance`; Review Focus and rulings name only file names (`pane-S19.txt`, `pane-S19-2.txt`, `pane-S32.txt:11`) and the worktree slug, not `-style` or `-sized`. The commit follows the plan, so the defect is in the ruling and in Task 1's classifier (`scripts/lib/study-refs.mjs` isPath). Effect: the item's Done when ("every reference ... is written agent-world:S<n>") is not met, and the scan reports them as class `path` and exits 0, so it cannot catch them: Task 4 would record green evidence over four bare citations. A leave entry cannot fix it (`listed` stays bare). The fix is a library rule change with a test (a lone `-<lowercase word>` slug is a path only with a further hyphen segment or a file extension, or an explicit `-style`/`-sized` suffix is a reference), then `--apply` again (idempotent: it would add only these insertions) and a new Task 3 diff check. — check: soft
- minor: layer-labels/study.md:4 "Backlog item: [S52](../../../.claude/backlog/items/S52-layer-labels.md)." The link text `S52` is classed `path` by the word rule (the word carries `.md`), so it stays bare; it is arguably a citation of agent-world:S52 (link target must stay). Rule on it together with the finding above. The other `path` tokens are real file or branch names and are right: pane-S19.txt, pane-S19-2.txt, pane-S32.txt (retrial-s19/results.md:25, results-2.md:23-24, retrial-s32/results.md:26, 27, 87) and `step/S50-routing-reversal-check` (model-routing/s50-findings.md:3). — check: soft
- minor: plan wording: Step 2 and the Review Focus compare the check's insertion count with the dry-run total, which counts lines (1187 against 2358 insertions). A plan defect to record; the check is sound. — check: soft
- summary found: "no bare reference" is not true of the real text (the three citations above, and `[S52]`): it is true only of the scan's `reference` class. — check: soft
- summary open: "none" is wrong: the four tokens above are left bare and the scan cannot show them. This is a wrong `open:` line. — check: soft
- note task-4-prep line "--scan after commit": accurate as output (exit 0, counts, checked 74), but a reader would take it as proof that no reference is bare; it does not say that 11 `path` tokens include 4 citations. Task 4's plan text asks only for "no `reference` line", which would pass. — check: soft

critical: none
important: the path-rule misses (S18-style, S15-sized, S25-sized); summary open and found lines
minor: [S52] link text; plan wording lines against insertions; note line

pinned_values_unplanned: none (the counts 1187, 2358, 60, 74 are results, not caps or hashes; the plan pins no count for Task 3 beyond "equal the dry-run total")

full check: EXIT=0 (record task-3-check-1.json)
(check-record verify exit 0: reuse true, failed none; node 1911 pass, 0 fail; log tail EXIT=0)
amend: none
range: b08c55154eb63f38ae990e23f5bc7171188a7cab..da4f713c34c88e78ae73f022970da373442d0123
verdict: changes_requested
fault: input
why: mechanics all pass (0 differences, 2358 insertions, scan exit 0, dry-run 0), but the plan's path rule leaves three item citations bare (S18-style, S15-sized, S25-sized) that the scan hides as path
## Summary
did: scripts/study-refs.mjs --apply rewrote 60 .md files under docs/studies (1187 changed lines, 2358 insertions of agent-world: before S<n>); a second dry-run gives total 0; verified by an independent aligned diff (0 differences), placement check (0 in code, quotes, links) and the scan (exit 0, 74 ids checked)
found: the plan compares an insertion count with the dry-run's line total (1187 lines, 2358 insertions; plan wording); the path rule leaves three prose citations bare (S18-style, S15-sized, S25-sized) plus the link text [S52], all hidden by class path in a scan that exits 0
differs: none from the plan; the plan itself falls short of the item's Done when for those four tokens
open: the four bare citations need a classifier rule change with a test, a re-apply and a new Task 3 diff check before Task 4 records scan evidence
safe: no agent-world writes, no pinned values changed, 60 .md files only, ledger files stayed untracked; reviewer scripts only under the ledger dir

## Re-review 1

Range da4f713c34c88e78ae73f022970da373442d0123..d975af222fc149296f142506b7f826a1810b0c2c (commit d975af2).

### What I ran

My own scripts in this ledger dir: verify-t3-r1.mjs (classifier comparison), verify-t3-r1-md.mjs (docs diff over the whole task range), plus the existing verify-t3.mjs.

1. Fix commit files: `git diff --name-only da4f713 d975af2` lists 6 files: scripts/lib/study-refs.mjs, .claude/tools/tests/study-refs.test.mjs and the four docs/studies .md files (speculation-and-lanes/replay.md, study.md; context-reuse/returns-and-orchestrator.md; layer-labels/study.md), each with 1 changed line in the docs. Nothing else. Working tree of docs, scripts and .claude is clean (only the ledger's progress.md is modified, unstaged).
2. Whole Task-3 range b08c551..d975af2: the docs part is 60 files, all docs/studies/**/*.md (no A, D or R status; 62 M lines in total, the two others being the library and its test, which the fix round's own commit changes). Stripping every `agent-world:` from both sides makes all 60 equal: 0 differences; pre-existing `agent-world:` in the base texts 0; insertions 2362 (2358 in da4f713 plus 4).
3. The 11 formerly path-class tokens, each classed by the old library (da4f713) and the new one over the same da4f713 text: four moved path -> reference (replay.md:149 S18 "S18-style"; speculation-and-lanes/study.md:181 S15 "S15-sized"; returns-and-orchestrator.md:162 S25 "S25-sized"; layer-labels/study.md:4 S52 "[S52](...)" link text) and are now prefixed at the tip. The seven that stay path are file or branch names: pane-S19-2.txt (results-2.md:23, :24), pane-S19.txt (results.md:25), pane-S32.txt (retrial-s32/results.md:26, :27, :87), step/S50-routing-reversal-check (s50-findings.md:3). Total 4 + 7 = 11.
4. Classifier drift over all 155 files under docs/studies (token by token, same text): old against new on the da4f713 text: counts prefixed 2358, code 282, quote 32, not-prose 4117, listed 3, link 1, metric 45 identical; path 11 -> 7, reference 0 -> 4; the only per-token class changes are those four (no position or length difference). New library on the d975af2 text: prefixed 2362, path 7, reference 0, all else unchanged; the old library on the d975af2 text gives the same counts, so the two rules agree on the tip. So no real file name or path (S43-slug.md, pane-*.txt, a token with "/") became a reference, and nothing else moved.
5. Library: still pure (no import, require, process or fs in scripts/lib/study-refs.mjs; the fix diff there is 5 lines in isPath: the `-<lowercase>` clause removed, the word cut at `](`). Dry-run `node scripts/study-refs.mjs`: exit 0, "total: 0 changed lines" (idempotent). `--scan`: exit 0; classes prefixed 2362, code 282, quote 32, metric 45, path 7, link 1, listed 3, not-prose 4117, total 6849 (sums); "checked: 74 ids against agent-world" (found through siblingLookup, no unknown).
6. New tests (study-refs.test.mjs lines 151-163): "S18-style", "S15-sized", "S25-sized" are rewritten with the prefix; S43-slug.md, pane-S32.txt and step/S50-routing-reversal-check (a "/" path) stay path; the link-text test rewrites [S52] and leaves the target bare. Against the old library these assertions would fail (it classes all four as path), so they discriminate.
7. Dead variables: the editor's `pre` at study-refs.test.mjs:134 is still declared and never read. A crude single-occurrence scan of the test file, scripts/lib/study-refs.mjs and scripts/study-refs.mjs finds no other (the only other single hit, STEPS, is inside a test string). It is the only one.

### The first pass's findings

Resolved, none left open: first-pass #1 (the three prose citations, S18-style, S15-sized, S25-sized) is prefixed in d975af2 and tested, and the scan's path class now holds file and branch names only; first-pass #2 (link text [S52]) is ruled a reference, the link target stays bare; first-pass #4 (the task-4 prep note) now states the path class as 7 file or branch names, lists them (1 + 2 + 3 + 1 = 7, matching item 3) and says the old class hid 4 bare citations, and its counts (2362, 6849, 74, "differences: 0 insertions: 2362") match my runs, so no note line is wrong; the implementer's did, found, differs and safe lines are right (6 files committed; progress.md and the ledger unstaged), and its open line holds for the deliverable.

Findings that remain (both minor, neither blocks):
- minor: first-pass #3, the plan wording comparing the insertion count with the dry-run line total, is not resolved and is not this task's to fix (the plan file is untouched); ruling (c) in the plan's ledger also still names the `-<lowercase>` slug rule that the library no longer has, and no real token needs it (item 4) — check: soft
- minor: `pre` is unused at study-refs.test.mjs:134 (from Task 1), unchanged, the only dead variable — check: soft

critical: none
important: none
minor: plan wording and ruling (c) text (planner's); dead variable `pre` (Task 1)

pinned_values_unplanned: none (2362, 7, 6849, 74 are results, not caps or hashes)

full check: EXIT=0
(my own run: backlog-check, validate-plan and node --test; 1913 tests, 1913 pass, 0 fail; log tail EXIT=0)
amend: none
range: da4f713c34c88e78ae73f022970da373442d0123..d975af222fc149296f142506b7f826a1810b0c2c
verdict: approved
fault: —
why: the four bare citations are now prefixed, the old path class splits 4 moved and 7 true file or branch names, 0 differences and 2362 insertions over the range, scan exit 0, full check EXIT=0 with 1913 pass
## Summary
did: 60 study .md files prefixed with agent-world: (2362 insertions: 2358 in da4f713, 4 in d975af2); the path rule now needs an extension or a '/', link text is a reference; dry-run 0, scan exit 0 with path 7, diff check 0 differences
found: the earlier "no bare reference" was wrong: S18-style (replay.md:149), S15-sized (study.md:181), S25-sized (returns-and-orchestrator.md:162) and [S52] link text (layer-labels/study.md:4) were hidden as class path; now prefixed
differs: path rule departs from the plan's -<lowercase> slug ruling, as the review asked; [S52] link text ruled a reference
open: none
safe: no agent-world writes, no pinned values changed, 6 files committed, progress.md and ledger left unstaged
