# Trial summaries: agent-world:S18 split-during-planning (summary writer, step 2)

Note: the writer saw review verdicts and deferred-minor text in progress.md while reading commit ranges. Unsafe/open lines were then cut to what the reports and diffs state; an earlier draft's review-prompted items were removed. The exposure is disclosed for M2. File counts exclude .superpowers/sdd/ ledger files.

### Task 1
Did: Added backlog rules for split/parent: bad-parent, parent-cycle, umbrella-closed-early/-commit/-open; umbrellas excluded from two-in-progress; digest skips a parent with unclosed child steps.
Found: Cycle walk ends on missing id, no parent or revisit; a tail leading into a cycle reports nothing for the tail. Cycle members also enter the children map, so umbrella-* findings can appear beside parent-cycle. Tests 361/361 (16 new, RED 4 pass/12 fail).
Unsafe or open: Nothing flagged by the implementer; pinned values unchanged.
Changed files: 4 (lib 2, tests 2 new).
Next task should know: parentOf(it) helper and umbrella/busyParents concepts; counts line and renderIndex untouched; renderSummary returns an array of lines.

### Task 2
Did: New pure lib/split-rules.mjs (specSections, parseProposal, checkSplit, changedParts, previousCopyPath); outsideFences in plan-rules.mjs now exported.
Found: Brief left room, so the implementer chose: coverage line is a 1-based number; any ok entry naming a known section counts as a claim, even with an unknown part; part-numbering reports the first mismatch only; a dependency cycle is reported once per DFS back edge; bare "-split.md" gives null. Tests 380/380 (19 new).
Unsafe or open: Interpretive choices (above all the numeric coverage line) are flagged for the reviewer to confirm.
Changed files: 3 (lib 2: 1 new, 1 one-word edit; tests 1 new).
Next task should know: Parsed proposal shape: parts carry n, title, line, end, fields, covers, dependsOn, estimate, becomes (pending|dropped|item|bad), outline; header gives version, versionRaw, status, spec. changedParts and previousCopyPath (null if version <2) feed the view.

### Task 3
Did: Added --split to validate-plan.mjs: reads the proposal, resolves its Spec path under --root, runs checkSplit; USAGE string unchanged because validate-plan.test.mjs pins it.
Found: Spec path is read only when relative and with no ".." segment; otherwise specText is null (spec-unreadable). RED 2 pass/4 fail, GREEN 6/6, full suite 386.
Unsafe or open: None reported; the report is five lines.
Changed files: 2 (tool 1, tests 1 new).
Next task should know: validate-plan.mjs --split exists; the plain USAGE text does not mention it, so docs must name it elsewhere. Exit 0 clean, 1 findings.

### Task 4
Did: View schema.json gained kinds part and outline (source type split-parts) and edges step-step via parent, part-step via split, outline-part via outline; view-schema.mjs accepts split-parts and demands it be an edge child.
Found: RED 2 pass/4 fail with schema changes stashed; GREEN suite 392. Existing tests untouched.
Unsafe or open: Report names none. Diff shows part statuses proposed and dropped only; outline has proposed only.
Changed files: 3 (schema.json, lib/view-schema.mjs, tests 1 new).
Next task should know: Kinds part/outline and the parent edge are the contract the tree builder (Task 5) reads; icons and colours for part/outline statuses are defined here.

### Task 5
Did: view-tree.mjs: child steps nest under their parent step; proposals add part and outline nodes with badges (split proposal vN, depends, estimate, changed); buildTree takes an optional proposals Map.
Found: Unknown or wrong-kind parent gets an "unknown parent" badge and stays placed as today; a parent cycle gets a "parent cycle: A → B → A" badge; chains into a cycle nest normally so the tree stays acyclic. Parts whose becomes names an existing item are skipped. Tests 403/403 (11 new).
Unsafe or open: changed since v<version - 1> would read vNaN with a null version, and is not guarded; Task 6 must keep changed empty without a version. Nested children are not re-sorted with criterion children.
Changed files: 2 (lib 1, tests 1 new).
Next task should know: Task 6 must pass proposals Map(stepId -> {path, version, parts, changed}); parts === null means unreadable and shows "split proposal not readable: <path>"; part and outline nodes carry no plan or item keys.

