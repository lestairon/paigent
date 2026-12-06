# Speculative task loop: ledger replay

Study, 2026-11-24. Read-only over `.superpowers/sdd/*/progress.md`, the plans in `docs/superpowers/plans/`, and `git diff --name-only` on ledger commit ranges. Scripts (in this folder): `files.mjs` (per-task files to `files.json`), `data.json` (figures hand-extracted from the ledgers; tokens and seconds exactly as written), `compute.mjs` (M1–M4 to `results.json`).

## Headline

- **M1, first-pass clean:** 58/96 review units = **60%** over 15 ledgers (pipeline-state has no reviews recorded). By period: the ledgers up to and including track-a, plus v0-c, are 17/44 = 39%; contracts onward are 41/52 = 79%. The last four are 24/27 = 89%. The early group's batched reviews (spike T1–4, d1-economy T1+2, economy-measurements T1–3, fast-ticks T1–2 and T3–6) each count as one clean pass, which flatters the early figure.
- **M2, task-loop wall-clock saved by depth-1 speculation:** pooled over the 5 ledgers that have timing (tier A), **24.9% (optimistic) / 22.4% (conservative)**. Per ledger it ranges from 6% (backlog-view, conservative) to 31% (readings-cleanup). As a share of the *whole step* (planner and branch review included), agent-world:S18 saves only 5.3%, because its planner alone took 3,923 s against a 1,032 s task loop.
- **M3, tokens thrown away:** **0% optimistic / 2.72% conservative** of recorded step tokens (pooled). The worst ledger is backlog-view: 8.1% conservative, 3 restarts in 6 tasks.
- **M4, consecutive tasks sharing a code file:** **13/107 = 12%** (18/107 = 17% with ledger/plan/backlog files counted). Spike pairs follow the executed order (1, 2, 3, 4, 5, 6a, 8a, 11a, 9a; 6a/8a use plan Tasks 6/8 Files). Contracts T19 (the range review and fix over T11–18) is dropped from pairing. `.claude/backlog.md` is touched by no single task range: it is regenerated in the plan, close-out and merge commits. So it is a conflict point between parallel *steps*, not between tasks.

## Per-ledger table

Tier A = per-task implementer and review tokens and durations are recorded. Tier B = fix rounds only; durations and tokens are **missing**, so M2/M3 are not computed for these ledgers and nothing is imputed.

| ledger | tier | M1 clean / units | fix rounds | median impl s | median review s | M4 code overlap / pairs | M2 save opt / cons | M3 wasted (cons.) |
|---|---|---|---|---|---|---|---|---|
| 10-31-spacetimedb-spike | B | 2/6 (33%) | 3 | missing | missing | 0/8 (all files 0/8) | — | — |
| 11-08-v0-d1-economy | B | 6/8 (75%) | 4 | missing | missing | 3/8 (all files 3/8) | — | — |
| 11-09-d1-conversation-fixes-and-gate | B | 1/3 (33%) | 2 | missing | missing | 1/2 (all files 1/2) | — | — |
| 11-09-daily-review-report | B | 0/3 (0%) | 3 | missing | missing | 0/2 (all files 0/2) | — | — |
| 11-10-pipeline-state | B | n/a (no reviews recorded) | 0 | missing | missing | 0/4 (all files 1/4) | — | — |
| 11-11-economy-measurements | B | 1/1 (100%) | 0 | missing | missing | n/a | — | — |
| 11-11-fast-ticks-parallel-seeds | B | 2/2 (100%) | 0 | missing | missing | 0/4 (all files 0/4) | — | — |
| 11-11-pipeline-commands | B | 1/6 (17%) | 7 | missing | missing | 2/5 (all files 2/5) | — | — |
| 11-11-track-a-fixes | B | 1/2 (50%) | 1 | missing | missing | 0/1 (all files 0/1) | — | — |
| 11-12-contracts-that-deliver-goods | A | 11/17 (65%) | 7 | 732 s | 266 s | 4/25 (all files 4/25) | 15.6% / 10% | 4%† |
| 11-21-wake-fixes | B | 6/8 (75%) | 3 | missing | missing | 1/7 (all files 1/7) | — | — |
| 11-22-readings-cleanup | A | 8/8 (100%) | 0 | 1033 s | 905 s | 1/7 (all files 5/7) | 31.2% / 31.2% | 0%† |
| 11-23-backlog-view | A | 3/6 (50%) | 2 | 165 s | 57.5 s | 0/5 (all files 0/5) | 21.7% / 6% | 8.09% |
| 11-23-k3-shock-rerun | A | 4/4 (100%) | 0 | 846.5 s | 92.5 s | 0/3 (all files 0/3) | 22.1% / 22.1% | 0% |
| 11-24-split-during-planning | A | 9/9 (100%) | 0 | 39 s | 59 s | 0/8 (all files 0/8) | 27.6% / 27.6% | 0% |
| v0-c | B | 3/13 (23%) | 10 | missing | missing | 1/18 (all files 1/18) | — | — |

