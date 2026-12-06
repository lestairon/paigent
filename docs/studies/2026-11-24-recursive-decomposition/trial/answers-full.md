# Trial answers, reference (answerer B, full records)

Step agent-world:S18, split during planning. Range 8ba330a..9b03090, merged to main as
6b2aa48 (close-out 59449e5, backlog close acfdd5c). Sources: the ledger
`.superpowers/sdd/2026-11-24-split-during-planning/` (written "ledger/" below),
the item `.claude/backlog/items/S18-split-during-planning.md` ("item"), the plan
`docs/superpowers/plans/2026-11-24-split-during-planning.md` ("plan"), the spec
`docs/superpowers/specs/2026-11-24-split-during-planning-design.md` ("spec"),
merged files on main, and git history. summaries.md was not read.

Each answer ends with **key facts**, the points an overview-based answer is
judged on. "(code)" marks a fact read from merged code rather than a record.

## 1. What agent-world:S18 changes; world code or pipeline only

The planner can answer a step with a split proposal (a `-split.md` file of
parts) instead of a plan. `validate-plan.mjs --split` checks it. `/step` stops
on the split, keeps it in its worktree across sessions, revises it, turns an
approved version into child steps (`parent: <id>`) or plans the step whole,
and closes the parent with its last child. `backlog-check` learns `split` and
`parent` (umbrella rules, cycles). The backlog view shows proposed parts and
nests child steps under their parent. It touches pipeline tooling and text
only: every changed file is under `.claude/`, the plan or the ledger. Nothing
changed in `crates/` or `module/`, and there was no paid run.

Key facts:
- proposal → validate → owner approves → child steps; parent closes with the last child (plan line 5, Goal);
- pipeline only, no world code (item Evidence line 1; plan Global Constraints "No cargo, no world code"; `git diff --stat 8ba330a^ 6b2aa48`: 60 files, all under `.claude/`, `.superpowers/sdd/` or the plan).

## 2. (OWNER) Child ids, order values, the parent's closing commit; order clashes

On approval (/step 2.10), each part that is not dropped becomes a new item,
in dependency order. It takes the next free `S` id (never a dotted id),
`kind: step`, `status: planned`, `parent: <id>`, and the parent's `spec` and
`tests`. Its `order` is the parent's order + 1, + 2, … in dependency order.
On a clash (a later step already holds that number), the order is left as it
is and the clash is named in the approval report. Equal orders sort by id in
the index and the view. `backlog-check` does not flag duplicate orders: this
is T9 review minor 2, still carried as a deferred minor.
Closing: when the last open child merges, the same commit on main sets the
parent `status: closed` with `commit:` equal to that child's merge sha, plus
the Evidence line `closed with its last child; children <ids>`. The fix wave
added a walk up: if the parent's own parent now has every child closed, it is
closed the same way, repeating to the top. Every closed parent file is named
in that commit.

Key facts:
- next free S id, not dotted (`.claude/skills/step/SKILL.md` §2.10);
- order = parent + 1, +2… in dependency order; a clash is left and named in the report (item Decisions, "children take parent.order +1"; plan Owner decisions line 28; SKILL.md §2.10);
- duplicate orders not flagged (ledger/task-9-review.md minor 2; ledger/progress.md carried minors);
- parent commit = last child's merge sha, same commit (SKILL.md §7);
- ancestor walk-up and naming the parent files came from fix wave 1 (ledger/fix-wave-1-brief.md item 1; commit 9b03090).

## 3. What the split validator checks about Coverage and each part's Covers

`## Coverage` is the one list that claims spec sections. The unit is the
spec's numbered headings (`## N.`, `### N.M`). A claim on a top-level section
covers all its sub-sections. Every lowest-level section must be claimed
exactly once, by a part or as "not work" / "out of scope" with a reason.
Rules:
- `coverage-line`: a malformed entry;
- `coverage-unknown-section`: a section the spec does not have;
- `coverage-unknown-part`: an entry naming a missing part;
- `coverage-gap`: an unclaimed leaf;
- `coverage-overlap`: a leaf claimed more than once;
- `coverage-mismatch`: a part's `**Covers:**` differs from the set Coverage maps to that part.
The checks run only when the spec is readable (`spec-unreadable` otherwise)
and has numbered sections (`spec-no-sections`). An entry naming an unknown
part still counts as a claim, so it does not also raise a gap.

Key facts:
- Coverage is authoritative; Covers must equal it (item Decisions, "Coverage is the one list"; plan line 32);
- once-and-only-once over leaf sections, top-level claims expand (plan line 88; `.claude/tools/lib/split-rules.mjs` checkCoverage (code));
- rule names as listed (split-rules.mjs (code); ledger/task-2-report.md "Choices").

## 4. What Task 5 (tree builder) changed in the backlog view

