# Task 1 report

- Red: `node --test .claude/tools/tests/study-refs.test.mjs` exited 1 before the lib existed (module not found).
- Green: same file exit 0, 18 tests pass.
- Full check (braced form, task-1-check-1.log): EXIT=0, 1899 pass, 0 fail; record task-1-check-1.json written.
- Commit e5283d5 "F34: study-refs classifier and rewrite library": staged and committed files are exactly scripts/lib/study-refs.mjs and .claude/tools/tests/study-refs.test.mjs (git diff --cached and git show --name-only checked); nothing else swept in.
- Design: lines split on '\n' only (CR kept); line 1-based, col 0-based; fences tracked at any indent; inline code per paragraph; link targets ](…) and URLs are link; blockquote lines quote; path rule per ruling (c) with S<n>/S<m> joins exempt.
- Prep note for Task 2 written.

## Summary
did: added pure scripts/lib/study-refs.mjs (tokens, rewrite, NOT_ITEMS, METRIC_DIRS, METRIC_IDS, PREFIX) classifying every S<n> by rulings (a)-(c) and the leave-bare ruling, with 18 tests in .claude/tools/tests/study-refs.test.mjs
found: none beyond Context; code spans are found per paragraph so a span wrapped across lines stays code
differs: none (an extra PREFIX export)
open: none
safe: no IO in the lib, no agent-world access, no pinned values changed, commit holds only the two named files

## Fix round 1

- Fix: masks() groups lines for span pairing by block: a table row or heading is a group alone; a list item or quote line opens a new group; only plain continuation lines join. Chosen over per-line pairing so genuine wrapped spans in prose stay code.
- Tests added: backticks on two table rows (prose between is reference); the study.md:575 shape (S25/S1/S10 reference, leave entries now give listed); a two-line prose span stays code; list items and heading do not pair.
- Corpus re-run (read-only, no leave): code 374 -> 282, reference 2268 -> 2361; code tokens without an opening backtick on their own line: 0. Idempotent, strip equals old in every md.
- Full check task-1-check-2.log EXIT=0, 1903 pass 0 fail; record task-1-check-2.json. Commit 143009e. task-2-prep.md line numbers updated (tokens :107, rewrite :136).

## Summary
did: scripts/lib/study-refs.mjs (pure: tokens, rewrite, PREFIX, NOT_ITEMS, METRIC_DIRS, METRIC_IDS) classifies every S<n> by rulings (a)-(c) and leave-bare; inline code spans now pair only within one markdown block (table rows and headings stand alone, list items and quote lines start a new block), 22 tests
found: round 1 paired code spans across a whole paragraph, so a table's backticks on different rows masked prose as code (session-ideas/study.md:575 S25-D18, S1, S10); after the fix 0 code tokens over docs/studies lack an opening backtick on their own line, classes reference 2361, code 282, quote 32, metric 45, path 11, link 1, not-prose 4117 (no leave)
differs: round 1 departed from ruling (c) by cross-row pairing, fixed by block-bounded grouping (not per-line, so a span wrapped inside prose stays code); an extra PREFIX export
open: none
safe: no IO in the lib, rewrite idempotent and insert-only over all study md (0 non-idempotent, 0 strip diffs, 2361 inserts), no pinned values changed, commit 143009e holds only the two named files

## Summary
did: isPath (scripts/lib/study-refs.mjs) as of fix round 1 of Task 3 (d975af2): a token is a path only with a file extension after it in its word or a '/' before it; a bare -word suffix (S18-style) is a reference; link text before '](' is a reference, link targets stay bare
found: the original -<lowercase> rule hid S18-style, S15-sized, S25-sized and [S52] as path
differs: the -<lowercase> slug rule of the plan is dropped
open: none
safe: library still pure; 2 tests added; no pinned values changed
