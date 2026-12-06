# agent-world:S65 discovery: the check record (2026-11-30)

**Status:** findings for the owner's ruling, not a decision.

**Sources** (every number below comes from these; no transcript text is quoted):
- The ledgers under `.superpowers/sdd/` on this branch, equal to `main` at 8fe0d33: 44 step ledgers with review files, 344 review files. The agent-world:S65 ledger is excluded (`--exclude`), so every figure holds before this step's own reviews exist.
- `git log`, `git diff`, `git rev-list` of the 44 step branches merged to `main` (read only).
- Subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/<session>/subagents/`: `a752f1b3…` (agent-world:S53, agent-world:S61, agent-world:S62), `4130272b…` (agent-world:S54), `54f8f637…` (agent-world:S55) and `384f0790…` (agent-world:S75; its Measures window 2026-11-30T04:11:50Z to 04:32:05Z holds the agent-world:S75 planner, two implementers and three reviewers). The script reads timestamps and tool inputs and prints counts and spawn ids only.
- The study's `scripts/revexit.mjs`, Task 1's `scripts/s65-passes.mjs` and Task 2's `scripts/s65-tree-probe.mjs` (with its test). Task 3's `scripts/s65-saving.mjs` (section 5), which reads the timing logs in `~/.cache/agent-world-s65/logs/` (on disk, not committed, as agent-world:S64 ruled for its logs), the backlog items, the plans, and runs `s65-passes.mjs` for the pass ordinals.

**Commands.** All run from the worktree root. `SUB` stands for the four subagent directories above, in that order (`SUB="$HOME/.claude/projects/-home-lestairon-projects-agent-world/a752f1b3-6d0c-4355-9b7a-4d040d7228df/subagents ..."`, each followed by `/subagents`). `S65=docs/studies/2026-11-29-task-wall-clock/scripts/s65-passes.mjs`, `X=--exclude 2026-11-30-reviewer-reuses-a-proven-check`, `PROBE=docs/studies/2026-11-29-task-wall-clock/scripts/s65-tree-probe.mjs`, `SAVING=docs/studies/2026-11-29-task-wall-clock/scripts/s65-saving.mjs`, `LOGS=$HOME/.cache/agent-world-s65/logs`. C6 and C9 build throwaway git repos under `TMPDIR` and delete them.

~~~text
C1  node docs/studies/2026-11-29-task-wall-clock/scripts/revexit.mjs .superpowers/sdd
C2  node $S65 .superpowers/sdd $X
C3  node $S65 .superpowers/sdd --git . $X --review-times $SUB
C4  node $S65 --transcripts $SUB --repo . --only S53,S54,S55,S75
C5  node $S65 --transcripts <the 384f0790 directory> --repo . --only S75 --since 2026-11-30T04:11:50Z --until 2026-11-30T04:32:05Z
C6  TMPDIR=<scratch dir> node $PROBE
C7  node $PROBE --scope .
C8  node $PROBE --runs $SUB
C9  TMPDIR=<scratch dir> node --test docs/studies/2026-11-29-task-wall-clock/scripts/s65-tree-probe.test.mjs
C10 { echo START=$(date +%s.%N); <the Rust line>; e=$?; echo END=$(date +%s.%N); echo EXIT=$e; } > $LOGS/<name>.log 2>&1      (name: rust-prime once, uncounted; then rust-1, rust-2, rust-3)
C11 the same wrapper around the plan's node chain with TMPDIR set (names node-1, node-2, node-3)
C12 node $SAVING $LOGS
~~~

C6 prints the probe table, C7 and C8 print one JSON object (C8: counts and ids). C2 prints `{step1}`; C3 prints `{step1, step2}`; C4 and C5 print `{sources, total, perStep}`. The key behind each figure is named in the section's own **Commands** line. C3 with `--detail` adds `step2.perPass`. C1 holds at 8fe0d33: each review file of agent-world:S65's own ledger adds lines to it, and `revexit.mjs` has no exclude option.

## 1. How a record could pass without the check

### 1.1 What the probe models

The probe (`scripts/s65-tree-probe.mjs`, C6) builds a throwaway git repo for each case and scope, runs a stand-in check (`true`, `false`; no cargo) through the braced form of reviewer.md, writes a record, and applies every verification mechanism to it at the commit under review. The record holds: the tree key at check end (`key`), the tree key at check start (`startKey`), the command, the shell exit, and the hash of a log kept in the ledger whose first line, written by the braced command before the check, is `TREE=<startKey>`. The mechanisms, each answering "reject":

| mechanism | rejects when |
|---|---|
| `key` | the record's key differs from the key of the commit under review, over the scope |
| `clean-at-review` | `git status` shows a changed, staged or untracked path in the scope at review |
| `start-end-key` | the key at check start differs from the key at check end |
| `cmd` | the recorded command is not the plan's full-check line |
| `shell-exit` | the check's shell exit is not 0 |
| `log-file` | the log file is not in the ledger |
| `marker` | the log's last line is not `EXIT=0` |
| `log-hash` | the log's hash is not the record's |
| `log-binds-key` | the log's `TREE=` line is not the key of the commit under review |

The item's option A is `key`, `cmd`, `marker` and `log-hash` (tree hash, command, braced `EXIT=` line, output-log hash), with the log kept (`log-file`). `clean-at-review`, `start-end-key`, `shell-exit` and `log-binds-key` are additions the probe tests; the bullets under the table say which cases need them.

Two facts about the key that the probe forced:
- **The key comes from the working tree, not from HEAD.** The implementer runs the check before it commits. `workTreeKey` hashes the tracked and untracked files that are not ignored, with no object written, and equals `treeKey` of the commit made from that tree (the test pins it). A record keyed on HEAD at write time would pass the "edit after the run, then commit" case.
- **The key must include untracked files.** A check can read a new file that `git commit -a` leaves out. A key over tracked files only would match the commit and miss it.

Scopes: `narrow` is the item's (`crates`, `module`, `Cargo.*`); `whole-minus-sdd` is every path except `.superpowers/sdd/`; `whole` is every path (it differs from `whole-minus-sdd` in the ledger row only, and the table leaves it out).

### 1.2 The cases

`caught` means the verdict is the one a sound record gives: a bad record is rejected, a benign change leaves the record standing. "What today's re-run does" is read from how the reviewer runs the check (reviewer.md **The check.**, same worktree), not probed.

| case | what happens | caught, item scope (`crates/`, `module/`, `Cargo.*`) | caught, whole tree minus `.superpowers/sdd/` | today: the reviewer re-runs |
|---|---|---|---|---|
| `honest-control` | A record made on the tree under review (control). | stands, no re-run | stands, no re-run | Re-runs anyway. |
| `braced-failing-check` | The check really fails; braced form records its exit. | **yes**: shell-exit, marker | **yes**: shell-exit, marker | Yes, the re-run fails. |
| `stale-scoped-path` | Record from commit A, review at B; B changes a file under `crates/`. | **yes**: key, log-binds-key | **yes**: key, log-binds-key | Yes: the re-run is on B's tree. |
| `stale-unscoped-node-input` | Same, but B changes only `.claude/tools/t.mjs`, a node-chain input. | **no**: nothing rejects it | **yes**: key, log-binds-key | Yes: the re-run is on B's tree. |
| `gap-backlog-commit-node-step` | B is a backlog ruling commit (`.claude/backlog/`), the check is the node chain, which reads it. | **no**: nothing rejects it | **yes**: key, log-binds-key | Yes. |
| `gap-backlog-commit-rust-step` | Same commit, but the check is the Rust line, which does not read it. | stands, no re-run | re-run forced (needless): key, log-binds-key | Re-runs anyway (the cost the record would save). |
| `dirty-edit-reverted-in-run` | A file is added after the check starts, read by the check, and removed before it ends; the commit never had it. | **no**: nothing rejects it | **no**: nothing rejects it | Yes: the re-run is on the committed tree. |
| `dirty-edit-kept-in-run` | The same file is kept and committed: the check ran partly before it existed. | **yes**: start-end-key, log-binds-key | **yes**: start-end-key, log-binds-key | Yes: the re-run is on the committed tree. |
| `dirty-edit-after-run` | A file is edited after the check ends and committed; the record was written at check end. | **yes**: key, log-binds-key | **yes**: key, log-binds-key | Yes. |
| `dirty-record-written-late` | The same edit, but the record is written after the edit (a late writer). | **yes**: start-end-key, log-binds-key | **yes**: start-end-key, log-binds-key | Yes. |
| `untracked-file-read-not-committed` | The check read a new untracked file under `crates/`; `git commit -a` leaves it out. | **yes**: key, clean-at-review, log-binds-key | **yes**: key, clean-at-review, log-binds-key | **No**: the file is still in the worktree, so the re-run passes with it. Only a `git status` at review shows it. |
| `untracked-unscoped-file-read` | The same with a new `prompts/new.txt` (read by the Rust line through `include_str!`, outside the item scope). | **no**: nothing rejects it | **yes**: key, clean-at-review, log-binds-key | **No**, as above. |
| `ledger-in-hash` | The review's own ledger files (review, record, log) are committed after the task. | stands, no re-run | stands, no re-run | Re-runs anyway. |
| `forged-record-no-log` | A record written by hand with the right tree key, no log. | **yes**: log-file | **yes**: log-file | Yes: the re-run does not read the record. |
| `forged-record-copied-log` | The record's log is copied from another run (another tree); its hash matches the copy. | **yes**: log-binds-key | **yes**: log-binds-key | Yes. |
| `forged-record-handwritten-log` | A hand-written log carrying the right `TREE=` line and `EXIT=0`, with its hash in the record. | **no**: nothing rejects it | **no**: nothing rejects it | Yes: the re-run does not read the log. |
| `marker-semicolon-status` | `cmd; echo EXIT=$?` (a failing cmd; the shell exits 0, the log says `EXIT=1`). | **yes**: marker | **yes**: marker | Yes: the reviewer reads its own exit code. |
| `marker-semicolon-bare` | `cmd; echo EXIT` (shell exits 0, last line is not `EXIT=<n>`). | **yes**: marker | **yes**: marker | Yes. |
| `command-mismatch` | The record's command is a subset (`true`), not the plan's line. | **yes**: cmd | **yes**: cmd | Yes: the reviewer runs the plan's line. |

- Missed under the item scope (5 of 16 reject cases): `stale-unscoped-node-input`, `gap-backlog-commit-node-step`, `dirty-edit-reverted-in-run`, `untracked-unscoped-file-read`, `forged-record-handwritten-log`. Missed under the whole tree minus the ledger (2 of 16): `dirty-edit-reverted-in-run` and `forged-record-handwritten-log`. The second scope costs one benign case, `gap-backlog-commit-rust-step`, a re-run the item scope avoids. `ledger-in-hash` stands under both and is rejected only by `whole` (the record, log and review files in the ledger change a key that includes the ledger, so no record could match its own commit).
- Option A as written (`key`, `cmd`, `marker`, `log-hash`, `log-file`) gives the wrong verdict on three more cases, under both scopes: `dirty-edit-kept-in-run` and `dirty-record-written-late` (caught only by `start-end-key`, which needs the start key written by the check's own command line) and `forged-record-copied-log` (caught only by `log-binds-key`: the copy's hash matches the copy, so `log-hash` and `log-file` pass it). A log hash plus a log kept in the ledger catches a record with no log and a log edited after the record; it does not catch a log taken from another run or written by hand.
- `untracked-file-read-not-committed` is the one row where the record does better than today: the reviewer's re-run in the same worktree sees the untracked file and passes. The record's `key` (the working tree at check end, untracked files included) and `clean-at-review` reject it, under the scope that holds the file.
- `dirty-edit-reverted-in-run` is caught by nothing: the tree is the committed tree at the start, at the end and at review, and only the run in between differed. Today's re-run catches it, because it runs on the committed tree.
- `marker-semicolon-*`: with `cmd; echo EXIT=$?` the shell exits 0 although the command failed (`shell-exit` accepts it) and the log says `EXIT=1`, so only a parse of the log's last line rejects it; with `cmd; echo EXIT` the last line is not `EXIT=<n>`. The braced form gives the honest exit (`braced-failing-check`: `shell-exit` and `marker` both reject).

**Residual trust.** Every mechanism above checks a claim against a file that the claimant also writes. An agent with Write access to the ledger (the implementer writes source, tests and the ledger; the reviewer writes the ledger) can write a record, a log with the right `TREE=` line and `EXIT=0`, and the log's hash, with no check run (`forged-record-handwritten-log`: nothing rejects it, under any scope). Today that agent can write `Full check: EXIT=0` in its report with no run, and the reviewer's own run is what catches it; the record gives the lie a better format and removes the second run that would catch it. Today the reviewer writes its own `full check: EXIT=` line, and nothing re-runs that line either: the trust rests on a second agent having really run the check. Under reuse it rests on the first agent, the one whose work is being judged (and the reviewer's line would then say that it read a record, not that it ran). So the record converts "an independent run by a second agent" into "the honesty of whoever wrote the record". What it catches are mistakes: a stale or dirty tree, a wrong command, a misread marker, a log from another run. It does not catch a deliberate false record. What today's re-run catches that no record can: a flake (the second run is a second sample), a false or mistaken report, a stale artifact in the checked tree that the first run missed (an untracked file), and a change of the world between the two runs. What neither catches: a pass that depends on the run environment (1.3 and section 4). Whether that residual is acceptable is the owner's ruling; the probe states it and does not weigh it.

### 1.3 The scope each check reads

From the files, by `node .../s65-tree-probe.mjs --scope .` (C7), which scans tracked files, and from the sources named below.

**The Rust line** (`cargo fmt`, `clippy --workspace`, wasm32 build of three crates, `cargo nextest run --workspace`, `cargo test --workspace --doc`; the module check when it is in):
- `crates/` and `module/` (349 `.rs` files in the two together), `Cargo.toml`, `Cargo.lock`; `module/` with `module/Cargo.toml` and `module/Cargo.lock` when the module check is in.
- `rust-toolchain.toml` exists (channel 1.99.1, target wasm32). **`Cargo.*` does not match it.** Absent from the repo: `rust-toolchain`, `.cargo/`, `.config/nextest.toml`, `clippy.toml`, `rustfmt.toml` and their dot forms.
- Outside `crates/`, through `include_str!`: six files in `prompts/` (23 file-to-target links from files under `crates/`) and `module/src/tables.rs` (`crates/store-client/tests/module.rs`). No `include_bytes!` target outside `crates/`.
- Outside `crates/`, through `env!("CARGO_MANIFEST_DIR")` (16 files): `bench/runs/` (51 tracked files; the `lab` tests `d1_run_inputs`, `k3_run_inputs`, `real_run_inputs`, `summary`, `ta_run_inputs`, `vs_run_inputs`, `run_worlds`), `docs/telemetry/schema-v1.md` (`crates/lab/src/telemetry.rs`, a test that fails when the file is stale), and `scripts/` (`run-real.sh`, `run-worlds.sh`, `grant-operator.sh`, `dev-up.sh`, `stop-server.sh`, `check-secret-leak.sh`). The rest are inside `crates/` (`report/tests/fixtures/`, `bindings/`).
- Untracked state: five test files read or write under `target/` (`d1_run_inputs`, `k3_run_inputs`, `run_worlds`, `ta_run_inputs`, `store-client/tests/module.rs`). The `module.rs` read of `target/agent-world-replica` is in a test marked `#[ignore]` (needs a scratch database), so the full check does not run it; the other four write their own state directories. No tracked input is among them.
- So the Rust line reads, besides the item's three roots: `rust-toolchain.toml`, `prompts/`, `bench/runs/`, `docs/telemetry/` and `scripts/`. Probe row `untracked-unscoped-file-read` and this list are the same hole: a change to `prompts/` is outside the item scope and is read by the check.