In `.claude/tools/lib/view-tree.mjs`:
- A step with `parent:` nests under its parent step, not under its criterion. Children are sorted by order, then id, and appended after the parent's task nodes.
- An unknown or wrong-kind parent gets an `unknown parent <p>` error badge, and the step is placed as before.
- A parent cycle gets a `parent cycle: A → B → A` badge, and the step is placed as before. The walk is bounded, so the tree stays acyclic.
- A step with `split:` and a proposal gets the badge `split proposal v<N>` (or `split proposal` with no version), followed by its part nodes (status `proposed`, with depends/estimate badges) and each part's outline nodes. Parts come after tasks and child steps.
- A part whose `Becomes` names an existing item is hidden. A dropped part shows as `dropped`. An unreadable proposal gets `split proposal not readable: <path>`.
- `buildTree` takes an optional `proposals` map. Items without `parent`/`split` render exactly as before.
- The fix wave later gave a dropped part's outline nodes `dropped` status as well. Task 6 fills `changed` (the "changed since v<N-1>" badge).

Key facts: nesting under parent; error badges for unknown parent / cycle; part and outline nodes with version badge; parts that became items hidden; additive (ledger/task-5-report.md; ledger/task-5-review.md "Spec Compliance"; fix-wave follow-up in ledger/fix-wave-1-report.md).

## 5. How /step recognises and resumes an unapproved split in a later session

/step §1 item 3, "a split under review": `git worktree list` shows a worktree
on `step/<id>-*`, and that worktree's copy of the item has `split:` set and
`status: planned`. Then /step does not stop with "in flight". It skips
2.1–2.3, works in that worktree, and reads the proposal, the item's Decisions
and the owner's message. It continues at 2.8 (revision), 2.9 (plan it whole)
or 2.10 (approval). If the message asks for none of these, it presents the
parts again and stops. A `-split.md` file does not count as a plan claiming
the item (§1 item 2). The definition was a ruling: after approval the parent
is `in-progress` and the worktree is gone, so the state cannot be confused.

Key facts: worktree exists + worktree's item has split: + status planned (SKILL.md §1.3; item Decisions, "a split under review"); -split.md not a plan (SKILL.md §1.2); T9 review notes the spec's "not yet approved" was implemented as status planned, which is equivalent (ledger/task-9-review.md).

## 6. What the umbrella-commit check requires, and why not "the last child"

`umbrella-commit` fires only on a parent that is `closed`, has no open child
and has a `commit`. That `commit` must equal the `commit` of at least one of
its children. Otherwise the finding is `<pid>'s commit <c> is not the merge of
any of its children (...)`. A closed parent with no commit falls under
`closed-without-commit` instead (code). The check cannot test "the last child"
because knowing which merge came last needs git order. `checkItems` is a pure
check over item facts with no git ordering, so /step's text writes the last
child's merge instead. The known cost: an earlier child's merge would pass.
Related rules: `umbrella-closed-early` (parent closed while a child is open)
and `umbrella-open` (every child closed, parent still open).

Key facts: equals any child's commit (`.claude/tools/lib/backlog-rules.mjs` umbrella loop (code); plan line 33); reason: "last" needs git order, which checkItems lacks (item Decisions, "umbrella-commit"); weaker check lets an earlier child's merge pass (same ruling, cost if wrong). T9 review minor 5: SKILL.md's closing note does not name umbrella-commit (ledger/task-9-review.md).

## 7. (OWNER) What failed or needed fixing; what the fix wave changed and why

No review failed. All nine task reviews were approved with no critical or
important findings, and the branch review approved with none either. The only
fix round was fix wave 1 (commit 9b03090), taken from branch-review minors 1,
2 and 4:
1. SKILL.md §7 close-out now walks up and closes ancestors. Before, it closed
   only one level, so a grandchild of a re-split child would leave the
   grandparent open, `umbrella-open` would fail the required exit-0 check, and
   the step would stop after the merge had already landed on main.
2. The close-out commit now names each closed parent file explicitly. Read
   literally, the old text left the parent's edit uncommitted (also T9 minor 1).
3. A dropped part's outline nodes get status `dropped` and are struck through.
   Before, they read as live proposed work. view-tree.mjs and schema.json
   changed (the outline gained a `dropped` status). app.js and style.css did
   not change because they already key off status. There is a new test file.
Its scoped review was clean, with one minor: a SKILL.md line over 80 columns.
After the fix wave there were 413 tests, all passing. Smaller slips during the
build that were not failures: Task 1's test helper called `.split` on an array
in RED, which was fixed before implementing, and Task 7 did not record its RED
count.

Key facts: no failed review, no critical/important (ledger/progress.md Tasks; ledger/branch-review.md Verdict); fix wave = ancestors walk-up + parent file named + dropped outlines struck, for the reasons above (ledger/fix-wave-1-brief.md, -report.md, -review.md; ledger/branch-review.md minors 1, 2, 4; `git show --stat 9b03090`: SKILL.md, schema.json, view-tree.mjs, new test).

## 8. (OWNER) What was deferred, left minor, or remains open or unsafe

Nothing on record is marked unsafe. No critical or important finding remains.
The groups below are kept apart.

**Carried deferred minors (nine, ledger/progress.md last line):**
1. `split:` is checked with exists, not isFile (`split: docs` passes);
2. a stale "changed" badge on dropped parts;
3. a refused `split:` path (e.g. `.env`) is still stat-ed (never read);
4. the validate-plan usage string omits `--split`;
5. cycle-check recursion overflows at ~20000 parts (breaks "never throw");
6. duplicate child orders are not flagged;
7. the `--split` spec-path guard ignores symlinks;
8. the planner text does not say the Spec path is repo-relative;
9. one long line in SKILL.md.

