# Task 1 review

Range 1d5bd9a..e5283d5; files: scripts/lib/study-refs.mjs (145), .claude/tools/tests/study-refs.test.mjs (125). Only the two planned files.

## Checks run
- Full check run by the reviewer from the worktree root: 1881 pass, 0 fail, EXIT=0. The implementer's log says 1899 tests; the count differs but both pass.
- (1) Counts on the real tree (read-only probe .superpowers/sdd/2026-12-06-study-references/probe-t1.mjs): narrow regex over md/mjs/csv/json/txt/sh gives 6685 tokens in 102 files, 86 ids. This matches the plan. Wide tokens over all 155 files: 6849, of which reference 2268, not-prose 4117, code 374, quote 32, metric 45, path 11, link 1, listed 1.
- (2) Over every study .md: rewrite is idempotent (0 files change on a second run). Stripping agent-world: from the new text gives back the old text in every file (0 diffs). 2268 insertions. No pane-agent-world:S19 style insertion was found.
- (3) Blockquote, fence, link-target and path classes behave as the plan says on the real lines checked (pane-S19-2.txt, pane-S32.txt's, pane-S32.txt:119, link ](…S52-layer-labels.md)). Inline code: see the finding below.
- (4) The lib is pure: it has no imports and no fs or process use.
- (5) PREFIX is a read-only string constant equal to the inserted text. It is harmless and useful to Task 2.

## Findings
critical: none
important:
- Inline code spans are paired across a whole paragraph (masks(): consecutive non-blank lines). A markdown table is one paragraph, so a backtick on one row pairs with one on a later row. All text between them, prose included, is classed code. Real case: docs/studies/2026-11-26-session-ideas/study.md:575 "| S25-D18 | Deferred-records tools | … no S1/S10 prefix case …" has no backtick, yet tokens() returns S25, S1 and S10 all as code. S25-D18 is a plain item citation and would stay bare. The scan counts code as leave-bare, so it would still exit 0, which hides the miss. Because of the same bug, the plan's leave entry for line 575 never fires. A probe found 249 md tokens classed code that have no balanced in-line span around them (an upper bound: some are real multi-line spans). Fix: pair spans within one line, or end a paragraph at each table row. Add a test with two table rows where the backticks are on different rows. — check: soft
- summary found/differs: the summary says "a span wrapped across lines stays code" and "differs: none". The cross-line pairing is the defect above, and it departs from ruling (c). — check: soft
minor:
- The implementer's check log reports 1899 tests; the reviewer's run of the same check on e5283d5 counts 1881. Both have 0 failures. — check: soft
pinned_values_unplanned: none

## Note check (task-2-prep.md)
All lines match the code: tokens at :101, rewrite at :130, PREFIX at :11, NOT_ITEMS at :12, METRIC_* at :13, leave match, import path. No finding against the note.

full check: EXIT=0
amend: none
range: 1d5bd9a..e5283d5
verdict: changes_requested
fault: unit
why: full check passes but inline-code pairing crosses table rows, masking real references (study.md:575 S25-D18) as code

## Summary
did: added pure scripts/lib/study-refs.mjs (tokens, rewrite, NOT_ITEMS, METRIC_DIRS, METRIC_IDS, PREFIX) classifying every S<n> by rulings (a)-(c) and the leave-bare ruling, with 18 tests in .claude/tools/tests/study-refs.test.mjs
found: inline code spans are paired per paragraph, and a markdown table is one paragraph, so backticks on one row pair with backticks on a later row and mask prose between them as code (session-ideas/study.md:575 S25-D18 and S1/S10 come back code; up to 249 md tokens are code with no in-line span around them)
differs: inline-span pairing crosses lines (the plan's rulings name inline code spans, not paragraph-wide pairing); an extra PREFIX export (harmless)
open: the cross-row span bug must be fixed before Task 3, or those references stay bare and the scan passes them as code
safe: no IO in the lib, no agent-world access, no pinned values changed, commit holds only the two named files

## Re-review 1

Range e5283d5..143009e; files: scripts/lib/study-refs.mjs (+8/-2), .claude/tools/tests/study-refs.test.mjs (+24). Only the two named files.

### Checks run
- Full check from the worktree root (backlog-check, validate-plan, node --test): 1903 pass, 0 fail, EXIT=0.
- (a) Read-only probe over docs/studies (probe-t1-r2.mjs, probe-t1-r2b.mjs in the ledger dir), no leave list: reference 2361, code 282, quote 32, metric 45, path 11, link 1, not-prose 4117. This matches the implementer's counts. With the three leave entries: reference 2358, listed 3 (the study.md:575 S1/S10 entries now fire). Of the 282 code tokens, 157 are inside fences and 0 of the rest lack a backtick earlier on their own line (independent fence tracker).
- (b) Over every study .md: rewrite is idempotent (0 files change on a second run); stripping agent-world: from the new text gives the old text (0 diffs); 2358 insertions with the leave list (2361 without).
- (c) Rulings intact: fences stay whole-line code, blockquote lines stay quote, link targets and URLs stay link, paths stay path, prefixed are skipped (class counts for quote, path, link, metric are unchanged from the first pass). The table-row shape of study.md:575 now gives S25, S1, S10, S30 as reference on the fix and code on e5283d5.
- (d) The lib is pure: no import, no node: or process use.
- The new tests cover table rows, the 575 shape with leave, a span wrapped across prose lines (stays code), and list items and headings.

### Resolution of the first pass
- Important 1 (spans paired across table rows): resolved. ALONE and BLOCK end a group at table rows, headings, list items and quote lines. Only plain continuation lines join, so a genuinely wrapped span stays code.
- Important 2 (summary found:/differs: hid it): resolved. The fix summary states the cross-row pairing and that it departed from ruling (c).
- The earlier minor (1899 vs 1881 test count) is a counting difference only; the check passes.

### Findings
critical: none
important: none
minor:
- .claude/tools/tests/study-refs.test.mjs:134 `const pre = ...` is dead: declared, never read. The editor diagnostic is right. It is harmless (the test's t and leave use their own strings, and line: 2 refers to l575 inside t), and not a defect in the lib, but remove it. — check: soft
pinned_values_unplanned: none

### Summary check
All five lines match the diff and my counts. open: none is correct. The found: count (reference 2361) is the no-leave count.

full check: EXIT=0
amend: none
range: e5283d5..143009e
verdict: approved
fault: —
why: full check EXIT=0 (1903 pass); cross-row code-span pairing fixed, class counts and idempotence reproduced, lib pure; only a dead variable remains

## Summary
did: scripts/lib/study-refs.mjs (pure: tokens, rewrite, PREFIX, NOT_ITEMS, METRIC_DIRS, METRIC_IDS) classifies every S<n> by rulings (a)-(c) and leave-bare; inline code spans now pair only within one markdown block (table rows and headings stand alone, list items and quote lines start a new block), 22 tests
found: round 1 paired code spans across a whole paragraph, so a table's backticks on different rows masked prose as code (session-ideas/study.md:575 S25-D18, S1, S10); after the fix 0 code tokens over docs/studies lack an opening backtick on their own line, classes reference 2361, code 282, quote 32, metric 45, path 11, link 1, not-prose 4117 (no leave)
differs: round 1 departed from ruling (c) by cross-row pairing, fixed by block-bounded grouping (not per-line, so a span wrapped inside prose stays code); an extra PREFIX export
open: none (minor: dead variable pre at test line 134)
safe: no IO in the lib, rewrite idempotent and insert-only over all study md (0 non-idempotent, 0 strip diffs, 2361 inserts), no pinned values changed, commit 143009e holds only the two named files
