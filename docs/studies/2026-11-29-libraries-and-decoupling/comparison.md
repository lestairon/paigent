# Comparison: the libraries-and-decoupling study against the task wall-clock study (2026-11-29)

Status: under study, not a decision. Inputs: this folder's `study.md` (updated 2026-11-29 from `spikes/RESULTS.md`), `docs/studies/2026-11-29-task-wall-clock/study.md` ("WC"), the split plan `docs/superpowers/plans/2026-11-28-v0-e-world-substance-split.md` (the agent-world:S56–agent-world:S60 task outlines), and backlog items agent-world:S34, agent-world:S41, agent-world:S42, agent-world:S50, agent-world:S51, agent-world:S54, agent-world:S55, agent-world:S56–agent-world:S60 at main `ec18ddb`. Numbers marked "estimate" are arithmetic on the two studies' figures, not measurements.

## (a) Where the two studies interact

| Library item | Effect on the full check (WC Q2: about 190 s warm, 95 % of it test execution, run one binary at a time) | Does a WC lever change? |
|---|---|---|
| 1 fsio (new std crate) | +1 lib test binary and +1 doctest run, both small. Removes harness `persist.rs`'s process-wide `TEMP_COUNTER` (tempfile names are random), which helps L1's one-process-per-test model | no |
| 2 thiserror | no new crate; the derive compiles once in harness, report, exporter (lab, loadgen and store-client already compile it through the SDK) | no |
| 3 serde_arrow + `telemetry-schema` | +1 crate, +1–2 test binaries, one new traced-schema test; serde_arrow adds compile time to report and exporter (not measured) | no |
| 4 `text-rules` | +1 pure crate: it must join the wasm32 line of the full check and `.claude/rules/pure-crates.md`'s `paths:` | L2's wording (below) |
| 5 `world-ports` | +1 pure crate, same two additions. `view.rs`'s tests (`:279–575`) stay in harness (they use `SimWorld`), so no test moves between binaries. store-client keeps harness as a dev-dependency, so `cargo test --workspace` still compiles harness before store-client's tests: no serial order changes | L2's wording |
| 6 `lab profile` | moves `run_worlds.rs`/`d1_run_inputs.rs` cases to the subcommand; both are bash-driven and not among the six slow lab binaries (WC Q2) | no |
| proptest | each property runs its case count (256 by default) inside an existing or new test binary: seconds per property in debug, not measured; the plan should set the case count | no |

- **Do more crates mean a slower check?** Four new crates add about four small test binaries and four doctest runs to the serial test phase. Small library crates link in about 1–3 s each (estimate), so about 5–10 s per check, against WC's 181–197 s, of which six lab binaries take 127 s. The crate count is not what makes the check slow, and L1 (parallel binaries) absorbs the added binaries anyway.
- **Does the check order (planner.md:57) need to change for a new crate?** planner.md:57 says only that `## Global Constraints` carries "the full check to run before each commit"; the command itself is written per plan (agent-world:S55 plan `:119`: `… && cargo build -p world-core -p cognition -p store-rows --target wasm32-unknown-unknown`). Each new pure crate must be added to that `-p` list, and to `pure-crates.md`'s `paths:`, or the rule never loads for it. **L2's rewording is the natural place to say once** that the wasm32 build names every crate under `pure-crates.md`, so items 4 and 5 only add a path to the rule file. That ties L2 to items 4 and 5 but forces no order.
- **Spike data for L1, measured by accident (not a cold full check).** In a fresh target dir, the item-6 spike binary (world-core, cognition, harness, reqwest, tokio) built in 8.8 s, and the first lab test binary in 20.4 s. The scratch target dir sits on a **7.6 GB tmpfs** (`/tmp`): one lab test build filled it, and a link failed with no space (spikes/RESULTS.md, spike T). **L1's throwaway worktree needs its `CARGO_TARGET_DIR` on disk**, not under the session scratchpad, or the measurement fails or measures a memory-backed disk.

## (b) What should come first so the other gets cheaper

Per task WC measures about 2.5 full checks at about 190 s, about 475 s of check time. The library umbrella's steps hold about 30 tasks: agent-world:S67 1, agent-world:S68 3, agent-world:S69 7 (six native crates and the pure crates), agent-world:S70 4–5, agent-world:S71 2–3, agent-world:S72 3–4, agent-world:S73 3–4, agent-world:S74 3–4, so 26–31 (estimate, before any plan). agent-world:S56–agent-world:S60 have 39 in their outlines (split plan: 9 + 9 + 8 + 6 + 7).

| Order | Saving per task | Over the 30 library tasks | Over the 39 agent-world:S56–agent-world:S60 tasks | Cost |
|---|---|---|---|---|
| L2 first | up to 30–50 s (WC upper bound) | 15–25 min | 20–30 min | a few words; no owner gate |
| L1 adopted | about 325–375 s (WC estimate, unmeasured) | 2.7–3.1 h | 3.5–4 h | the measurement step (about 12 checks of machine time) and the owner's nextest ruling |
| L3 adopted | about 180 s today, about 40 s after L1 | 1.5 h, or 20 min after L1 | 2 h, or 26 min after L1 | owner's hard-check wording ruling |

