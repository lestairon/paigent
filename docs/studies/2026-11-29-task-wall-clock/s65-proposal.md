# agent-world:S65 proposal: who produces the full-check evidence at review (2026-11-30)

**Status:** proposal for the owner's ruling; nothing here is in force.

No agent, skill or tool text has been edited; every before and after below lives only in this file.

Findings: [s65-discovery.md](s65-discovery.md) (sections 1 to 5). Plan: `docs/superpowers/plans/2026-11-30-reviewer-reuses-a-proven-check.md`. Item: `.claude/backlog/items/S65-reviewer-reuses-a-proven-check.md`.

**How to read the cites.** `§N:L` is section N of `s65-discovery.md` at line L of that file (the file as it stands at e27fa38). `C<n>` is a command from its header block (:13-26), run from the worktree root. A figure with no cite is arithmetic, and its inputs are shown beside it. The two ranges in section 5 are the same arithmetic as §5.3 with one input changed; the formula is written out there.

**What the owner is asked.** Section 7 lists the questions. The recommendation in this file is: reuse the check only for a plan whose full check calls cargo, only in a task review and a scoped re-review, keyed on the whole working tree minus `.superpowers/sdd/`, with the probe's three extra mechanisms (`start-end-key`, `log-binds-key`, `clean-at-review`), at the price of one residual that nothing closes: a record written by hand passes. The saving is real and smaller than the item was written on. On a Rust step of 5 tasks it is about 187 to 429 s (section 5: 186.6 s with the Rust line at its 66.0 s floor, 428.6 s with the 75.8 s run). Averaged over the 12 closed steps since agent-world:S53 (5 Rust, 7 node), with reuse for Rust-line plans only as recommended here, it is about 78 to 179 s a step (77.8 s at the floor, 178.6 s with the 75.8 s run); the item's reuse-for-every-step weighting would read 78 to 189 s, and its 189 includes about 10.6 s of node-step saving (7/12 × 18.1) that the recommendation gives up (189.2 − 178.6 = 10.6).

## 1. Findings in brief

One line per point of the item's 2026-11-30 Evidence line.

1. **How a record could pass without the check (§1, :30-112).** Of 16 bad-record cases the item's scope (`crates/`, `module/`, `Cargo.*`) misses 5, and the whole tree minus `.superpowers/sdd/` misses 2 (an edit made and reverted during the run; a record and log written by hand) (:82, C6). Option A as written (tree key, command, braced `EXIT=` line, log hash, log kept) gives the wrong verdict on 3 more cases under either scope: a file edited during the run and committed, a record written late, and a log copied from another run (:83). The key has to come from the working tree at check end with untracked files, not from HEAD (:51-52). The Rust line reads `rust-toolchain.toml`, `prompts/`, `bench/runs/`, `docs/telemetry/` and `scripts/` outside the item's scope (:96-100). The node chain reads `refs/heads/main`, which no tree key covers (:105).
2. **The review passes against the implementers' reports (§2, :114-162).** 227 pass lines; 131 pairs readable on both sides; 129 agree. The 2 that differ are agent-world:S43-D3 `maintenance.lock` flakes, 0 real defects missed (C2, `step1.disagreements`; :146-156). The reviewer's red passes are 2, not 1: agent-world:S44 task 8 pass 2 (paired) and the agent-world:S44 branch review (no implementer side) (:150-154, C2 `step1.reviewerNonZeroDetail`). The 6 count differences are all exactly 11 tests, the module check counted on one side only (:144).
3. **Fix-round, re-review and branch-review trees (§3, :164-237).** 190 passes carry a range; none has a commit touching `crates/`, `module/` or `Cargo.*` between its tip and the review (:180-183, C3 `step2.totals.byKind`). 9 passes have a plan or backlog commit in the gap: 6 in node-chain steps, 3 in Rust steps (:185). 3 of 27 implementer last checks ran before an edit that was committed (:230, C4). Task re-reviews: 22 scoped and 7 of a branch fix wave (:212). Of the fix-wave re-reviews, 4 have a `range:` line and all 4 have a tip outside their task; the other 3 are undetermined (:215). First branch reviews: 8 of 8 with a range have a tip equal to the last task's tip (:216). The ledger is committed at close-out in 28 of 29 steps, so no ledger commit lies between a task and its review (:170).
4. **Where the two runs happen (§4, :239-270).** Implementer and reviewer of a step use one worktree and, by default, its `target/`: no `CARGO_TARGET_DIR` in 106 of the implementer's 108 full-check commands and 88 of the reviewer's 93 (:251, C8 `targetForms`). No same-step overlap in the 6 steps (:253), `flock` in 0 of 201 commands (:252). A re-run in the same worktree catches a flake, a false report and a change between the runs; it does not catch an environment-dependent pass (:257-266).
5. **What the saving is now (§5, :272-324).** The Rust line is 66.0 s warm (3 runs at 66.5, 66.0, 65.5; 0 `Compiling` lines) and the node chain 5.6 s (:280-288, C12). Of the 12 closed steps since agent-world:S53, 5 are Rust (25 tasks) and 7 node (20 tasks) (:297-300). A review saves 33 to 66 s on a Rust step and 0 to 5.6 s on a node step (:313-314). Both real reviewer runs on record show 2 `Compiling` lines and a longer Rust line: 75.8 s (this ledger, `task-3-review.md`:9, the Rust line alone) and 79 s (agent-world:S75 task 2, `.superpowers/sdd/2026-11-30-adopt-nextest-full-check/task-2-review.md`:10, both chains at once, so context only). Section 5 below carries the 75.8 s.