† The denominator is only the task rows (readings-cleanup: planner and branch-review tokens are not recorded; contracts: Tasks 11–16 only), so this percentage is an upper bound.

### M2 / M3 detail (tier A)

| ledger | serial loop s | spec optimistic s (save) | spec conservative s (save) | restarts (cons.) | wasted tok (cons.) | step tokens (denominator) | save as % of whole step wall-clock (opt / cons) |
|---|---|---|---|---|---|---|---|
| 11-24-split-during-planning | 1032 | 747 (27.6%) | 747 (27.6%) | 0 | 0 (0%) | 1,158,565 | 5.3% / 5.3% of 5335 s |
| 11-23-backlog-view | 1773 | 1388 (21.7%) | 1667 (6%) | 3 | 102,926 (8.09%) | 1,272,562 | 13.0% / 3.6% of 2970 s |
| 11-23-k3-shock-rerun | 3999 | 3116 (22.1%) | 3116 (22.1%) | 0 | 0 (0%) | 794,096 | 17.6% / 17.6% of 5021 s |
| 11-22-readings-cleanup | 15142 | 10418 (31.2%) | 10418 (31.2%) | 0 | 0 (0%) | 1,068,000 † | step durations not all recorded |
| 11-12-contracts-that-deliver-goods | 8688 | 7337 (15.6%) | 7816 (10%) | 1 | 43,250 (4%) | 1,080,569 † | step durations not all recorded |

Pooled: serial 30634 s; optimistic 23006 s (24.9%); conservative 23764 s (22.4%); wasted 2.72% of tokens (conservative).

### Per-task data (tier A)

#### 11-24-split-during-planning

| task | impl tok | impl s | pre-review rework tok / s | review tok | review s | fix rounds (F tok/s, RR tok/s) | files (src) | note |
|---|---|---|---|---|---|---|---|---|
| 1 | 44,309 | 83 | — | 53,536 | 94 | 0 | 8 (git 8ba330a..fab1b14) |  |
| 2 | 58,975 | 161 | — | 56,509 | 62 | 0 | 4 (git fab1b14..4dbe677) |  |
| 3 | 38,485 | 39 | — | 30,493 | 12 | 0 | 3 (git 4dbe677..73e906e) |  |
| 4 | 30,973 | 28 | — | 30,958 | 11 | 0 | 4 (git 73e906e..44078c7) |  |
| 5 | 56,063 | 119 | — | 50,358 | 59 | 0 | 3 (git 44078c7..dea1e9b) |  |
| 6 | 57,266 | 88 | — | 44,951 | 51 | 0 | 3 (plan) |  |
| 7 | 26,075 | 21 | — | 30,796 | 16 | 0 | 4 (git e8a776a..5d250f3) |  |
| 8 | 30,014 | 21 | — | 46,794 | 63 | 0 | 2 (git 5d250f3..cd4b3e7) |  |
| 9 | 33,711 | 33 | — | 43,599 | 71 | 0 | 1 (git cd4b3e7..fa6dc5a) |  |

#### 11-23-backlog-view

| task | impl tok | impl s | pre-review rework tok / s | review tok | review s | fix rounds (F tok/s, RR tok/s) | files (src) | note |
|---|---|---|---|---|---|---|---|---|
| 1 | 64,395 | 122 | — | 42,207 | 41 | 0 | 8 (git 332df52..99a164b) |  |
| 2 | 41,287 | 51 | — | 36,430 | 35 | 44795/16, 21849/13 | 4 (git 99a164b..33813c4) | fix for minors only |
| 3 | 60,806 | 208 | — | 59,372 | 65 | 0 | 5 (git 33813c4..8411a77) |  |
| 4 | 60,738 | 358 | — | 57,230 | 115 | 79822/96, 42273/82 | 4 (git 8411a77..e56c3aa) |  |
| 5 | 36,206 | 68 | 40,737 / 97 | 39,362 | 50 | 0 | 4 (git e56c3aa..e9e5b5d) | resumed before review to align to module map |
| 6 | 94,061 | 288 | — | 63,013 | 68 | 0 | 28 (git e9e5b5d..3f69727) |  |