- **Recommendation: L2, then the L1 measurement, then L3's record, ahead of both agent-world:S56–agent-world:S60 and the library umbrella.** They are already in that position by structure: agent-world:S34 (order 76) sits before agent-world:S9 (order 81) in the queue, and the digest shows agent-world:S34 as current. The new agent-world:S34 children follow agent-world:S50, so no existing item moves.
- None of the library items makes a lever cheaper, so the other direction gives nothing. The one exception is item 1's removal of a process-wide static, which is too small to order by.
- L1 is worth measuring before any Rust step, not only the library ones. The 39 agent-world:S56–agent-world:S60 tasks pay the check too.

## (c) Overlap with planned items and open owner decisions

| Library item | Files it edits | Planned step that edits the same files (split plan outlines) | Order |
|---|---|---|---|
| U+061C fix | `report/src/feed.rs` | agent-world:S60 (P8 meets agent-world:S13-D14/D15 in `report/src/feed.rs`) | No dependency. A one-line behaviour fix with its test; can run any time it does not share a lane with agent-world:S60 |
| 1 fsio | harness `persist.rs`, report `fsio.rs`, exporter `batch.rs`/`schema.rs`, lab `app/summary.rs` | agent-world:S60 (new export tables or columns: exporter, report) | after agent-world:S60 or in another lane; low overlap |
| 2 thiserror (native and pure, one step) | every error enum; for the pure crates also `module/Cargo.lock` | agent-world:S56–agent-world:S60 add variants (lab, store-client); agent-world:S56, agent-world:S57 and agent-world:S58 bump `STORE_SCHEMA_VERSION` and the module | after agent-world:S60: a mechanical pass is cheapest once the variants exist |
| 3 serde_arrow + telemetry-schema | lab `telemetry.rs`, report `load.rs`/`columns.rs`, exporter | **agent-world:S60 adds "additive columns or new tables under the existing export versioning"** | **Real dependency.** After agent-world:S60 it also migrates agent-world:S60's new tables. Before agent-world:S60, agent-world:S60 writes its tables once in the new form. Placed after agent-world:S60 by default; **re-rank candidate** |
| 4 text-rules | cognition `text.rs`, `words.rs`, report `feed.rs`, lab `console/render.rs`, world-core `turn.rs` | agent-world:S58 (a rule-based topic tagger: `words.rs`'s neighbourhood), agent-world:S59 (briefing text), agent-world:S60 (report feed) | after agent-world:S60 |
| 5 world-ports | harness `port.rs`, `view.rs`, `ledger_delta.rs`, `supervisor.rs`; store-client and loadgen imports | agent-world:S56 (what a guest perceives: `view.rs` `perceive`), agent-world:S57/agent-world:S58 (records, card facts) | after agent-world:S60. A pure move must not run beside steps that edit the moved files |
| 6 lab profile | `scripts/run-real.sh`, `run-worlds.sh`, `aw-db.sh`, lab cli, `bench/runs`, two lab test files | agent-world:S59 ("quiet stretches … in run profiles": a run.json key would change `PROFILE_FILTER`), agent-world:S60 (its paid run) | after agent-world:S60, and **outside any live paid run** |
| proptest (world-core) | new dev tests only | agent-world:S56/agent-world:S57 economy code (rent, home price by motion) | no file conflict. Before agent-world:S57 it would guard agent-world:S57's economy changes: **re-rank candidate** |

**Open owner decisions:**
- **Home price** (agent-world:S54 Decisions 2026-11-29, option (c)): `HOME_PRICE_COINS` is set from a paid run at the full design day length. That run goes through `run-real.sh`. Item 6 must not land while it is live, and it should land before or after that run, not in the middle of a run series that needs the launcher stable.
- **Black box private storage** (agent-world:S55 ruling 2026-11-29): when an owner-facing store client lands (D2), the black box moves to a private table and out of the public log, snapshot and review table. That edits store-rows, module, the record types and `view.rs`, the same files as items 5 and 2b. It has no step yet. Whichever comes second rebases on the other.
- **agent-world:S41/agent-world:S42** (session entry point; fix-now-or-batch) touch pipeline text only. agent-world:S42's batching rule would change how a library step's review findings are handled, but no file overlaps.

## (d) Claims one study makes that the other contradicts or qualifies

1. **Step size.** The libraries study's §3 says "thiserror … one step per crate". agent-world:S51's owner rulings make splits scope-only ("different responsibilities; built, merged and judged apart; needed on main first; economy code apart"), and they drop "one review could not hold the whole step's risk" as a size test. So thiserror is **one step**: one responsibility, a task per crate. The pure crates (world-core, store-rows, the `module/Cargo.lock` entry, the wasm32 build) are **their own task inside it**, because planner.md splits a task, not a step, by kind of risk. The study's per-crate stepping existed so the first step could measure the saving, and spike T has measured it. (Corrected 2026-11-29, same day: the first version of this line gave the pure crates their own step.)
2. **The check the library steps name.** The study's §3 lists each step's targeted checks (for example `store-client/tests/port.rs`, a wasm32 build). WC's figures assume the plan's full check runs before every commit, which stays the gate. The two agree: targeted runs during the work, the full check at each commit (WC L4).
3. **New crates add check time.** WC has no figure for this, and the study implied none. (a) bounds it at about 5–10 s per check (estimate).
4. **Cold build cost.** WC cites the slow-test study's 246.0 s cold check, including 42 s of compiling. The spikes' partial cold builds (8.8 s and 20.4 s) agree in scale with the 42 s. Neither study measured a cold full check, so neither number contradicts the other.
5. No claim in WC is contradicted by a library spike. No library verdict depends on a WC figure.