**Readings of the discovery file that this proposal settles** (the reviews of Tasks 1 to 3 found them; `s65-discovery.md` is not edited in this task, so the corrected reading is the one used here):
- Fix-wave re-reviews: the sentence "The 7 fix-wave re-reviews have tips outside their task" (:237) is true of the 4 with a `range:` line only (:215); 3 are undetermined. Used here: 4 of 4 readable, 3 undetermined.
- Reviewer reds: "the reviewer's one flaky red" (:162) is true at the pair level only. There are 2 red reviewer passes (:150-154). Used here: 2.
- agent-world:S64: section 3's table and :158 label agent-world:S64 task 2 a Rust step; §5.2 (:302) labels it node, because the agent-world:S64 plan says "This step builds no Rust of its own, so its own full check runs no cargo", and its flake was a node test. **Used here: node.** The §2.3 split then reads: Rust steps, the 33 pairs of :129 less every agent-world:S64 pair, all agreeing (the only Rust disagreement was agent-world:S64 task 2, :158), so at most 32 pairs and 0 disagreements; node steps, the 98 pairs plus the agent-world:S64 pairs, with 2 disagreements (agent-world:S44 task 8, agent-world:S64 task 2) instead of 1. C2 does not print pairs per step, so the count of agent-world:S64 pairs that move is not given; the direction is what matters: no Rust pair disagrees. The citation in §5.2 (:302) to "the table at :150 and the line at :155" is the table row at :153 and the line at :158.
- The Rust saving's 66.0 s median is a zero-`Compiling` floor (Task 3's review, minor 2). Section 5 gives the range with and without the 75.8 s.

## 2. The record design, revised

Each item says what option A said (the item's Scope and the Decisions line: tree hash of `crates/`, `module/`, `Cargo.*`, ledger paths excluded, the command, the braced `EXIT=` last line, the test counts, an output-log hash written by the check wrapper), what this proposal says, and which finding moved it.

### 2.1 The hash scope per check kind

- **Option A:** `crates/`, `module/`, `Cargo.*` at HEAD, for every kind of check.
- **This proposal:** one rule, the whole working tree minus `.superpowers/sdd/`, untracked files included, with file modes in the key (`preflight.mjs` tests that hooks are executable, :104). The check kind does not change the scope; it changes whether a record is allowed at all (section 3: Rust-line plans only).
- **What moved it:** the item's scope misses 5 of 16 bad cases and the whole tree minus the ledger misses 2 (§1.2 :82, C6); the Rust line reads 5 roots outside the item's scope (§1.3 :100). Excluding the ledger is required: with the ledger in the key, no record can match its own commit (`ledger-in-hash`, :74, :82). The cost is 3 needless re-runs in 190 ranged passes (a plan or backlog commit in a Rust step, :108, :185).
- **The owner's alternative (question 3):** a per-check scope, the item's three roots plus the five found, for a Rust step. It saves those 3 re-runs and adds a second rule that must name every root the Rust line reads and stay current as tests gain file reads (:108). It is not recommended.
- **Not covered by any key, stated:** `refs/heads/main`, read by `backlog-check --check` (:105). The reviewer's own hard checks `backlog-check` and `validate-plan` stay as they are (reviewer.md **Checks.**, quoted in section 6), so that input is still run at review. That is the reason node-chain plans get no record (section 3), not a gap in a Rust step's key.

### 2.2 The record's fields

- **Option A:** tree hash, command, braced `EXIT=` last line, counts, log hash.
- **This proposal:** JSON, written by a node tool from the finished log:
  - `key`: the working-tree key at check end (rule 2.1);
  - `startKey`: the key at check start, equal to the log's first line `TREE=<startKey>` (written by the check's own command line, 2.4);
  - `command`: the commands the shell traced in the log (the `+trace> ` lines that `set -x` writes after the `TREE=` line, 2.4), joined by ` && `, without the `TREE=` echo, the braced wrapper or an `flock` wrapper (the `flock` form was never used in these steps: 0 of 201, :252, so its effect is untested). The writer takes it from the log, not from an argument, so it is evidence of what the shell ran and not a string an agent typed; there is no separate `shellExit` field, because a writer that reads a finished log has only its `EXIT=` line to read, which is `marker`;
  - `exitLine`: the log's last line, which must read `EXIT=0`;
  - `counts`: parsed from the log (nextest: run, passed, skipped; node: pass, fail), so a reviewer can compare them with the implementer's report; the module check's 11 tests are the one count that has differed between sides, 6 times in 33 Rust pairs (:144), and the traced `command` shows whether the module check ran, so `verify` can compare it with the plan's line for that commit (module check in when the diff touches `module/`, as the plan's Global Constraints say);
  - `logSha256` and `log` (the file name, relative to the ledger);
  - `scope`: the name of the rule used (so a tool change cannot silently change the meaning of an old record).
  No clean-status flag is stored: `clean-at-review` is computed by `verify` from `git status` at review, because a stored flag would be one more claim by the claimant.