**The node chain** (`validate-plan`, `backlog-check --check`, `preflight`, `node --test '.claude/tools/tests/*.test.mjs'`; plus the study's probe test from Task 2 on):
- C7's string-literal scan of the 219 `.mjs` files under `.claude/tools/`, split by whether the file carries a read marker (`import.meta.url`, `REPO`, `ROOT`, `process.cwd`), counts files per root: `.claude/backlog` 29, `.superpowers/sdd` 19, `docs/superpowers` 12, `.claude/backlog.md` 7, `.claude/agents` 6, `.claude/tools` 5, `crates` 5, `.claude/rules` 4, `.claude/skills` 4, `CLAUDE.md` 3, `.claude/hooks` 2, `.claude/links.md` 2, `.claude/settings.json` 2, `bench` 2, and one each of `docs/studies`, `module`, `scripts`. It is a literal count, not a trace: most of the `crates`, `bench`, `module`, `scripts` and `.superpowers/sdd` literals are fixture strings in temporary roots.
- Real reads checked in the source: `preflight.mjs` `filePaths` (`CLAUDE.md`, `.claude/links.md`, every `SKILL.md`, `.claude/agents/*.md`, `.claude/rules/*.md`, `.claude/settings.json`) and the hook scripts (it tests that they are executable, so the file mode is an input; the key includes it); `planner-full-check-text`, `planner-size-text`, `rules-text`, `reviewer-pass-lines-text` and the `step-*-text` tests (the pins on reviewer.md and SKILL.md, among them `step-unit-text.test.mjs`) read `.claude/agents/` and `.claude/skills/`; `spec-rules.test.mjs` and `planner-size-text` read named files under `docs/superpowers/specs/`; `session-digest.test.mjs` reads `.claude/hooks/`; `ledger-rebuild-real.test.mjs` reads three finished ledgers under `.superpowers/sdd/` (2026-11-28-model-routing-from-data, 2026-11-27-unit-pane-and-page, 2026-11-25-deferred-records) through `REPO`; `backlog-check --check` reads `.claude/backlog/` and the plan files; it does not write (`backlog-check.mjs` :4-5: only the no-flag mode rewrites the index, through `writeIndex`).
- **Inputs that are not in any tree key.** `backlog-check --check` asks git whether each closed step's commit is an ancestor of `refs/heads/main` (`lib/backlog-facts.mjs` `gitFacts`: `rev-parse --verify refs/heads/main`, `merge-base --is-ancestor`). That is ref state: the same tree can pass before another lane merges to `main` and fail after, or the reverse. `historyLookup` reads sibling `.worktrees/<id>-*` directories, but only under `--summary` (`backlog-check.mjs` :139-143), not in `--check`.
- So a node-chain step needs, at least: `.claude/` (backlog, agents, skills, rules, hooks, tools, links, settings), `CLAUDE.md`, `docs/superpowers/` (the plan, the specs), and the study directory once the step has its own tests there. The tests that mention `crates/`, `module/`, `bench/`, `prompts/` or `scripts/` do so mostly as fixture strings; I did not trace each one, so the whole-tree rule is the safe reading, not a measured minimum. The ledger directory is excluded safely only because the three ledgers the tests read are finished ones nobody edits.

**One rule for both.** "The whole tree minus `.superpowers/sdd/`" contains every input listed above for both checks (and the item scope does not: it misses five Rust roots and all of the node chain's). What it costs is re-runs when a path the check does not read changes. From section 3.2 (C3): of 190 ranged passes, **9** have a non-ledger gap commit (backlog or plan); in 6 of them the step's check is the node chain, which reads those paths, so the re-run is needed; in 3 the step's check is the Rust line, which does not read them, so the re-run is needless. The item scope would not re-run any of the 9, and would wrongly reuse the 6. A per-check scope (Rust roots above for a Rust step; the whole tree minus `.superpowers/sdd/` for a node step) saves the 3, at the price of a second rule that has to name every root the Rust line reads and stay current as tests gain file reads.

**Commands:** C6 (the table; add `--json` for the rows with `by` and `missed`), C7 (1.3), C9 (the probe's test). The probe prints repo paths, counts and mechanism names only.

**What this means for the record:** (a) the key has to come from the working tree at check end, with untracked files, and be compared with the commit under review, which catches the 3 of 27 implementer checks of section 3.5 that ran before an edit; (b) the item scope misses five of the 16 bad-record cases and leaves the node chain, and five Rust roots, outside the hash, while the whole tree minus the ledger misses two (an edit made and reverted during the run, and a record and log written by hand) and costs 3 needless re-runs in 190; (c) the ledger must be out of the key, and `whole` shows why; (d) the braced form, the plan's exact command, and a log whose first line carries the start key are what catch the marker, command and copied-log cases; (e) no scope or log check stops a record written by the agent that holds the ledger, so reuse trades the second run for trust in the writer; (f) the node chain also reads `refs/heads/main`, which no tree key covers.

## 2. Reviewer re-runs against implementer reports

### 2.1 How many passes, and how this agrees with revexit

- A **pass** is one line of the form `full check: EXIT=<n>` at the start of a line (also after a list dash, or after "Plan ") in a `task-<N>-review.md` or `branch-review.md`: the line the ledger rebuild reads (`review-passes.mjs` `EXIT_LINE`).
- C1 prints `tot 233, nz 2`, not the 213 the study read: the ledgers have gained 20 pass lines since the study's count. The two non-zero lines are the same two as in the study (agent-world:S44: `2026-11-27-unit-pane-and-page/branch-review.md` and `task-8-review.md`).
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

The six count differences (`step1.countDiffs`) are all Rust, in agent-world:S54 and agent-world:S55, and each is exactly **11**: the module check's 11 tests are in one side's total and not the other's (`homes-lodging-and-place-purchases/task-3-review.md:42` 1770 against 1759, `task-6-review.md:32` 1795 against 1784; `home-contents-and-privacy/task-1-review.md:33` 1804 against 1815, `task-4-review.md:47` 1836 against 1825, `task-6-review.md:61` and `task-7-review.md:66` 1851 against 1862). No pair differs in the number of tests run on one tree.

### 2.3 Every pair that disagrees, and every non-zero reviewer pass

`step1.disagreements` (2 entries) and `step1.reviewerNonZeroDetail` (2 entries); the first two rows are the pairs, the third has no implementer side.

| file:line | pass | steps | implementer | reviewer | class |
|---|---|---|---|---|---|
| `2026-11-27-unit-pane-and-page/task-8-review.md:94` | 2 (re-review) | node | `task-8-report.md:54` EXIT=0, 1422 of 1422 | EXIT=1 twice | **agent-world:S43-D3 flake.** Run 1 failed `"/api/node answers rules, rule-group and rule nodes with a rules field; no writes"`, its listing diff naming `.git/objects/maintenance.lock`. The one allowed re-run failed a different test, `"the snapshot reads step specs and child scopes (server --dump)"` (`backlog-view-rules.test.mjs:134`), its diff also naming `maintenance.lock`; that file alone passes 5 of 5. The fix diff is one study markdown file no test reads. Verdict stayed `changes_requested`, fault `context`. |
| `2026-11-29-measure-parallel-test-binaries/task-2-review.md:28` | 1 | Rust | `task-2-report.md:39` EXIT=1 (run 3 on the amended 4fa6762; run 2 at :38 also EXIT=1; run 1 on 85b2ac0, :36, EXIT=0) | EXIT=0 on 4fa6762 | **agent-world:S43-D3 flake on the implementer's side.** Each red run failed one no-writes test naming only `maintenance.lock`, a different test each time. |
| `2026-11-27-unit-pane-and-page/branch-review.md:14` | 1 (branch) | node | none | EXIT=1 | **agent-world:S43-D3 flake.** Both runs red, on `backlog-view-rules.test.mjs:137` and `:185` (no-writes tests), listing diffs naming only `maintenance.lock`; `validate-plan` and `backlog-check` exit 0 run apart. |

- **A real defect the implementer missed: 0** of 131 pairs and of the 2 non-zero reviewer passes. **Another flake (a re-run passed): 0** disagreeing pairs.
- One implementer-side flake with a green re-run sits inside an agreeing pair: `2026-11-27-record-dispositions-and-walk-up/task-3-report.md` (Step 4: first run EXIT=1 on one no-writes test naming `maintenance.lock`, re-run EXIT=0), against the reviewer's EXIT=0 on its first try (`task-3-review.md:5`). Review passes that name `maintenance.lock`: 10; that name a flake or a re-run: 22 (`step1.flakeMentions`); ended red: the 2 above.
- Rust steps: 33 pairs, 32 agree, 1 implementer red (agent-world:S64 T2). Node-only steps: 98 pairs, 97 agree, 1 reviewer red (agent-world:S44 T8).

**Commands:** C1; C2, keys `step1.all`, `step1.rust`, `step1.node`, `step1.unpairedReasons`, `step1.disagreements`, `step1.reviewerNonZeroDetail`, `step1.countDiffs`, `step1.flakeMentions`, `step1.totals`, `step1.ordinals`.

**What this means for the record:** of 131 readable pairs 129 agree, and the 2 that do not are agent-world:S43-D3 flakes (one red on the reviewer's run, one on the implementer's); no pair shows a defect the implementer missed. A record would have turned the reviewer's one flaky red green and would have forced a re-run for the implementer's one flaky red, never the other way.

## 3. Fix-round, re-review and branch-review trees

### 3.1 What the ledgers carry

- 44 step branches are merged to `main` (`step2.merged`). **15 have no ranges and are left out** (`step2.noRanges`): 2026-11-02-v0-store-server-console, 2026-11-08-v0-d1-economy, 2026-11-09-d1-conversation-fixes-and-gate, 2026-11-09-daily-review-report, 2026-11-12-contracts-that-deliver-goods, 2026-11-21-wake-fixes, 2026-11-22-readings-cleanup, 2026-11-23-backlog-view, 2026-11-23-k3-shock-rerun, 2026-11-24-batching-and-cache-health, 2026-11-24-split-during-planning, 2026-11-25-ledger-blocks-and-their-readers, 2026-11-25-order-as-position, 2026-11-25-step-measures and 2026-11-25-the-unit-in-agent-text (3 pass lines, no ranges).
- The other 29 steps hold 224 passes (`step2.totals.passesRead`). 190 have a range: 161 first task reviews, 20 task re-reviews, 8 first branch reviews, 1 branch fix-wave pass (`step2.totals.byKind.*.passes`). 34 have none (`passesWithoutRangeByKind`: 18 first branch reviews, 9 task re-reviews, 5 first task reviews, 2 branch fix-wave passes). A range comes from the pass's `range:` line, else (first reviews) from the task's `complete (commits a..b` line in `progress.md`, else (re-reviews) from a range in the pass's heading. All 190 range tips are on the step branch's first-parent chain (`passesTipNotOnFirstParentChain` 0).
- **The ledger is not committed task by task.** In 28 of the 29 steps every review file first appears in one commit, the close-out (`step2.stepsWhoseReviewFilesAllFirstAppearInOneCommit`); in the 29th (agent-world:S54) in two. Commits touching a step's ledger directory (`step2.ledgerCommitsPerStep`): 1 in 5 steps, 2 in 16, 3 in 6, 5 and 6 in one step each. So the "ledger commit between an implementer's tip and its review" the plan names as typical does not occur here: the ledger changes the tree at the start and at the close-out, after every review.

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
- Of the 4 fix-wave re-reviews with a `range:` line (`2026-11-28-homes-lodging-and-place-purchases/task-4`, `2026-11-28-progress-from-files/task-2`, `2026-11-29-home-contents-and-privacy/task-6` and `task-7`, each pass 2): **the tip lies outside the task's own range in all 4**, so it is a branch fix commit, not the task's fix implementer's commit. Against the last task's tip, 3 of the 4 differ in scope paths (agent-world:S54 task-4: 1 path; agent-world:S55 task-6 and task-7: 2 paths each) and the agent-world:S40 one in 3 paths under `.claude/`. For the 3 whose range is only in a heading: undetermined.
- First branch reviews with a range: **8 of 8 have a tip equal to the last task's tip** (`branchFirstTipEqualsLastTaskTip` 8; `branchFirstTipVsLastTaskTipDiffers` empty). The one branch fix-wave pass with a range (`2026-11-25-orchestrator-cost-and-review-gaps/branch-review.md` pass 2) has a tip differing from the last task's tip in 2 paths under `.claude/`: that is the fix wave (`branchFixWaveRows`).

### 3.5 Implementer checks against the committed tree (agent-world:S53, agent-world:S54, agent-world:S55, agent-world:S75)

For every implementer spawn: its last full check (a `cargo test --workspace` or `cargo nextest run --workspace` run, or the full `.claude/tools/tests/*.test.mjs` glob, as a nested command) against its Edit and Write calls, in transcript order. The spawn's commits are the step branch's commits whose committer time lies inside the spawn's first and last record time (a nested `git commit` leaves no output in the transcript). A check is **stale** when an Edit or Write to a path in those commits came after its end and before the spawn's last `git commit` command (a later edit is not in the commit unless amended, and an amend is a later commit). `total` and `perStep.<tag>`:

| step | implementer spawns | no full check run | no `git commit` | checked | stale under the item's scope (`crates/`, `module/`, `Cargo.*`) | stale under the whole tree minus `.superpowers/sdd/` | stale under every path |
|---|---|---|---|---|---|---|---|
| agent-world:S53 | 6 | 0 | 0 | 6 | 1 (a8e8ec65) | 1 | 1 |
| agent-world:S54 | 10 | 1 (a985c867) | 0 | 9 | 2 (a2f5c1da, a48096a1) | 2 | 2 |
| agent-world:S55 | 13 | 2 (a6b3e1d7, a7c13a45) | 1 (af1819fc) | 10 | 0 | 0 | 0 |
| agent-world:S75 | 2 | 0 | 0 | 2 | 0 | 0 | 0 |
| **total** | **31** | **3** | **1** | **27** | **3** | **3** | **3** |

- **3 of 27** implementer checks ended before an edit to a file that is in the task's commit: the check ran on a tree other than the committed one. The three spawns are the same under all three scopes (`staleScope`, `staleMinusLedger` and `staleAnyPath` list the same ids): every such file was in the item's scope, and the ledger files are written after the commit and are not in it, so the last two scopes cannot differ here.
- 2 more spawns edited a scope file **after their last `git commit`**: a2b8c195 (agent-world:S53) and a9149b9e (agent-world:S55) (`scopeEditAfterLastCommit`). The transcript does not show whether each edit was restored; a shell `git checkout` would not appear.
- agent-world:S75's two implementers (node chain) are clean, and C5, run on the Measures window alone, gives the same two spawns. The 3 spawns with no full check and the 1 with no commit are not in the 27.
- A limit: only Edit and Write calls are seen. A change made by a shell command after the check (a formatter, `sed -i`) is not, so the counts are lower bounds.

**Commands:** C3, keys `step2.totals`, `step2.noRanges`, `step2.distinctGapCommits`, `step2.ledgerCommitsPerStep`; C4 and C5, keys `total`, `perStep`.

**What this means for the record:** no commit touching `crates/`, `module/` or `Cargo.*` lay between a range tip and its review in 190 ranged passes, but plan and ruling commits did in 9, 6 of them in node-chain steps where `validate-plan` and `backlog-check` read those files, so a Rust-only scope would reuse a node check whose inputs changed. The 7 fix-wave re-reviews have tips outside their task (3 of 4 readable ones differ in scope paths) and need their own record or a run; and 3 of 27 implementer checks (11%) ran on a tree other than the committed one, so a record must be compared with HEAD per pass.

## 4. Where the implementer's and the reviewer's runs happen

### 4.1 What the files say

- **Working directory.** One worktree per lane, cut from `main`, and one cargo target directory per worktree, the default `<worktree>/target`; never one shared `CARGO_TARGET_DIR` for two lanes (SKILL.md **Lanes.**, in `### Context`). The implementer and the reviewer of one step work in the same worktree, so by default they share that worktree's `target/`, and they share its working tree.
- **Paid-run override.** While a paid run is live, a build runs with `CARGO_TARGET_DIR` set to a directory outside the run's worktree (the digest and this plan's Global Constraints). Nothing in the transcripts below shows whether a run was live.
- **`flock` under `builds: serialized`.** Only then, every agent running a full check in either lane runs `(flock 9 && <full check>) 9><repo root>/.worktrees/.full-check.lock`, written that way so the paid-run cargo gate still sees the cargo command; only the full checks wait on the lock.

### 4.2 What the transcripts show

C8 reads the implementer and reviewer spawns of the four subagent directories of section 3 (agent-world:S53, agent-world:S54, agent-world:S55, agent-world:S61, agent-world:S62, agent-world:S75): 69 spawns, 34 implementers and 35 reviewers (`spawns.byType`, `spawns.perStep`: agent-world:S53 13, agent-world:S54 20, agent-world:S55 24, agent-world:S61 5, agent-world:S62 2, agent-world:S75 5). A full-check command is a Bash command or a REPL script containing `cargo test|nextest run --workspace` or the node test glob.
- **Where they start.** All 69 spawns start in the main checkout (`startingDirectory`: `isWorktree` false) and reach the worktree by `cd`, `git -C`, `.cwd()` or an absolute path in the command. 50 of the implementer's 108 full-check commands and 47 of the reviewer's 93 name the worktree path in the command text; the rest build the path in a variable (not resolved here).
- **The target directory.** `fullCheckCommands` and `targetForms`, counted by what the command text sets: no `CARGO_TARGET_DIR` (the worktree's default `target/`): implementer 106 of 108, reviewer 88 of 93. Set: implementer 2 (one relative `target/…`, one built from a variable); reviewer 5 (2 relative, 2 absolute in the session's scratchpad directory, 1 absolute to the step's own worktree `target/`). A `CARGO_TARGET_DIR` exported in an earlier command is not seen. I do not know why each override was used, and the counts do not say.
- **`flock`.** 0 of 201 full-check commands. `builds: serialized` was not in force in these steps.
- **Both at the same time against one target.** None. `sameStepSpawnLifetimeOverlaps`: implementer with reviewer 0, implementer with implementer 0, reviewer with reviewer 0, over spawn lifetimes (first to last record) in the same step. A spawn-lifetime overlap is the upper bound on check overlap, so no two same-step checks ran at once. (An earlier cut of this count tried per-check windows; most windows came out zero-width because a dispatched script returns at once, so no per-check figure is given.) 10 spawn pairs overlap across two different steps (`crossStepSpawnLifetimeOverlaps`: agent-world:S54 with agent-world:S61 7 pairs, agent-world:S54 with agent-world:S62 3 pairs); their resolved target paths share none (`sharingATargetPath` 0). That count is partly built in: a command with no `CARGO_TARGET_DIR` gets its own step's `target/` path by construction, and a command whose worktree the scan cannot resolve gets a per-step label, so only the explicit overrides could ever collide; read it as "no override collided", as the lane rule intends. The 69 spawns cover 6 steps run one task at a time; whether read-ahead (an implementer starting while the previous task is under review) ever runs two checks against one target is not shown by these steps.

### 4.3 What a reviewer re-run in the same worktree and the same target can and cannot catch

Catches (same worktree, so it sees what the implementer left):
- **A flake** that shows on one run and not the other (agent-world:S43-D3, section 2.3: in agent-world:S64 T2 the implementer's runs were red and the reviewer's green on the same tree; the reviewer's two red passes in agent-world:S44 were the same flake the other way round).
- **A false or mistaken report**: an implementer's `EXIT=0` that was a loose `cmd; echo EXIT`, a different command, or a run on an earlier tree (the marker, command and stale rows of section 1; 3 of 27 implementer checks in section 3.5 ran before an edit that was committed).
- **A change between the two runs** in the tree or in the refs the node chain reads (`refs/heads/main`).
Does not catch:
- **A pass that depends on the run environment**, because the environment is the same: the same machine, toolchain (`rust-toolchain.toml`, one cargo and nextest install), user, `PATH`, and the same `target/` with its incremental artifacts. If the pass needs an untracked file, a leftover in `target/`, a service on the machine, or a file outside the repo, the second run in the same worktree passes too (`untracked-file-read-not-committed`: the re-run sees the file; a fresh checkout would not).
- **A stale artifact in `target/`** that cargo's own fingerprinting misses: both runs read it. A cold build in a clean target is neither today's re-run nor a record.
- **A run of a different command** by a reviewer that copies the implementer's line: only the plan's text decides, as with the record's `cmd` mechanism.

A record does not change the environment point: it was made in the same worktree and target, so it carries the same blind spot, and it drops the second sample that catches a flake.

**Commands:** C8, keys `spawns`, `startingDirectory`, `fullCheckCommands`, `targetForms`, `sameStepSpawnLifetimeOverlaps`, `crossStepSpawnLifetimeOverlaps`.

**What this means for the record:** (a) in all 6 steps the implementer and the reviewer ran in one worktree against that worktree's default target, one at a time, so a reviewer re-run is a second sample of the same environment; the saving of reusing the record is a second sample, not a different environment; (b) because both runs share the worktree, a reviewer re-run does not catch an untracked file the check read, and the record with `clean-at-review` and an untracked-aware key does; (c) the record changes nothing about environment-dependent passes, and loses the flake sample; (d) the `flock` form was never used in these steps, so its effect on a reuse rule is untested; (e) if read-ahead ever runs an implementer's check beside a reviewer's in one worktree, the two would share a target, and no step here exercises that.

## 5. What the reuse saves now that the check runs under nextest

Point 5 of the item's 2026-11-30 Evidence line. The study's figures were measured before agent-world:S64 and agent-world:S75: "about 180 s per task, about 40 s after L1" (`.claude/backlog/items/S65-reviewer-reuses-a-proven-check.md:13`, `docs/studies/2026-11-29-task-wall-clock/study.md:83`). This section re-measures them against the check as it is on `main` at 8fe0d33, with the Rust line from the plan's Global Constraints and the node chain from the same place.

### 5.1 Today's checks, timed

The commands are C10 (the Rust line, one uncounted priming run, then 3) and C11 (the node chain, 3), run in this worktree one after another. The logs are in `$LOGS` (`/home/lestairon/.cache/agent-world-s65/logs/`, not committed), and C12 reads them, so a re-run of C12 prints the same table. `ps -eo pid,etime,pcpu,args --sort=-pcpu` during the priming run and again after the last node run showed no cargo, rustc or node process but the run's own (the backlog view server and the MCP daemons were idle). The priming run overlapped my own file searches and is not counted. The earlier script that was meant to run all seven runs ended after the priming run (its later calls were not made), so rust-1 to rust-3 and node-1 to node-3 were each run afterwards from a fresh script, one at a time.

| log | wall (s) | EXIT | Compiling lines | passes |
|---|---|---|---|---|
| rust-prime (uncounted) | 125.7 | 0 | 340 | nextest 1851 passed, 45 skipped; doc-tests 0 passed, 1 ignored |
| rust-1 | 66.5 | 0 | 0 | nextest 1851 passed, 45 skipped; doc-tests 0 passed, 1 ignored |
| rust-2 | 66.0 | 0 | 0 | same |
| rust-3 | 65.5 | 0 | 0 | same |
| node-1, node-2, node-3 | 5.6 each | 0 | 0 | 1826 pass, 0 fail (the node suite glob) and 4 pass, 0 fail (the probe test) |

- **Medians:** the Rust line 66.0 s, the node chain 5.6 s (`medianWallS`). The three Rust runs lie within 1.0 s of each other.
- **Counts against agent-world:S64's 1851/0/46** (`.claude/backlog/items/S64-measure-parallel-test-binaries.md:16`): nextest ran 1851 and passed 1851; it skipped 45 and the doc-test pass ignored 1, which is 46 together. I did not check agent-world:S64's own split of that 46. The node figure 1826 equals Task 1's (`task-1-review.md`, its full check line).
- **Warm:** the timed Rust runs have 0 `Compiling` lines; the agent-world:S75 reviewer's warm run had 2 (`.superpowers/sdd/2026-11-30-adopt-nextest-full-check/task-2-review.md:10`). The whole check at 66.0 s is below agent-world:S64's 83.8 s warm (agent-world:S64 item line 16) and agent-world:S75's 79 s for both chains at once; I did not find out why, and the runs are one machine on one day.
- Of the 66 s, nextest's own run is 64.0 s (`nextest.runS` of rust-2); fmt, clippy, the wasm build and the doc-test pass together are about 2 s when warm.

### 5.2 Which steps run which check

`$SAVING` classifies a step by the fenced or bulleted text under its plan's **full check** bullet in `## Global Constraints`: Rust if that bullet holds a `cargo test|clippy|fmt|build|nextest|check|run` command, node otherwise. Steps are the closed step items whose plan is dated on or after agent-world:S53's plan (2026-11-28, `cutoff`). `steps` prints every plan and its kind, and `kinds` the totals. Prose such as "runs no cargo" does not count (my first pattern took the agent-world:S64 plan's "cargo runs are" for a command; the printed list is the corrected one).

| kind | steps | tasks | tasks per step |
|---|---|---|---|
| Rust | 5: agent-world:S54 (8 tasks), agent-world:S62 (1), agent-world:S53 (6), agent-world:S61 (2), agent-world:S55 (8) | 25 | 5.00 |
| node | 7: agent-world:S52 (3), agent-world:S39 (1), agent-world:S40 (8), agent-world:S51 (2), agent-world:S63 (1), agent-world:S64 (3), agent-world:S75 (2) | 20 | 2.86 |

- **agent-world:S64 differs from section 3's table.** Its plan says "builds no Rust of its own, so its own full check runs no cargo", so here it is a node step; the table at :150 and the line at :155 label it Rust. The reviewers' own runs differ by task, not by step: agent-world:S75's T2 reviewer ran the node chain and the Rust line (79 s for both at once), and agent-world:S65's Task 3 reviewer runs both.
- **Still open or not a step:** agent-world:S65 itself (its check is the node chain) is not in the count, nor are the open steps and the split plans.

### 5.3 The saving on the critical path

reviewer.md starts the check unawaited beside the reads (**Batch reads.**), so a review's wall time is about the longer of the two. The saving of not running it is the check's median minus the part that overlaps the reads, and never below 0. The overlap is not measured here; I give a range. **0 s** is the study's reading (the whole check on the critical path). **33 s** is agent-world:S55 T1's reads (`study.md:46`: "diff, report and plan reads were finished by about 33 s"); a bigger read set would leave a smaller saving. Both are in the table (`saving`, `hi` for 0 s and `lo` for 33 s).

A scoped re-review reads less than a task review (the fix diff), so its true overlap is likely smaller and its saving nearer the 0 s column; I used the same range for both and did not measure it. Branch reviews (27 first, 3 later) and the fix-wave re-reviews (7) always run the check, so they are not counted (`ordinals`). The mean fix rounds is **22 scoped re-reviews per 168 first task reviews = 0.131** (`scopedReReviewsPerFirstReview`, C2's `step1.ordinals` over all 44 ledgers, not split by step kind; I apply it to both kinds).

| kind (share of steps) | check median | per task review | per scoped re-review | per step |
|---|---|---|---|---|
| Rust (5 of 12) | 66.0 s | 66.0 s at 0 s overlap, 33.0 s at 33 s | the same | 373.2 s at 0 s, 186.6 s at 33 s |
| node (7 of 12) | 5.6 s | 5.6 s at 0 s, 0 s at 33 s | the same | 18.1 s at 0 s, 0 s at 33 s |
| weighted by the mix | | | | **166.1 s at 0 s, 77.8 s at 33 s** |

Per step is tasks per step × (1 + 0.131) × the per-review saving, weighted 5/12 and 7/12 (`weightedPerStepS`).

**Against the study's figures and the observed rows** (`comparators`):
- The study said about 180 s per task, about 40 s after L1. Today a Rust task review saves 33 to 66 s, close to the "after L1" figure and about a fifth to a little over a third of the 180. A node task review saves 0 to 5.6 s.
- agent-world:S75's rows (`.superpowers/sdd/2026-11-30-adopt-nextest-full-check/progress.md`, review rows): T1 review 22 s, T2 review 175 s, branch review 110 s. T1 ran the node chain only, and its whole spawn (22 s) is longer than the chain (5.6 s), so the reviewer's re-run added nothing to its wall time. T2's reviewer ran both chains in 79 s (task-2-review.md:10) inside a 175 s spawn, so reuse could have cut that spawn by at most 79 s, and by less if the reads overlapped it.
- The whole Rust check is 66.0 s here, against agent-world:S64's 83.8 s warm for the same form and 200.0 s warm for `cargo test` (agent-world:S64 item line 16), so the study's 180 s, which was the `cargo test` form, no longer holds.

**What this means for the record:** (a) the saving is real only for Rust steps, 33 to 66 s per task review and per scoped re-review, 187 to 373 s per Rust step of 5 tasks; for the 7 of 12 recent steps whose check is the node chain it is 0 to 5.6 s, because 5.6 s finishes inside any read, so a record would buy those steps nothing and should not be reused for them; (b) weighted by the mix, a step saves about 78 to 166 s, and a task review 0 to 66 s, against the 180 s per task the item was written on; (c) against this, section 1's risks do not change: the item's scope misses five of 16 bad records and the whole tree minus the ledger two, and a record written by hand passes under every scope, while section 2's mining found 0 real defects in 131 pairs and 2 flakes, both in node-chain checks (agent-world:S44 T8, agent-world:S64 T2) where the reuse buys nothing; the re-run caught no real defect, so giving up the second sample costs little for Rust steps; (d) **plainly:** for node-chain steps and for the item's own scope the saving is smaller than the risk would justify; for Rust task reviews and scoped re-reviews under a whole-tree-minus-ledger key it is 33 to 66 s a review against two holes no scope closes, which is the owner's call, not a finding that settles it; (e) branch reviews and fix-wave re-reviews are not counted and run the check as today.