#### 11-23-k3-shock-rerun

| task | impl tok | impl s | pre-review rework tok / s | review tok | review s | fix rounds (F tok/s, RR tok/s) | files (src) | note |
|---|---|---|---|---|---|---|---|---|
| 1 | 68,022 | 946 | — | 45,384 | 101 | 0 | 8 (git dd4e66f..27fa97d) |  |
| 2 | 101,447 | 929 | — | 63,632 | 884 | 0 | 5 (git 27fa97d..0fd7b32) |  |
| 3 | 43,778 | 764 | — | 33,840 | 18 | 0 | 19 (git 0fd7b32..1402745) |  |
| 4 | 98,172 | 273 | — | 76,193 | 84 | 0 | 4 (git 1402745..8ecea46) |  |

#### 11-22-readings-cleanup

| task | impl tok | impl s | pre-review rework tok / s | review tok | review s | fix rounds (F tok/s, RR tok/s) | files (src) | note |
|---|---|---|---|---|---|---|---|---|
| 1 | 98,000 | 1917 | — | 69,000 | 858 | 0 | 14 (git 985d1c1..fdc152c) |  |
| 2 | 80,000 | 1026 | — | 67,000 | 930 | 0 | 9 (git fdc152c..1f7c88f) |  |
| 3 | 69,000 | 1011 | — | 71,000 | 880 | 0 | 10 (git 1f7c88f..a08324b) |  |
| 4 | 64,000 | 1040 | — | 86,000 | 1016 | 0 | 9 (git a08324b..3ef381d) |  |
| 5 | 54,000 | 1690 | — | 60,000 | 962 | 0 | 18 (git 3ef381d..21060b0) |  |
| 6 | 63,000 | 2209 | — | 58,000 | 1049 | 0 | 8 (git 21060b0..6b378c8) | stalled twice at 600 s watchdog |
| 7 | 28,000 | 64 | — | 28,000 | 14 | 0 | 3 (git 6b378c8..403a59a) |  |
| 8 | 101,000 | 365 | — | 72,000 | 111 | 0 | 23 (git 403a59a..43e72eb) |  |

#### 11-12-contracts-that-deliver-goods (Tasks 11-16 only)

| task | impl tok | impl s | pre-review rework tok / s | review tok | review s | fix rounds (F tok/s, RR tok/s) | files (src) | note |
|---|---|---|---|---|---|---|---|---|
| 11 | 121,536 | 865 | 6,692 / 1898 | 97,112 | 297 | 0 | 10 (git f5d1964..7b4a76f) |  |
| 12 | 43,250 | 479 | — | 33,123 | 168 | 0 | 9 (git af61d32..a5eb706) |  |
| 13 | 164,055 | 1133 | — | 75,316 | 326 | 0 | 10 (git eaf9606..43cf200) |  |
| 14 | 139,967 | 1027 | — | 67,766 | 303 | 0 | 9 (git b236419..49c9065) | first run BLOCKED with nothing committed; resumed under a ruling; treated as one implementer run |
| 15 | 93,699 | 456 | — | 56,315 | 75 | 0 | 7 (git efaf73c..740e01d) |  |
| 16 | 115,489 | 599 | 10,860 / 827 | 55,389 | 235 | 0 | 1 (git 12d239c..14d9958) |  |

## M1 counting rules

- **Review unit:** one review dispatch. Batched reviews count once: spike T1–4, d1-economy T1+2, economy-measurements T1–3, fast-ticks T1–2 and T3–6.
- **Excluded, not counted as clean** (no review of their own): all of pipeline-state (the ledger records only test runs); contracts T17/T18 (folded into T19), T3c, T3–T10 (Part 1 prose mixes owner pauses with folded reviews, so it was not extracted); track-a T2–3 (re-review deferred to T6) and T6 (a whole-branch review); fast-ticks T7 (a smoke run with no commit); v0-c T13c (review outcome not in the ledger) and T1–5 (not in progress.md).
- **Not clean:** any fix round after review, including fixes for minors only (backlog-view T2, contracts T20, v0-c T6), and any rework *before* the first review: pipeline-commands T4/T5 "pre-review adjustment", spike 6a/9a, backlog-view T5, contracts T11/T16, and d1-economy T3. For speculation these invalidate N+1 just as a failed review does.
- **Clean:** a minor fixed directly by the orchestrator, with no implementer re-dispatch, still counts as clean (contracts T24). Also clean: contracts T14, whose first run was BLOCKED with nothing committed and then resumed under a ruling. N+1 would only start after a DONE.