### Task 6
Did: snapshot.mjs builds proposals for steps with split: through resolveServable, adds the proposal and its previous copy to the fingerprint, passes proposals to buildTree; routes.mjs adds partPane and a nodeBody branch.
Found: A refused or missing proposal is only stat-ed and gets parts: null; previousCopyPath is null for a null version or below 2, so changed stays empty (closes the Task 5 vNaN edge). An outline pane shows its whole part's section. Tests 410/410 (7 new, RED 2 pass/5 fail).
Unsafe or open: The routes header comment was not updated (implementer's choice).
Changed files: 3 (view server 2, tests 1 new).
Next task should know: git.mjs and view-paths.mjs untouched; the page needs CSS and class hooks for part rows (Task 7); LABELS.proposal is "split proposal".

### Task 7
Did: app.js renderRow adds classes proposed (part/outline) and dropped (status dropped); style.css gains proposed, dropped and badge colours (split, depends, estimate, changed, dropped).
Found: The RED count was not captured because the grep filter used the wrong summary prefix; the test was written before the edits. Two tests. GREEN suite 412.
Unsafe or open: RED count not captured; no other open item reported.
Changed files: 3 (static js, css, tests 1 new).
Next task should know: Classes proposed and dropped are the only UI hooks; no behaviour change to the server or tree.

### Task 8
Did: Rewrote planner.md description and body from the brief: plan-or-split rule, split proposal format, revision saving to split-v<N>.md, Becomes dropped, output contract adds split: <proposal path>.
Found: Rule: split when parts touch different responsibilities, one merges first, one touches economy code, or the plan exceeds about 10 tasks; do not split when parts share files, cannot be tested apart, or have fewer than about 4 tasks. Format lists seven field labels and -split.md naming, matching split-rules.mjs by the implementer's check. Suite 412.
Unsafe or open: No tests (text only); none reported.
Changed files: 1 (agent definition).
Next task should know: The step skill (Task 9) must call the planner with the parent proposal and part for a child, and with owner comments for a revision; plan_path on a split is the proposal path and task_count the sum of estimates.

### Task 9
Did: Five edits to the step SKILL.md: stop on premise "split:", resume, revise, plan whole, approve, and close the parent; commit fa6dc5a. Frontmatter allowed-tools unchanged.
Found: Each Before anchor matched once; the implementer cross-checked umbrella-open/umbrella-closed-early, --split, split-v<N>.md path, Becomes: dropped, Status: declined, and the planner output contract against the code, finding no disagreement. Suite 412, preflight 0.
Unsafe or open: No tests (text task). progress.md was left uncommitted by design.
Changed files: 1 (step SKILL.md, +73/-5).
Next task should know: The whole flow now exists end to end: validator, view, planner, skill. Next work is a real end-to-end run on a step that splits.

## Rolled-up step summary
agent-world:S18 (split during planning) added a way for a planner to propose a split of a step into parts, validated and shown in the backlog view.
Backlog rules (T1) and a pure split-rules module (T2) define parent/umbrella checks and proposal parsing; validate-plan --split (T3) runs them.
Schema and tree (T4, T5) nest child steps and show part/outline nodes; snapshot and routes (T6) read proposals and serve part panes; CSS hooks follow (T7).
Planner text (T8) and step skill (T9) carry the process: plan-or-split rule, proposal format, revisions, approval, closing the parent.
Code tasks T1-T6 report RED then GREEN; T7 has no RED count; T8, T9 are text-only. Suite was 361 passing after T1 and 412 after T9, all passing.
Open items: T2 interpretive choices unconfirmed; T5 vNaN edge handled only in T6; T6 routes header comment not updated.
22 non-ledger file changes (4+3+2+3+2+3+3+1+1) across nine commits; no pinned values changed.

## Size
Total characters, task summaries plus roll-up (headings and notes excluded): 7807. Roll-up alone: 929 (7 lines). Task summaries alone: 6878.
