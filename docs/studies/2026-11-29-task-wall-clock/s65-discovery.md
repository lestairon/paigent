# S65 discovery: the check record (2026-11-30)

**Status:** findings for the owner's ruling, not a decision.

**Sources** (every number below comes from these; no transcript text is quoted):
- The ledgers under `.superpowers/sdd/` on this branch, equal to `main` at 8fe0d33: 44 step ledgers with review files, 344 review files. The S65 ledger is excluded (`--exclude`), so every figure holds before this step's own reviews exist.
- `git log`, `git diff`, `git rev-list` of the 44 step branches merged to `main` (read only).
- Subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/<session>/subagents/`: `a752f1b3…` (S53, S61, S62), `4130272b…` (S54), `54f8f637…` (S55) and `384f0790…` (S75; its Measures window 2026-11-30T04:11:50Z to 04:32:05Z holds the S75 planner, two implementers and three reviewers). The script reads timestamps and tool inputs and prints counts and spawn ids only.
- The study's `scripts/revexit.mjs` and this task's `scripts/s65-passes.mjs`. Sections 1, 4 and 5 are written by Tasks 2 and 3.

**Commands.** All run from the worktree root. `SUB` stands for the four subagent directories above, in that order (`SUB="$HOME/.claude/projects/-home-lestairon-projects-agent-world/a752f1b3-6d0c-4355-9b7a-4d040d7228df/subagents ..."`, each followed by `/subagents`). `S65=docs/studies/2026-11-29-task-wall-clock/scripts/s65-passes.mjs`, `X=--exclude 2026-11-30-reviewer-reuses-a-proven-check`.

~~~text
C1  node docs/studies/2026-11-29-task-wall-clock/scripts/revexit.mjs .superpowers/sdd
C2  node $S65 .superpowers/sdd $X
C3  node $S65 .superpowers/sdd --git . $X --review-times $SUB
C4  node $S65 --transcripts $SUB --repo . --only S53,S54,S55,S75
C5  node $S65 --transcripts <the 384f0790 directory> --repo . --only S75 --since 2026-11-30T04:11:50Z --until 2026-11-30T04:32:05Z
~~~

C2 prints `{step1}`; C3 prints `{step1, step2}`; C4 and C5 print `{sources, total, perStep}`. The key behind each figure is named in the section's own **Commands** line. C3 with `--detail` adds `step2.perPass`. C1 holds at 8fe0d33: each review file of S65's own ledger adds lines to it, and `revexit.mjs` has no exclude option.

## 2. Reviewer re-runs against implementer reports

### 2.1 How many passes, and how this agrees with revexit

- A **pass** is one line of the form `full check: EXIT=<n>` at the start of a line (also after a list dash, or after "Plan ") in a `task-<N>-review.md` or `branch-review.md`: the line the ledger rebuild reads (`review-passes.mjs` `EXIT_LINE`).
- C1 prints `tot 233, nz 2`, not the 213 the study read: the ledgers have gained 20 pass lines since the study's count. The two non-zero lines are the same two as in the study (S44: `2026-11-27-unit-pane-and-page/branch-review.md` and `task-8-review.md`).
- C2 finds **227** passes (`step1.totals.reconcile.anchoredPassLinesAllReviewFiles`) in 30 of the 44 ledgers: 22 steps whose plan's full check is the node chain and 8 whose is a cargo chain (`step1.stepsWithPassLinesByKind`). The other 14 ledgers (2026-11-25 and earlier, in review forms from before the pass line) have none. No review file other than the two names holds a pass line (`step1.otherFiles` is empty).
- 233 − 227 = 6: five lines that mention the phrase in prose, not as a pass line (`step1.notPassMentions`: `2026-11-26-unit-pane-and-deferred-view/task-6-review.md:37`, `2026-11-27-summary-row-retest/task-5-review.md:26` and `:53`, `2026-11-28-progress-from-files/task-2-review.md:9` and `:22`) and one second match on a line that already held one (`extraMatchesOnALineBeyondTheFirst`).
- Pass ordinals (`step1.ordinals`): 168 first task reviews; 29 later task passes, of which 22 are scoped re-reviews and 7 are re-reviews of a branch fix wave (a heading naming "fix wave"); 27 first branch reviews; 3 later branch passes.
- Rust or node-only is read from the step's plan: its **Global Constraints** hold a `cargo test, nextest, clippy or fmt` command or not.

### 2.2 Pairing, and the counts

The implementer's claim for a pass is the last `EXIT=<n>` on a report line that names the full check, the full suite glob `.claude/tools/tests/*.test.mjs` or a workspace-wide cargo run (or the last one within ten lines under a "Full check" heading). Lines in the report's own `## Summary` block count only when the body has none: they retell, and one is a negation. The report is `task-<N>-report.md`: its first section for a first review, its k-th `fix round` or `fix wave` section for pass k+1. A branch fix-wave pass pairs with `branch-fix-<w>-report.md` or `fix-<w>-report.md` when one exists. A test count is the largest `<n> pass` figure on the claim lines (implementer), or on the pass's lines that hold an `EXIT=` or name the full check (reviewer).

| | all | Rust steps | node-only steps |
|---|---|---|---|
| passes | 227 | 41 | 186 |
| no implementer side, together | 96 | 8 | 88 |
| &nbsp;&nbsp;first branch review (no implementer) | 27 | | |
| &nbsp;&nbsp;report section with no `EXIT=` claim (older free text) | 60 | | |
| &nbsp;&nbsp;no fix-wave report file, or no fix section | 3 + 6 | | |
| **pairs (the denominator)** | **131** | **33** | **98** |
| agree | 129 | 32 | 97 |
| implementer 0, reviewer non-zero | 1 | 0 | 1 |
| implementer non-zero, reviewer 0 | 1 | 1 | 0 |
| both non-zero | 0 | 0 | 0 |
| same EXIT, counts stated on both sides | 42 | 18 | 24 |
| same EXIT, counts differ | 6 | 6 | 0 |

The six count differences (`step1.countDiffs`) are all Rust, in S54 and S55, and each is exactly **11**: the module check's 11 tests are in one side's total and not the other's (`homes-lodging-and-place-purchases/task-3-review.md:42` 1770 against 1759, `task-6-review.md:32` 1795 against 1784; `home-contents-and-privacy/task-1-review.md:33` 1804 against 1815, `task-4-review.md:47` 1836 against 1825, `task-6-review.md:61` and `task-7-review.md:66` 1851 against 1862). No pair differs in the number of tests run on one tree.

### 2.3 Every pair that disagrees, and every non-zero reviewer pass

`step1.disagreements` (2 entries) and `step1.reviewerNonZeroDetail` (2 entries); the first two rows are the pairs, the third has no implementer side.

| file:line | pass | steps | implementer | reviewer | class |
|---|---|---|---|---|---|
| `2026-11-27-unit-pane-and-page/task-8-review.md:94` | 2 (re-review) | node | `task-8-report.md:54` EXIT=0, 1422 of 1422 | EXIT=1 twice | **S43-D3 flake.** Run 1 failed `"/api/node answers rules, rule-group and rule nodes with a rules field; no writes"`, its listing diff naming `.git/objects/maintenance.lock`. The one allowed re-run failed a different test, `"the snapshot reads step specs and child scopes (server --dump)"` (`backlog-view-rules.test.mjs:134`), its diff also naming `maintenance.lock`; that file alone passes 5 of 5. The fix diff is one study markdown file no test reads. Verdict stayed `changes_requested`, fault `context`. |
| `2026-11-29-measure-parallel-test-binaries/task-2-review.md:28` | 1 | Rust | `task-2-report.md:39` EXIT=1 (run 3 on the amended 4fa6762; run 2 at :38 also EXIT=1; run 1 on 85b2ac0, :36, EXIT=0) | EXIT=0 on 4fa6762 | **S43-D3 flake on the implementer's side.** Each red run failed one no-writes test naming only `maintenance.lock`, a different test each time. |
| `2026-11-27-unit-pane-and-page/branch-review.md:14` | 1 (branch) | node | none | EXIT=1 | **S43-D3 flake.** Both runs red, on `backlog-view-rules.test.mjs:137` and `:185` (no-writes tests), listing diffs naming only `maintenance.lock`; `validate-plan` and `backlog-check` exit 0 run apart. |

- **A real defect the implementer missed: 0** of 131 pairs and of the 2 non-zero reviewer passes. **Another flake (a re-run passed): 0** disagreeing pairs.
- One implementer-side flake with a green re-run sits inside an agreeing pair: `2026-11-27-record-dispositions-and-walk-up/task-3-report.md` (Step 4: first run EXIT=1 on one no-writes test naming `maintenance.lock`, re-run EXIT=0), against the reviewer's EXIT=0 on its first try (`task-3-review.md:5`). Review passes that name `maintenance.lock`: 10; that name a flake or a re-run: 22 (`step1.flakeMentions`); ended red: the 2 above.
- Rust steps: 33 pairs, 32 agree, 1 implementer red (S64 T2). Node-only steps: 98 pairs, 97 agree, 1 reviewer red (S44 T8).

**Commands:** C1; C2, keys `step1.all`, `step1.rust`, `step1.node`, `step1.unpairedReasons`, `step1.disagreements`, `step1.reviewerNonZeroDetail`, `step1.countDiffs`, `step1.flakeMentions`, `step1.totals`, `step1.ordinals`.

**What this means for the record:** of 131 readable pairs 129 agree, and the 2 that do not are S43-D3 flakes (one red on the reviewer's run, one on the implementer's); no pair shows a defect the implementer missed. A record would have turned the reviewer's one flaky red green and would have forced a re-run for the implementer's one flaky red, never the other way.

## 3. Fix-round, re-review and branch-review trees

### 3.1 What the ledgers carry

- 44 step branches are merged to `main` (`step2.merged`). **15 have no ranges and are left out** (`step2.noRanges`): 2026-11-02-v0-store-server-console, 2026-11-08-v0-d1-economy, 2026-11-09-d1-conversation-fixes-and-gate, 2026-11-09-daily-review-report, 2026-11-12-contracts-that-deliver-goods, 2026-11-21-wake-fixes, 2026-11-22-readings-cleanup, 2026-11-23-backlog-view, 2026-11-23-k3-shock-rerun, 2026-11-24-batching-and-cache-health, 2026-11-24-split-during-planning, 2026-11-25-ledger-blocks-and-their-readers, 2026-11-25-order-as-position, 2026-11-25-step-measures and 2026-11-25-the-unit-in-agent-text (3 pass lines, no ranges).
- The other 29 steps hold 224 passes (`step2.totals.passesRead`). 190 have a range: 161 first task reviews, 20 task re-reviews, 8 first branch reviews, 1 branch fix-wave pass (`step2.totals.byKind.*.passes`). 34 have none (`passesWithoutRangeByKind`: 18 first branch reviews, 9 task re-reviews, 5 first task reviews, 2 branch fix-wave passes). A range comes from the pass's `range:` line, else (first reviews) from the task's `complete (commits a..b` line in `progress.md`, else (re-reviews) from a range in the pass's heading. All 190 range tips are on the step branch's first-parent chain (`passesTipNotOnFirstParentChain` 0).
- **The ledger is not committed task by task.** In 28 of the 29 steps every review file first appears in one commit, the close-out (`step2.stepsWhoseReviewFilesAllFirstAppearInOneCommit`); in the 29th (S54) in two. Commits touching a step's ledger directory (`step2.ledgerCommitsPerStep`): 1 in 5 steps, 2 in 16, 3 in 6, 5 and 6 in one step each. So the "ledger commit between an implementer's tip and its review" the plan names as typical does not occur here: the ledger changes the tree at the start and at the close-out, after every review.

### 3.2 Commits between a range tip and its review

A **gap commit** is a commit on the step branch (first-parent order) after a pass's range tip that is in no task's range (the union of the progress and `range:` ranges), before the next commit of any task and before the commit that recorded the pass. A non-task commit that changes work paths (anything outside the ledger, the plans and the backlog) ends the gap: it is a fix-wave commit made after the branch review (3 passes, `gapsCutByANonTaskWorkCommit`). The gap is an upper bound on what a reviewer starting at the tip could see: the review is recorded after it ends.

`step2.totals.byKind`, passes touching each path group:

| pass kind | passes with a range | with a gap commit | gap commits | `.superpowers/sdd/` | `.claude/backlog/` | `docs/superpowers/plans/` | `crates/` `module/` `Cargo.*` | `.claude/` other | other |
|---|---|---|---|---|---|---|---|---|---|
| first task review | 161 | 6 | 7 | 1 | 3 | 5 | **0** | 0 | 0 |
| task re-review | 20 | 3 | 3 | 0 | 2 | 1 | **0** | 0 | 0 |
| first branch review | 8 | 0 | 0 | 0 | 0 | 0 | **0** | 0 | 0 |
| branch fix-wave re-review | 1 | 0 | 0 | 0 | 0 | 0 | **0** | 0 | 0 |

The 9 passes with a gap commit split by the kind of step they belong to (`step2.totals.gapPassesByStepKind`): 6 in node-chain steps (3 first reviews, 3 re-reviews), 3 in Rust steps (first reviews). The 8 distinct gap commits (`step2.distinctGapCommits`; no merge commit, no catch-up merge from `main` among them):

| commit | step | touches | what it is |
|---|---|---|---|
| 9e65d74 | 2026-11-25-deferred-records | backlog | ruling kept on the item |
| 1e7c9c7 | 2026-11-26-lanes | plans | plan revision |
| d5ea091 | 2026-11-26-settings-and-hooks | backlog, sdd, plans | owner answer recorded |
| a6cb383 | 2026-11-26-unit-pane-and-deferred-view | backlog | ruling |
| aea0ca0 | 2026-11-28-homes-lodging-and-place-purchases | plans | plan rev 2 |
| 8cef282 | 2026-11-28-slow-owner-test | plans | plan rev 2 |
| 4126771 | 2026-11-29-home-contents-and-privacy | plans | plan rev 1 |
| 50634d8 | 2026-11-29-home-contents-and-privacy | backlog | ruling |

### 3.3 Did a later task's commit reach the reviewer? (transcript timing)

C3's `--review-times` matches each reviewer spawn to the review file it wrote (the k-th spawn to write a file is its pass k) and compares the task commits after the pass's tip, by committer time, with the spawn's first and last record time (`step2.totals.timed`).
- 34 passes matched: 27 first task reviews, 2 task re-reviews, 5 first branch reviews (`timed.byKind.*.passes`); 156 passes with a range have no transcript in these directories (`passesWithRangeNoTranscript`).
- **In none of the 34 did a later task commit exist at the reviewer's start, and none landed during the spawn** (`laterTaskCommitAtStart` 0, `laterScopeCommitAtStart` 0, `laterScopeCommitDuring` 0 in each kind). The reviewer's tree was the range tip plus the gap commits above.
- For the 156 passes without a transcript, git order shows no commit touching `crates/`, `module/` or `Cargo.*` between a tip and the next task commit; it cannot show whether a read-ahead implementer's next commit was already on the branch.

### 3.4 Fix rounds, re-reviews and branch reviews

`step2.totals.taskReReviewSplit` separates the two kinds a record treats differently: a scoped re-review (reuse allowed under option A) and a re-review of a branch fix wave (never reused).

| task re-reviews | passes | with a range | range from a `range:` line | range from a heading only (tip not tested) | no range |
|---|---|---|---|---|---|
| scoped re-review | 22 | 13 | 2 | 11 | 9 |
| re-review of a branch fix wave | 7 | 7 | 4 | 3 | 0 |

- Of the 2 scoped re-reviews with a `range:` line: `2026-11-29-home-contents-and-privacy/task-4-review.md` pass 2 has a tip later than the first pass's tip and inside the task's own range, the task's final tip: **the fix implementer's commit**; `2026-11-28-layer-labels/task-2-review.md` pass 2 has a tip **equal to the first pass's tip**, the same commit reviewed again. For the 11 whose range is only in a heading, whether the tip is the fix commit is undetermined: the heading's range names the pass's own span or the fix wave's, and no `range:` line says which.
- Of the 4 fix-wave re-reviews with a `range:` line (`2026-11-28-homes-lodging-and-place-purchases/task-4`, `2026-11-28-progress-from-files/task-2`, `2026-11-29-home-contents-and-privacy/task-6` and `task-7`, each pass 2): **the tip lies outside the task's own range in all 4**, so it is a branch fix commit, not the task's fix implementer's commit. Against the last task's tip, 3 of the 4 differ in scope paths (S54 task-4: 1 path; S55 task-6 and task-7: 2 paths each) and the S40 one in 3 paths under `.claude/`. For the 3 whose range is only in a heading: undetermined.
- First branch reviews with a range: **8 of 8 have a tip equal to the last task's tip** (`branchFirstTipEqualsLastTaskTip` 8; `branchFirstTipVsLastTaskTipDiffers` empty). The one branch fix-wave pass with a range (`2026-11-25-orchestrator-cost-and-review-gaps/branch-review.md` pass 2) has a tip differing from the last task's tip in 2 paths under `.claude/`: that is the fix wave (`branchFixWaveRows`).

### 3.5 Implementer checks against the committed tree (S53, S54, S55, S75)

For every implementer spawn: its last full check (a `cargo test --workspace` or `cargo nextest run --workspace` run, or the full `.claude/tools/tests/*.test.mjs` glob, as a nested command) against its Edit and Write calls, in transcript order. The spawn's commits are the step branch's commits whose committer time lies inside the spawn's first and last record time (a nested `git commit` leaves no output in the transcript). A check is **stale** when an Edit or Write to a path in those commits came after its end and before the spawn's last `git commit` command (a later edit is not in the commit unless amended, and an amend is a later commit). `total` and `perStep.<tag>`:

| step | implementer spawns | no full check run | no `git commit` | checked | stale under the item's scope (`crates/`, `module/`, `Cargo.*`) | stale under the whole tree minus `.superpowers/sdd/` | stale under every path |
|---|---|---|---|---|---|---|---|
| S53 | 6 | 0 | 0 | 6 | 1 (a8e8ec65) | 1 | 1 |
| S54 | 10 | 1 (a985c867) | 0 | 9 | 2 (a2f5c1da, a48096a1) | 2 | 2 |
| S55 | 13 | 2 (a6b3e1d7, a7c13a45) | 1 (af1819fc) | 10 | 0 | 0 | 0 |
| S75 | 2 | 0 | 0 | 2 | 0 | 0 | 0 |
| **total** | **31** | **3** | **1** | **27** | **3** | **3** | **3** |

- **3 of 27** implementer checks ended before an edit to a file that is in the task's commit: the check ran on a tree other than the committed one. The three spawns are the same under all three scopes (`staleScope`, `staleMinusLedger` and `staleAnyPath` list the same ids): every such file was in the item's scope, and the ledger files are written after the commit and are not in it, so the last two scopes cannot differ here.
- 2 more spawns edited a scope file **after their last `git commit`**: a2b8c195 (S53) and a9149b9e (S55) (`scopeEditAfterLastCommit`). The transcript does not show whether each edit was restored; a shell `git checkout` would not appear.
- S75's two implementers (node chain) are clean, and C5, run on the Measures window alone, gives the same two spawns. The 3 spawns with no full check and the 1 with no commit are not in the 27.
- A limit: only Edit and Write calls are seen. A change made by a shell command after the check (a formatter, `sed -i`) is not, so the counts are lower bounds.

**Commands:** C3, keys `step2.totals`, `step2.noRanges`, `step2.distinctGapCommits`, `step2.ledgerCommitsPerStep`; C4 and C5, keys `total`, `perStep`.

**What this means for the record:** no commit touching `crates/`, `module/` or `Cargo.*` lay between a range tip and its review in 190 ranged passes, but plan and ruling commits did in 9, 6 of them in node-chain steps where `validate-plan` and `backlog-check` read those files, so a Rust-only scope would reuse a node check whose inputs changed. The 7 fix-wave re-reviews have tips outside their task (3 of 4 readable ones differ in scope paths) and need their own record or a run; and 3 of 27 implementer checks (11%) ran on a tree other than the committed one, so a record must be compared with HEAD per pass.