## M2 model (stated)

1. One worktree per in-flight task. The speculative N+1 runs in its own worktree on top of N's implementer HEAD. In the backlog-view ledger, T4's re-reviewer saw "full glob fails" caused by T5's half-done work in the *shared* worktree, so sharing one worktree is ruled out.
2. **Depth 1.** N+1's implementer starts when N's *first* implementer run ends, and never before N−1 is accepted. At most one unaccepted task is ahead.
3. N's review starts when N's implementer (plus any pre-review rework) ends and N−1 is accepted. N is accepted when its last re-review returns clean; fix rounds run serially (F then RR).
4. If N is clean, N+1 keeps its work. If N is dirty (a pre-review rework or any fix round):
   - **Conservative (stricter than the task's model):** N+1 restarts from scratch when N is *accepted* (after the re-review, not when N's fix ends), whatever the files. This covers interface breaks with no shared file. Wasted tokens are N+1's implementer tokens prorated by elapsed/duration (capped at 1).
   - **Optimistic (the task's literal model):** N+1 restarts only if N's code files (M4 set, bookkeeping excluded) intersect N+1's. N's own fix-file sets are not recorded per round, so N's whole task file set stands in for them.
5. Contracts: the ledger's token figures on resumed implementers are cumulative ("128,228 tokens" after 121,536), so fix cost = the difference. Durations are read as per run: T14's resume took 406 s after a 621 s first run, so the durations cannot be cumulative.
6. Not modelled (all would cut the savings):
   - **Cold builds:** a fresh worktree pays a cold Rust `target/` build, and the measured durations include warm builds. In readings-cleanup and k3, implementers ran about 900–2,200 s and reviews about 850–1,050 s, mostly cargo time.
   - **CPU contention:** two cargo builds at once on one machine.
   - **Watchdog stalls:** readings-cleanup T6 stalled twice at the 600 s watchdog.
   - **Interface breaks:** plan Interfaces show N+1 can break through an interface without sharing a file. The conservative bound covers this case.
   - **Orchestrator turn time**, and rebase of N+1 onto N's fix commits (assumed free when files do not overlap).
7. The optimistic and conservative bounds are equal wherever every task was clean (split, k3, readings). There the saving is purely N+1's implementer overlapping N's review, so it is capped by review time.

## Natural experiments already in the ledgers

- **Spike:** 8a's implementer ran during 6a's review ("runs alongside the 6a review (read-only)"). 8a's own fix was then *queued* until 6a's fix finished ("no parallel implementers"). Speculation was used, and serialization came back at the fix stage. 11a was then dispatched during 8a's re-review, and 9a during 11a's review.
- **Track-a:** T2–3 were dispatched "to a fresh implementer in parallel (different files, except the money prompt's cell sentence)" during T1's re-review. This is the one recorded speculative run *with* file overlap, and no breakage is recorded. T4's review then, overlapped the T2–3 fix round.
- **v0-c:** T7's implementer started during T6's review. T8's implementer ran alongside fix round 1's *re-review*, not the fix itself: the ledger says "no parallel implementers". The final review ran concurrently with the T8 review.
- **pipeline-commands:** the T1 follow-up implementer ran in parallel with the T6 review.
- **Backlog-view (negative):** T5 was still in progress in the same worktree when T4's re-review ran, which gave a false "full glob fails". This is the failure the separate-worktree rule (assumption 1) prevents.

## Prior art (named, not searched)

- **Zuul dependent pipelines:** test change N+1 on top of N's speculative result; if N fails, everything behind it is re-run without N. This is the conservative model above.
- **GitHub merge queue and Bors:** batch-and-bisect merging.
- **CPU branch prediction / speculative execution:** squash the work after a mispredict. The predictor's accuracy here is M1, and the mispredict penalty is the re-run of N+1.

## Reading

- Speculation pays only when review is a large share of the per-task time and first-pass is high. agent-world:S18-style tool steps fit (100% clean, 27.6% of the loop), but their loop is small next to the planner, which is 74% of agent-world:S18's wall-clock.
- Rust steps show larger absolute savings (readings-cleanup ≈ 79 min of 252), but that rests on reviews that are mostly cargo time, which a cold second worktree and contention would erode.
- Low consecutive-file overlap (12%) means the optimistic bound rarely restarts. The gap between the bounds is therefore whether *interface* breaks (not file overlap) invalidate N+1. Backlog-view's 3 conservative restarts in 6 tasks are the cost case.