- **What moved it:** `start-end-key` and `log-binds-key` catch 3 cases that option A's four mechanisms get wrong (:83); `marker` alone rejects the 2026-11-27 false pass and the failing braced check (:63, :78-79, :86); `shell-exit` is dropped as a mechanism because the writer cannot read a shell exit from a finished log, and no probe row needs it (every row it rejects is rejected by `marker` too, or is the `cmd; echo EXIT=$?` form that `marker` alone rejects, :86). The probe's `command-mismatch` row (:80) modelled a record that honestly holds the subset that ran; option A's `cmd` would compare a typed string to the plan's line, which an agent can type correctly over a subset run. The traced `command` closes that honest-mistake case and does not close a forged log (section 4).

### 2.3 File name and per-pass naming

- **Option A:** one file `task-N-check.json`.
- **This proposal:** `<ledger>/task-<N>-check-<k>.json` and `<ledger>/task-<N>-check-<k>.log`, `<k>` being the pass the record is for: 1 for the task, 2 for the first fix round, and so on (the numbering of `## Re-review <k>` is the fix round; here `<k>` is the fix round plus 1, the pass number of `review-passes`). A fix round writes a new pair for the fix commit's tree.
- **What moved it:** a fix round changes the tree (§3.4 :214: one of the two scoped re-reviews with a `range:` line has a tip that is the fix implementer's commit); one file would be overwritten and the scoped re-review would then find a record of the old tree. The other of the two reviewed the same commit again (:214), for which the first pass's record still matches by key; `verify` therefore looks over all of a task's records for one whose key is the tip's key.

### 2.4 Who writes it, and when

- **Option A:** "the check wrapper", when the implementer's full check ends.
- **This proposal:** the implementer, in two commands around the check, neither of which runs cargo:
  1. the check runs as today through `$` in the braced form of **No idle past the cache.**, its command being `echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x; <the plan's full check> )` (so the first line of the log is `TREE=<startKey>`, and each simple command the subshell then runs is traced as a `+trace> ` line; the subshell confines `set -x`, and `PS4` is set inside it, so the prefix does not depend on the shell), its output to `<ledger>/task-<N>-check-<k>.log`;
  2. after it ends, and before the commit, `node .claude/tools/check-record.mjs write --ledger <dir> --task <N> --pass <k>` reads the finished log, computes `key`, `logSha256`, the counts and the traced `command`, and writes the pair's JSON. It refuses to write when the log's last line is not `EXIT=0`, when its first line is not `TREE=` followed by a key, or when the log holds no `+trace> ` line.
  **How the trace is read.** `write` takes as `command` the lines that begin exactly `+trace> ` (one `+`, then `trace> `), in order, one per simple command, joined by ` && `. A nested level that bash writes as `++trace> ` is not taken. A command substitution in the plan's line shows differently by shell (zsh writes the inner command once as a trace line of the substitution and once as the command that uses it, `+trace> echo nested` twice; bash writes `++trace> echo nested` and then `+trace> echo nested`), so a plan line with a command substitution would read differently by shell; the plan's full check (plan, Global Constraints) has none, and Task 5's tool test pins a zsh-written log and a bash-written log with the same command list. A program that prints a line starting `+trace> ` is the same residual as a log written by hand (section 4).
  **What was tested.** Task 4's review ran the first design, `echo TREE=$(...) && set -x && <line>` inside the braced form, under zsh 5.9.2: the log read `+(eval):1> true`, not `+ true`, and tracing stayed on after the group. Re-run for this fix with the same form: under the harness's `$` (zsh 5.9.2) the log is `TREE=abc`, `+(eval):1> true`, `+(eval):1> echo hi`, `hi`, `EXIT=0`, and the tool's stdout carries `+(eval):1> e=0`, `+(eval):1> echo 'EXIT=0'`, `+(eval):1> echo after` and `+(eval):1> exit 0`; under `bash -c` (5.3.20) the log is `+ true`, `+ echo hi` and the stdout carries `+ e=0`, `+ echo EXIT=0`, `+ echo after` and `+ exit 0`. So a fixed `+ ` prefix fails under zsh and the leak occurs under both. The form above was run under three shells, each time through the braced wrapper of **No idle past the cache.** (`{ ...; } > log 2>&1; e=$?; echo EXIT=$e >> log; exit $e`): the harness's `$` (zsh), `zsh -c` and `bash -c`. All three wrote the same log, `TREE=abc`, `+trace> true`, `+trace> echo hi`, `hi`, `+trace> node -e 0`, `EXIT=0`, and a command run after the group in the same call printed no trace (stdout was only `after`). With a longer line (`cargo --version && node -e 'console.log("+ cargo fake")' && echo "$(echo nested)" && node --test '.claude/tools/tests/nothing*.test.mjs'`), run in the same final form under the same three shells, zsh and bash agreed except for the command substitution above, and a program's own output line `+ cargo fake` stayed distinct from the `+trace> ` lines. A first command that fails (`false && echo never`), run in the final form under all three shells, left `TREE=abc`, `+trace> false`, `EXIT=1` and exit status 1 each time. Not tested: a plan line whose quoting zsh and bash trace differently (the lines tried quote the same way); the `flock` form (0 of 201 commands, :252); a real `cargo nextest` run (the form runs cargo as any command does, and the Task 7 trial runs it); a plan line with an environment prefix (`NAME=value cmd`), which the subshell would trace as part of the command, so the plan's line, which has none, is the only form the tool reads, and a run that needs an environment variable sets it outside the subshell (for example with `$`'s `.env()`).
  **What is left.** The trace is what the shell ran, so a subset run shows as a shorter `command` and mechanism 4 rejects it; an agent cannot make the plan's line appear over a subset run without writing the trace by hand, which is the forged-log residual of section 4 and is not closed. Typing the plan's line into a record is no longer enough, because `write` takes no command argument.
  A fix-round implementer does the same on its fix commit's tree.
- **The cargo gate:** the tool runs no cargo; it reads a log. That keeps the check visible to the paid-run gate, whose blind spots include "a make target or any script file that calls cargo" (`.claude/tools/lib/cargo-gate.mjs` header, quoted in the plan's Context). The wrapper design the item hints at would hide cargo from the gate.
- **What moved it:** the tree the check ran on must be recorded at the start and at the end (:83); the working tree, not HEAD, must be keyed because the implementer checks before it commits (:51); 3 of 27 implementer checks ran before a committed edit (:230).
- **The record is not committed with the task.** The ledger is committed at close-out in 28 of 29 steps (:170), so the record and its log sit uncommitted in the worktree between the implementer and the review. The key excludes the ledger, so a later ledger commit does not change it.

### 2.5 What `verify` compares

`node .claude/tools/check-record.mjs verify --ledger <dir> --task <N> --tip <commit> --cmd <the plan's line, as one argument>` (in a script, the line is a `${}` value of `$`, which quotes it) exits 0 only when every one of these holds for one of the task's records, and prints which one failed otherwise (the probe's mechanisms, §1.1 :34-48, less `shell-exit`, which 2.2 drops):
1. `key` equals the key of the tip's tree, over the scope (`key`);
2. `git status` shows no changed, staged or untracked path in the scope (`clean-at-review`);
3. `startKey` equals `key` (`start-end-key`);
4. the `command` traced in the log equals, command for command and with whitespace normalised, the `--cmd` the reviewer passes, which is the plan's line for this commit (`cmd`);
5. the log file exists in the ledger (`log-file`);
6. its last line is `EXIT=0` (`marker`);
7. its hash is `logSha256` (`log-hash`);
8. its first line is `TREE=<key>` (`log-binds-key`).
Under a read-ahead implementer that has begun the next task in the same worktree, mechanism 2 rejects and the reviewer runs the check: safe, and only slower. No step here shows read-ahead running at all (:270(e)).
It prints the counts and the log's last 15 lines so the reviewer can read them.

### 2.6 How a review that reuses a record writes its `full check:` line

Two separate surfaces, kept apart:
- **The review file's line:** `full check: EXIT=0 (record task-4-check-1.json)`. It matches `review-passes.mjs`'s `EXIT_LINE` (`/^full check: EXIT=(\d+)\b/`, plan Context): a suffix after the number is pinned to read its exit by `review-passes.test.mjs` ("a full check line with trailing text reads its exit", :75-83). It also reads as a pass in `unit-record.mjs` (`strictCheck`, :216-220, which anchors `^EXIT=(\d+)\b` on the text after `full check:`). `ledger-derive.mjs` reads the exit from the pass (`p.exit`, :133), so the rebuild keeps working.
- **The returned `full_check` value:** exactly `EXIT=0`, with no suffix. SKILL.md **Hard checks.** blocks on "anything but `EXIT=0`", so a suffix there would trip the gate. The wording in section 6 keeps the contract value bare and puts the record's name only in the file line. (Question 7 asks the owner to confirm; the alternative is to reword the gate to accept a suffix, which this proposal does not recommend.)

## 3. Which reviews may reuse it

- **Option A:** a task review and a scoped re-review may reuse; the branch review and the fix-wave re-review always run the check.
- **This proposal changes two things and keeps one:**
  1. **Rust-line plans only.** The record is written and reused only when the plan's full check calls cargo. For a plan whose full check is the node chain, the reviewer runs the check as today. Why: the node chain is 5.6 s (§5.1 :288), inside any read, so reuse buys 0 to 5.6 s a review (:314, :324(a)); the node chain reads `refs/heads/main` outside any key (:105); and 6 of the 9 passes with a plan or backlog commit in the gap were node-chain steps, where the item's scope would have wrongly reused (:108, :185). This is a change from option A and question 2 asks for it.
  2. **A scoped re-review reuses only a record for the fix commit's tree** (or for the unchanged tip when the same commit is reviewed again, §3.4 :214). It never reuses the first pass's record for a changed tree: mechanism 1 rejects it.
  3. **Kept: the branch review and the fix-wave re-review always run the check.** The findings do not move this. 8 of 8 first branch reviews with a range have a tip equal to the last task's tip (:216), so a task record could match; the fix-wave re-reviews' tips lie outside their task in all 4 readable cases and 3 are undetermined (:215, so no record of the task would match). The branch review is the one check on the tree that goes to `main`, it runs once a step (27 first branch reviews, :122), and reuse would save one Rust line a step, 66 to 76 s. Question 4 lets the owner choose to let the branch review reuse when its tip equals the last task's tip; the proposal recommends no.
- **What a reviewer still does when it reuses:** runs `verify` in its first script; reads the log's last 15 lines and the counts `verify` prints and compares them with the implementer's report; runs `backlog-check` and `validate-plan` as hard checks (unchanged, they take seconds and read `refs/heads/main`); runs the saboteur and every other check as today; and runs the plan's full check itself when `verify` does not exit 0 or anything in the log tail looks wrong. It writes the `full check:` line of 2.6.

## 4. Residual trust

From §1.2 (:88), against today's baseline in which the reviewer re-runs the check in the same worktree (§4.3 :255-266).

| | today: the reviewer re-runs | with a record (this proposal) |
|---|---|---|
| a stale or dirty tree, a marker that lies, a log from another run | caught: the re-run is on the tree under review, by the reviewer's own command | caught by mechanisms 1 to 8 (§1.2 :62-80), with the three extra mechanisms |
| a subset of the plan's line run, the plan's line typed in the record | caught: the reviewer runs the plan's line | caught by mechanism 4 only because the command comes from the shell's trace in the log; **not caught** if the log's trace is typed by hand (the row below) |
| an untracked file the check read and the commit left out | **not caught**: the re-run in the same worktree sees the file (:72, :262) | caught: `key` includes untracked files and `clean-at-review` rejects (:84) |
| an edit made and reverted during the run | caught: the re-run is on the committed tree (:68) | **not caught** (:85) |
| a record and log written by hand with the right `TREE=` line | caught: the re-run does not read the log (:77) | **not caught under any scope** (:77, :82, :88) |
| a flake | the second run is a second sample (:258) | the second sample is gone |
| a false or mistaken report | caught | caught only if it breaks a mechanism |
| a pass that depends on the run environment | not caught: same machine, toolchain, user and `target/` (:262) | not caught, same blind spot (:266) |

Stated plainly, as the discovery states it (:88): every mechanism checks a claim against a file that the claimant also writes. Today's trust rests on a second agent having run the check; under reuse it rests on the agent whose work is judged. The record turns a lie from a one-line claim into a forged file, but it does not stop one. It catches mistakes, not a deliberate false record. The question is whether the owner accepts that for task reviews and scoped re-reviews of Rust steps; question 1 asks.

What the history shows against it: 0 real defects missed by an implementer in 131 pairs; the 2 disagreements are agent-world:S43-D3 flakes (§2.3 :156); with agent-world:S64 task 2 counted node, no Rust pair disagrees (Findings in brief, agent-world:S64 reading; `s65-discovery.md` :153 and :158 label that step Rust and are not edited, so against that file the one Rust disagreement would be agent-world:S64 task 2, a node-test flake in a step whose plan says it builds no Rust), so the second sample caught nothing in the Rust steps it would be given up in. The 2 red reviewer passes are both node-chain flakes (agent-world:S44), where this proposal keeps the re-run. The record would not have been a reason to give up a sample that ever caught a defect; that is history, and not a guarantee.

## 5. The saving

Source: §5.3 (:305-324), C12 (`node docs/studies/2026-11-29-task-wall-clock/scripts/s65-saving.mjs $LOGS`). The formula (:317): a review saves the check's median minus the overlap with the reviewer's reads (0 s or 33 s, :307), never below 0; per step = tasks per step × (1 + 0.131) × per-review saving, 0.131 being 22 scoped re-reviews over 168 first task reviews (:309); steps are weighted 5/12 Rust and 7/12 node (:297-300); Rust is 5.00 tasks a step (25/5) and node 2.86 (20/7).

**The 66.0 s figure is a floor.** The three timed runs had 0 `Compiling` lines (:283-285). A review runs after a commit, and in the one reviewer run of the Rust line alone on record the check was 75.8 s with 2 `Compiling` lines (`task-3-review.md`:9, this ledger). agent-world:S75's task 2 reviewer saw the same 2 lines and 79 s for both chains at once (`task-2-review.md`:10 of that ledger), which is not a Rust-line figure. So the range is given with both ends.

| | at the 66.0 s floor (C12, :313-315) | with the 75.8 s run |
|---|---|---|
| per Rust task review or scoped re-review | 33.0 to 66.0 s | 42.8 to 75.8 s (75.8 − 33, 75.8 − 0) |
| per Rust step of 5 tasks | 186.6 to 373.2 s | 242.0 to 428.6 s (5.00 × 1.131 × 42.8 and × 75.8) |
| per node task review | 0 to 5.6 s | 0 to 5.6 s (unchanged) |
| per node step | 0 to 18.1 s | 0 to 18.1 s |
| weighted over the mix, as §5.3 counts it (reuse also for node steps) | 77.8 to 166.1 s | 100.8 to 189.2 s (5/12 × 242.0 = 100.8; 5/12 × 428.6 + 7/12 × 18.1 = 189.2) |
| weighted, **reuse for Rust-line plans only (this proposal)** | 77.8 to 155.5 s (5/12 × 373.2) | 100.8 to 178.6 s (5/12 × 428.6) |

- **The ends are not measurements of a real review:** 0 s overlap is the study's reading and 33 s is agent-world:S55 task 1's reads (:307); the overlap was not measured, and a scoped re-review's is likely smaller (:309).
- **Against the item's figure:** the study said about 180 s a task, about 40 s after L1 (:320). Today a Rust task review saves about 33 to 76 s, close to the after-L1 figure and from a fifth to a little over two fifths of the 180 (33/180, 76/180); a node task review saves 0 to 5.6 s. The 180 s was the `cargo test` form (200.0 s warm); the nextest form is 83.8 s warm in agent-world:S64 and 66.0 s in these runs (:322).
- **What is not counted:** the branch review (27 first, 3 later) and the 7 fix-wave re-reviews always run the check (:309). A Rust step's branch review runs it once, 66 to 76 s.
- **What the record costs the ledger:** its log is 194 KB for the Rust line (`rust-1.log` to `rust-3.log`, 194,408 bytes each) and 151 KB for the node chain (`node-1.log`, 151,032 bytes) in `$HOME/.cache/agent-world-s65/logs/` (`ls -l` there). Question 6 asks whether the logs are committed.

## 6. Proposed wording

Quotes are word for word from the files at the worktree's HEAD. Nothing is edited in this task. The proposal's own commands (`check-record.mjs key`, `write`, `verify`) are Task 5's tool; their option names are the ones used in section 2 and are fixed by the ruling.

### 6.1 reviewer.md, description line (:3)

Before:
~~~text
description: Reviews one task's commit against the plan, runs the full check itself, and compares every changed pinned value with the plan. Writes only the plan's ledger directory.
~~~
After:
~~~text
description: Reviews one task's commit against the plan, runs the full check itself or reuses the implementer's verified check record, and compares every changed pinned value with the plan. Writes only the plan's ledger directory.
~~~

### 6.2 reviewer.md, **The check.** (:43)

Before:
~~~text
**The check.** Run the plan's full check yourself and do not rely on the implementer's report of it. Compare every changed golden hash and cap constant against the plan, and list any the plan does not name under `pinned_values_unplanned`. Write your review into the task's ledger under `.superpowers/sdd/`.
~~~
After:
~~~text
**The check.** Run the plan's full check yourself and do not rely on the implementer's report of it, with one exception: in a task review or a scoped re-review of a plan whose full check calls cargo, first run `node .claude/tools/check-record.mjs verify --ledger <ledger directory> --task <N> --tip <commit> --cmd <the plan's full check line, as one argument>` (in a script, pass the line as a `${}` value of `$`, which quotes it). When it exits 0 the implementer's check record is proved for this commit: read the log's last 15 lines and the counts it prints, compare them with the implementer's report, and do not run the check. When it exits non-zero, or the review is a branch review or a fix-wave re-review, or the plan's full check has no cargo command, run the check yourself as above. Compare every changed golden hash and cap constant against the plan, and list any the plan does not name under `pinned_values_unplanned`. Write your review into the task's ledger under `.superpowers/sdd/`.
~~~

### 6.3 reviewer.md, **Batch reads.** (the bullet under **Working in scripts.**, :38)

Needed so that the first script does not start a check the record makes unnecessary. Before:
~~~text
- **Batch reads.** In your first script, start the plan's full check unawaited when your calls come back as `(dispatched #N)` (otherwise await it with the timeout below) and, beside it, gather the commit's diff and stat, the implementer's report, the task's text and the graph queries the review could need that `### Context` does not already carry, fanned out with `Promise.allSettled`; come back only when a result changes the next step.
~~~
After:
~~~text
- **Batch reads.** In your first script, where **The check.** allows a record, run `check-record.mjs verify` first; start the plan's full check unawaited when it exits non-zero, or when no record is allowed, and your calls come back as `(dispatched #N)` (otherwise await it with the timeout below) and, beside it, gather the commit's diff and stat, the implementer's report, the task's text and the graph queries the review could need that `### Context` does not already carry, fanned out with `Promise.allSettled`; come back only when a result changes the next step.
~~~

### 6.4 reviewer.md, **Checks.** (:45), the sentences that name the check you ran

Before (the two sentences; the rest of the paragraph is unchanged):
~~~text
Write `changes_requested` whenever the full check you ran did not end `EXIT=0`; an approval never overrides a failing hard check. Record the full check's last line in your review file as `full check: EXIT=<n>` and in `full_check` (`not run` if you did not see it finish).
~~~
After:
~~~text
Write `changes_requested` whenever the full check you ran or reused did not end `EXIT=0`; an approval never overrides a failing hard check. Record the full check's last line in your review file as `full check: EXIT=<n>`, or `full check: EXIT=0 (record <file name>)` when you reused a record, and in `full_check` as `EXIT=<n>` with nothing after it (`not run` if you did not see it finish).
~~~

### 6.5 reviewer.md, **No idle past the cache.** (:39), its last sentence

Before:
~~~text
Before you write your verdict, you have read the full check's exit code or its `EXIT=` line; a check you did not see finish is not a check you ran.
~~~
After:
~~~text
Before you write your verdict, you have read the full check's exit code or its `EXIT=` line, or `check-record.mjs verify`'s exit code and its printed counts; a check you did not see finish is not a check you ran.
~~~

### 6.6 implementer.md, description line (:3)

Before:
~~~text
description: Implements one task of a plan test-first, runs the plan's full check, commits, and reports status. Writes source, tests and the plan's ledger.
~~~
After:
~~~text
description: Implements one task of a plan test-first, runs the plan's full check and writes its check record, commits, and reports status. Writes source, tests and the plan's ledger.
~~~

### 6.7 implementer.md, **Plan format.** (:28), the sentence that makes the implementer write the record

Before (the part that changes; the header and the last sentence are unchanged):
~~~text
Follow the task's steps in order, run the plan's full check before the commit, make the one commit the task names, and record what you did in the task's report in the ledger directory.
~~~
After:
~~~text
Follow the task's steps in order, run the plan's full check before the commit, make the one commit the task names, and record what you did in the task's report in the ledger directory. When the plan's full check calls cargo, run it as `echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x; <the plan's full check> )` in the braced form of **No idle past the cache.**, its output in `task-<N>-check-<k>.log` in the ledger directory (`<k>` is 1, or the fix round plus 1), and when it ends `EXIT=0`, before you commit, write the record with `node .claude/tools/check-record.mjs write --ledger <ledger directory> --task <N> --pass <k>`.
~~~
The generic `$('{ ' + cmd + '; } > <file> 2>&1; ...')` example in **No idle past the cache.** is unchanged in both agents: `cmd` is the echo and the subshell holding `PS4`, `set -x` and the plan's line, joined by `&&`, which is what that bullet already asks (the `;` inside the subshell come before the plan's line, so none of them hides a failing check; the subshell's exit status is the plan's line's).

### 6.8 SKILL.md **Hard checks.** (:399-411)

"A failing hard check always blocks" and the sentence that the gate covers every review are kept word for word. Before, the sentences that change:
~~~text
The gate covers every review: task review, scoped re-review,
branch review and fix-wave re-review. Each runs the plan's full check itself and
returns `full_check`; for this project's `reviewer` this overrides the
re-review template's "Do not re-run the suite" (it must re-run the suite). When
~~~
After:
~~~text
The gate covers every review: task review, scoped re-review,
branch review and fix-wave re-review. Each returns `full_check`, always as `EXIT=<n>` or `not run` with nothing after it. A branch review and a fix-wave re-review run the plan's full check itself, and so does a task review or a scoped re-review of a plan whose full check has no cargo command or whose check record `check-record.mjs verify` does not accept; only a task review or a scoped re-review of a plan whose full check calls cargo may return the record's `EXIT=0` after `check-record.mjs verify` accepts it, and its review file says so. For this project's `reviewer` this overrides the
re-review template's "Do not re-run the suite" whenever the reviewer runs the check (it re-runs the suite). When
~~~
This rewords only who produces the evidence and the "it must re-run the suite" override. It does not change what is gated: the gate still reads `full_check` and still blocks on anything but `EXIT=0`, for every review.

### 6.9 SKILL.md item 3 (:374-389)

No edit proposed. The scoped re-review finds the fix implementer's record by name (`task-<N>-check-<k>.json` in the ledger it is already given, 2.3) and `verify` searches the task's records by key, so no new spawn input is needed and item 3's sentence on the scoped re-review ("given `task-<N>-review.md` and appends its section...") stays true. If the owner prefers the orchestrator to hand the re-review the record's path, item 3 gains one clause; question 8 names it.

### 6.10 Test pins

- **Changes, `.claude/tools/tests/rules-text.test.mjs`** ("the Checks paragraph is unchanged", :131-135): it pins the whole reviewer.md **Checks.** paragraph by exact string equality (its `CHECKS` constant), and 6.4 changes two sentences of that paragraph, so the test goes red when Task 6 edits reviewer.md. Task 6 replaces the `CHECKS` constant with the paragraph as it reads after 6.4's after text, in the same commit; the test keeps its job of flagging any other change to the paragraph. Measured: 6.1 to 6.8's before and after blocks applied to a clean detached worktree of HEAD, and `node --test '.claude/tools/tests/*.test.mjs'` run there against an unedited detached worktree of the same HEAD: the unedited run ends EXIT=0 with no red test, the edited run ends EXIT=1 with one red test, this one.
- **Changes:** `.claude/tools/tests/step-unit-text.test.mjs`:129, the `hardPara` word list, `'re-run the suite'`. Because the quoted template phrase "Do not re-run the suite" stays in the after text (6.8), `'re-run the suite'` would still pass but no longer pins the override; replace it with `'check-record.mjs verify'` and `'the plan's full check itself'`. Both appear verbatim in 6.8's after text. The other words in the list (`full_check`, `EXIT=0`, `not run`, `changes_requested`, `pinned_values_unplanned`, `checkout_untouched`, `always blocks`, `scoped re-review`, `branch review`, `approved over EXIT=<n>`) stay and still appear.
- **New, reviewer.md:** `'check-record.mjs verify'`, `'branch review or a fix-wave re-review'`, `'verified check record'` (`'check-record.mjs verify'` and `'branch review or a fix-wave re-review'` in 6.2, `'verified check record'` in 6.1). A new test beside `reviewer-pass-lines-text.test.mjs` reads reviewer.md for them.
- **New, implementer.md:** `'check-record.mjs write'` and `'echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x;'` (verbatim in 6.7).
- **New, `review-passes.test.mjs`:** a line `full check: EXIT=0 (record task-4-check-1.json)` reads exit 0 and no problems. The existing test at :75-83 covers a suffix of another form; the new one pins this form.
- **New, `check-record.mjs`'s own test (Task 5):** one test per mechanism of 2.5, and `write` and `verify` tests on a zsh-written log and a bash-written log (the two forms 2.4 shows). The discovery's probe test pins 8 of 57 rows only; disabling `key`, `log-binds-key` or `start-end-key` alone leaves it green because the other of the pair still rejects (Task 2's review, finding 1). The tool's test must reject each mechanism on its own.
- **Files Task 6 must touch.** The plan's Task 6 lists reviewer.md, implementer.md, SKILL.md, `step-unit-text.test.mjs` and the new `check-record-text.test.mjs`. It also touches `.claude/tools/tests/rules-text.test.mjs` (the `CHECKS` constant above) and `.claude/tools/tests/review-passes.test.mjs` (the one new test above; no existing test in it changes, and the measured copy shows none red). Its paragraphs are more than the plan's Interfaces names: **Batch reads.** (6.3), **Checks.** (6.4), **No idle past the cache.** (6.5), both description lines (6.1, 6.6) and the implementer's **Plan format.** (6.7), besides **The check.** and **Hard checks.** The plan's Task 6 step 4 "must pass unedited" list does not include `rules-text.test.mjs`, and it must not: it is edited.
- **Unchanged and still true after the edits:** `reviewer-pass-lines-text.test.mjs` (`'full check: EXIT=<n>'`, the pass-line form is unchanged), `step-review-text.test.mjs` :46-63 (the contract line is unchanged).

## 7. Questions for the owner

Each is answerable yes, no or one named choice; the recommendation is first.

1. **Adopt reuse at all?** Yes, for task reviews and scoped re-reviews of plans whose full check calls cargo, accepting that a record written by hand passes (section 4). Or no.
2. **Which plans?** (a) Rust-line plans only, node-chain plans keep the re-run (recommended: 5.6 s, §5.1, and `refs/heads/main`, §1.3); (b) every plan, as option A says.
3. **Which hash scope?** (a) the whole working tree minus `.superpowers/sdd/`, untracked files included (recommended: misses 2 of 16, 3 needless re-runs in 190); (b) a per-check scope, the item's three roots plus `rust-toolchain.toml`, `prompts/`, `bench/runs/`, `docs/telemetry/` and `scripts/` for a Rust step (a second rule to keep current); (c) the item's three roots only (misses 5 of 16, not recommended).
4. **Which reviews may reuse?** (a) task review and scoped re-review only (recommended, option A); (b) also the first branch review when its tip equals the last task's tip (8 of 8 had it, :216; saves one Rust line a step, 66 to 76 s); (c) the task review only.
5. **Which mechanisms?** (a) option A plus `start-end-key`, `log-binds-key` and `clean-at-review`, so the log's first line is `TREE=<key>` and the commands run are traced as `+trace> ` lines (`set -x` with `PS4` set, in a subshell, same under zsh and bash, 2.4), both written by the check's own command line; `command` is read from that trace, and `shell-exit` is dropped (recommended); (b) option A as written, which gives the wrong verdict on 3 more cases (:83).
6. **Are the logs committed?** The record (a few hundred bytes) is committed with the ledger at close-out; the log is 194 KB for a Rust check. (a) not committed: Task 5 adds one `.gitignore` line for `.superpowers/sdd/*/task-*-check-*.log` and the log lives in the worktree only (recommended); (b) committed with the ledger.
7. **The `full check:` line and the contract.** (a) the file line carries `(record <file>)`, the returned `full_check` stays bare `EXIT=0` (recommended, 2.6); (b) reword the gate to accept a suffix.
8. **The wording.** One named choice: (a) approve section 6 as written, with SKILL.md item 3 unchanged (recommended, 6.9); (b) approve section 6 as written, with item 3 gaining a clause that hands the re-review the record's path (6.9); (c) not approved as written, the owner names the sentence to change in the ruling.
9. **The trial.** After the build, the saving is read at the close-out of the next Rust step that runs under the record and written on agent-world:S65's Evidence, as agent-world:S63 did for its measure (plan, Owner decisions). Yes or no.

## 8. If the owner declines

The step closes on these findings (`s65-discovery.md` sections 1 to 5 and this file). Tasks 5 to 7 are marked not run by the planner. No agent, skill or tool text changes, and the reviewer keeps re-running the check.

If the owner rules on a different design (a different scope, other reuse cases, or no log in the ledger), the planner amends Tasks 5 to 7 before Task 5 starts (plan, Owner decisions).