**Task-level minors not in that list (still unfixed, judged low):**
- T1: parent-cycle members count as umbrellas, so a second in-progress step is hidden from `two-in-progress`. The digest can then say "current: none, every step is closed". Both happen only while `parent-cycle` already fails.
- T1: untested chain-into-cycle and umbrella-commit with a child lacking a commit.
- T2: duplicate part numbers compare the last one only; weak `/3/` `/2/` asserts.
- T5: loose node-count assert; no 3-level chain test.
- T6: snapshot.mjs:4 comment width; no-writes test excludes the proposal file; no test for a missing proposal or a v2 without split-v1.md.
- T7: the test is source-string only.
- T9: the closing note omits `umbrella-commit`.
- T9: revisions always go to a fresh planner (a recorded deviation, see Q9).

**Verified safe (positive evidence):**
- additive on the real repo: BASE and HEAD tools gave identical `backlog-check --summary`/`--check`, identical `validate-plan` on four existing plans, identical `--dump` JSON. The real backlog has no `split:`/`parent:` items (ledger/branch-review.md "Additive check");
- allowlist: `split:` set to `.env`, `../x`, `target/x` or `docs` leaves the view at exit 0 with a "not readable" badge, and nothing is read (ledger/branch-review.md "Allowlist probes"). The T6 test asserts the `.env` secret never reaches stdout (ledger/task-6-review.md);
- no existing test modified; `git.mjs` and `view-paths.mjs` untouched (ledger/branch-review.md "Check"; ledger/task-6-review.md).

**Fixed or neutralised:**
- by the fix wave: branch minors 1, 2 and 4, which include T9 minor 1;
- by Task 6 and confirmed in the branch review: the T5 "changed since vNaN/v0" badge. `changed` stays empty without a version.

**Open:**
- the agent-world:S9 pilot (item Open questions);
- whether the git commands run inside the worktree match the allowed-tools patterns in practice, left to the pilot (ledger/task-9-review.md "Cannot verify");
- the weak `umbrella-commit` (an earlier child's merge passes; Q6);
- the spec's §10 follow-ups ("what Claude changed, as a tree", "requests from the page") are later steps, not part of agent-world:S18.

Key facts: ledger/progress.md (Tasks lines and carried list); ledger/branch-review.md minors 1–7; task reviews 1, 2, 5, 6, 7, 9; item "Open questions".

## 9. Who handles a revision, and why over the spec's wording

A fresh `planner` spawn, every time. It gets the proposal path, the item path
and the owner's comments. It saves version N as
`.superpowers/sdd/<base>/split-v<N>.md` and rewrites the proposal as N+1.
Spec 6.2 says the comments go to "a planner (the same one if the session is
still open, else a fresh one given the proposal, the item and the comments)". That was ruled out because /step cannot continue a live subagent
with its allowed tools: it has `Agent` but no `SendMessage`. The spec's "same
one" was read as an allowance, not a decided line. Cost if wrong: a little
more planner start-up per revision.

Key facts: fresh spawn always (SKILL.md §2.8); reason: no tool to continue a live subagent (item Decisions, "revisions always go to a fresh planner spawn"; plan Owner decisions, last ruling); recorded as a deliberate narrowing of spec 6.2 (ledger/task-9-review.md minor 3; ledger/progress.md Task 9 line).

## 10. What the agent-world:S9 pilot is left to judge

Main answer: spec §8 fixes the marks before agent-world:S9 runs through /step. The split
is good if all of these hold:
- each child's plan has 5–10 tasks;
- no child is split again;
- no follow-up fix step is scoped from a child after it merges;
- no task needs more than 2 fix rounds;
- the owner answers yes to "can I track this now?".
If the planner does not split agent-world:S9, that is itself a result, recorded with
reasons. Results go on agent-world:S9's item, and the split rule (spec §5) is revised from
them.

Other places the records defer to the pilot:
- the per-part size band: the validator checks format only, with no hard 5–10 rule, and the pilot judges size (item Decisions, "split validator checks format only"; plan line 27);
- agent-world:S18 was not itself split: the planner text and the view are "checked together by the agent-world:S9 pilot, not apart" (plan line 21, Premise check);
- whether a planner writes a repo-relative Spec path, "the pilot will show it" (ledger/branch-review.md minor 7; ledger/task-8-review.md);
- whether the procedure works in practice, i.e. git commands inside the worktree versus allowed-tools (ledger/task-9-review.md);
- the one-level close-out was tolerable because the pilot expects no re-split (ledger/branch-review.md minor 1, since fixed);
- the real agent-world:S9 spec's `## N.` headings are readable by `specSections`, so the format does not block the pilot (ledger/branch-review.md, End-to-end).

Key facts: spec §8 (five marks; no split is a result); item Evidence line 3 and Open questions ("the agent-world:S9 pilot (spec section 8) is next").
