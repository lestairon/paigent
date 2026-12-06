# Study: hand-rolled code a library could carry, and how to decouple the project while replacing it

Phase 3 synthesis of the libraries-and-decoupling study, 2026-11-29. Code at main `9e8ac90` (agent-world:S62 closed). Since the Phase 1 base `1bda4b6`, the only product change is `crates/harness/tests/owner.rs`, 11 lines added and 3 removed (`git diff --stat 1bda4b6 main -- crates module`). So every Phase 1 and Phase 2 line reference to non-test code still holds.

Sources, cited by short name:
- **[inv]** `inventory.md` (Phase 1: LOC, inversions §1, duplicates §3, asserts §4).
- **[A]**, **[B]**, **[C]**: `area-a.md`, `area-b.md`, `area-c.md` (Phase 2 research and spikes).
- **[art]**: the owner's design-matrix artifact.
- **[P3]**: checks made for this file against main with `git grep`/`git show` (no build), plus crates.io and GitHub API reads on 2026-11-29.

**Update 2026-11-29 (after the area-a review and spikes, `spikes/RESULTS.md`):** main moved to `ec18ddb` after this file was written: agent-world:S55 changed 60 files under `crates/`, so "every line reference still holds" is stale for `port.rs` (+28 lines), `view.rs` (+93), cognition `constants.rs`, lab `console/render.rs` and world-core `turn.rs`. Lines quoted below are kept as written at `9e8ac90`; where a spike re-measured one, the new figure is marked "2026-11-29" with its `ec18ddb` line.

No number in this file was produced by a workspace build. A line count is lines, not statements. A move is never counted as a removal.

## 0. The answer in five lines

1. **Little generic code is left to replace, because the project already uses libraries for the hard parts.** serde, sha2, rand_chacha, arrow and reqwest cover them [inv §5, B headline]. The removable lines are in seven places: error boilerplate, atomic writes, Arrow row mapping, a handful of duplicates, and shell copies of Rust rules. They add up to about 1,000–1,200 lines, about 60 of them shell. The Rust non-test total in `crates/` and `module/` is 50,260 lines [sum of the inv re-measured sizes, bindings excluded].
2. **Decoupling is the larger gain, and it comes from moves, not crates.** A ports crate (about 660 lines moved) cuts the store adapter's normal dependency on the agent runtime. A telemetry-schema crate replaces table names shared as string literals at 58 sites [inv §1 items 1, 3, 8; P3].
3. **The coupled block the artifact finds (FR1, FR4, FR5, FR6, FR7) is inside the game rules. No library can decouple it.** Spark gates wakes and wakes spend Spark (loops C2, C6). Coin orders buy Spark (C3). Shifts cost Spark and return it as cells (C5). Each is a rule of the world, not a piece of plumbing [art, "Where the coupling comes from"]. None of the six build items below removes a marked cell, a loop or a cross-composite assert.
4. **Build 6, reject 6, park the rest** (§1, §3).
5. **Before item 5 can land, the owner rules on async trait signatures in a new pure crate.** Before property tests go into world-core, the owner rules on whether the ChaCha rule covers test-input generation (§5).

## 1. Ranked table

"LOC removed" means non-test lines deleted net, from the source cited. "Moved" lines are shown separately and count as 0 removed. Risk names what the change could break: **G** the golden hashes, **Y** persona byte-identity, **E** the zero-sum and replay contract, **P** the purity or wasm32 rule, **O** operator and paid-run paths. A dash means none.

### 1a. Build (in the order of §3)

| # | Candidate | What it replaces | LOC removed | Moved | Risk | Verdict |
|---:|---|---|---:|---:|---|---|
| 1 | Shared `write_atomic` over **tempfile 3.27.0** in a new std-only crate (`fsio`) | 5 Rust copies of temp-write-fsync-rename; also fixes `lab/src/app/summary.rs` (fixed temp name, no fsync, temp left on failure) | about 120 (135 down to about 15) [A §1.7] | 0 | O (run-summary.json, which `run-real.sh:544` edits) | **build** |
| 2 | **thiserror 2.0.21**, crate by crate (lab, harness, store-client, report, exporter; then world-core and store-rows) | `impl Display/Error/From` boilerplate: 109 impls, 835 lines in all (740 native, 95 pure) | 370–520 native, **extrapolated from one file** [A §1.2]; about 75 pure [B5]. **2026-11-29, measured on two files (spike T):** 64 % (lab `error.rs`, 205 to 135) and 82 % (harness `roster.rs`) of impl lines; over the 666 error-only native lines (not 740: those include non-error impls) about **480, range 430–550** | 0 | - (Display byte-equal in spike; texts pinned by tests) | **build** |
| 3 | **serde_arrow 0.15.1** (`arrow-60` feature), plus a `telemetry-schema` crate for table names, specs and row types; one nearest-rank percentile beside `DAY_CLOSE_V1` | report `load.rs` mappers (204) and `columns.rs` (54); exporter `ColumnData` (about 90); part of lab's builders (about 100); 2 of the 5 percentile copies (lab `metrics.rs:70`, report `days.rs:43`) | 300–350 [C1] + about 15 percentile [C8] | about 150 specs and names, down out of lab [C1 decoupling; estimate] | - (reader leniency changes in 2 named cases) | **build**, readers first |
| 4 | Pure dedupes, no crate: one `first_object`; a `text-rules` leaf crate for the 4 sanitizer policies, `char_count`, `words`; **unicode-properties =0.1.5 as a dev-only oracle** | cognition `text.rs:118–147` (the world-core copy at `turn.rs:240` stays); the shared lists of 4 sanitizers | 30 [B3] + about 30 of list duplication (110 consolidated) [B4; estimate] | about 360 (sanitizers 110, `words.rs` 216, `char_count`) [inv row 21, 23] | **Y** (`BoundedText` reaches the persona half) | **build** |
| 5 | A ports crate (working name `world-ports`), plus `store-testkit` made dev-only in loadgen | harness's pure parts, which store-client and loadgen import today | about 0 | about 660: `port.rs:1–292` and `:446–460` (about 307), `view.rs` 269, `ledger_delta.rs` 48, `supervisor.rs:38–77` (`DriverInput`, `TickDriver`, about 40) [P3; B2 gave 455 without the traits]. **2026-11-29 (spike P, `ec18ddb`): 694**, compiled for wasm32 | P (new crate under the purity rule) | **build**; Q1 ruled yes 2026-11-29, spike passed |
| 6 | `lab profile check` and `lab profile env`: a Rust subcommand that the scripts eval | shell copies of Rust rules: day length (2 shell copies), the `391` literal in jq, 4 shell money functions, the jq profile schema, the DB-name rule | about 60 shell [A §2.1; estimate]; gain is rules written once | 0 | **O** (every paid run goes through `run-real.sh`; 1,073 test lines pin the script text) | **build**, last; **2026-11-29 spike E passed**: env byte-equal for all 14 committed profiles; behaviour changes: the money rule (the lab's own) and the refusal wording |

Total removed: about 1,000–1,200 lines (120 + 445–595 + 315–365 + 60 + 60, the sum of the rows above; item 2's range is extrapolated). Total moved: about 1,170. **2026-11-29:** with item 2 at 430–550 + 75 pure (spike T), about **1,060–1,230** removed; moved about 1,200 (item 5 at 694).

### 1b. Reject

| # | Candidate | Would replace | Why rejected (evidence) |
|---:|---|---|---|
| R1 | Embedded query engines: **DataFusion 56.0.0, DuckDB 1.20001.0, Polars 0.55.2** | The 436 group/filter/sum lines inside the 5,424 lines of reading definitions | They rewrite syntax and remove no lines. They add 61 new crates (DataFusion), 95 (Polars), or 21 plus a C++ build (DuckDB) [C2, measured with `cargo tree`]. DuckDB's `SUM` widens to `HUGEINT` where the readings saturate, so the coin readings would get a second arithmetic, against E [C2, measured]. |
| R2 | Frameworks that rewrite working fakes or markup: **askama 0.16.1 / maud 0.27.0**, **mockall 0.15.0, turmoil 0.7.2, madsim 0.2.34, shuttle 0.9.10** | HTML pages (1,652 lines); `SimWorld`, `MockModel`, `NoSleep` | About 25 lines removed for 1,652 rewritten, and 4 page pins re-pinned unless a custom escaper is used [C3, spiked]. The doubles are behavioural fakes that also run in production under `lab --mock`; mockall replaces none of them [C6, spiked]. |
| R3 | **clap 4.6.10** (lexopt 0.3.2 optional, not adopted) | 4 argv loops, about 815 lines | Spike over 11 inputs: clap accepts `+5`, refuses repeated flags and replaces every error string on the paid-run path. It saves about 90 lines. The cross-flag refusals (about 110 lines) stay either way [A §1.3]. |
| R4 | **async-openai 0.43.0** | About 230 generic lines of the LLM client | It sends the bearer key to any base URL, which bypasses `sends_key_to` (pinned by 10 tests). Its retry layer stacks on top of harness's retry, so the worst-case call the deadline proof bounds gets longer. It brings reqwest 0.13 beside 0.12 and 24 new crates [A §1.5, read from source]. |
| R5 | Retry crates: **backon 1.6.0, tokio-retry 0.3.2, backoff 0.4.0** | `retry.rs` backoff schedule | `LONGEST_BACKOFF` is a `const fn` result feeding `MAX_CHECK_GAP_TICKS` and the assert at `runner/safe_default.rs:56`. No library schedule evaluates in const context. backoff is unmaintained (RUSTSEC-2025-0012). tokio-retry has a different curve and pulls rand 0.10 [A §1.4]. |
| R6 | Small swaps that a spike showed change behaviour on a rule path: **dotenvy 0.15.7, aho-corasick 1.1.5, atomic-write-file 0.3.1, comfy-table 8.0.1, statrs 0.19.1 / hdrhistogram 7.6.0, serde_jcs 0.4.0** | `.env` parser 81; moderation matcher about 30; atomic writes; console table 84; percentiles; state-hash canonical form | dotenvy expands `$X` inside values, which would alter a secret [A §3, spiked]. aho-corasick misses U+212A KELVIN SIGN, which `to_lowercase` blocks today [B §3, spiked]. atomic-write-file leaves its temp file behind when commit fails [A §1.7, spiked]. comfy-table sizes by display width, against the `chars().count()` rule [C7, spiked]. statrs is `f64` R-8 interpolation; hdrhistogram is approximate [C8, source read]. JCS reorders keys, so every stored `state_hash` changes [B §3]. |

### 1c. Parked, each with its reason

| Candidate | Source | LOC | Why parked |
|---|---|---:|---|
| One field list for store rows (`macro_rules!` callbacks in store-rows) | [B1], spiked | about 240 net | Both hand copies are already compile-checked in both directions (spike). The gain is one list instead of three, at the price of macro errors. Revisit when the next store row is added. |
| proptest 1.12.0, dev-only | [B7], [C5], both spiked | 0 (adds coverage) | Start in native crates (`ledger_delta`, the item-3 percentile), which needs no ruling. world-core properties wait for ruling Q2 (§5). It needs `failure_persistence: None` and a fixed seed (spike). |
| insta 1.49.0 inline snapshots | §5 ruling Q3 | about 15 of mechanism [C4] | Too small to build on its own. If ever, inline mode, never for the two golden constants or the prompt caps. |
| rand / rand_chacha 0.9 → 0.10 | [B6], spiked | 0 | Identical streams in the spike, nothing to gain. It must move both lockfiles in one commit. |
| procfs 0.18.0 | [A §1.6], spiked | about 120 | Tooling only (loadgen). Take it when loadgen is next touched. |
| secrecy 0.10.3 | [A §3] | 0 | Type-level guard only, and the key path is already pinned by `key_safety.rs`. |
| tracing-subscriber 0.3.23 | [A §1.8] | 0 | The prints are operator contracts. No reader needs levels or spans. |
| Shared numeric-flag helper, `parse_fixed`, report bin helper (hand-written) | [A §1.3, §2.2] | about 25 + 50 | Small; do them inside the next step that touches those files. It would also settle the loadgen `+5` inconsistency [A §1.3]. |
| Harness `bench/` into its own crate; `world-sim` and `port-contract` dev crates | [C §3] | 0 (moves of 1,394, 562, 442) | They come after item 5. The bench crate must stay a **normal** dependency of lab, or the asserts `money.rs:37` and `persona.rs:172` stop guarding certification [C §3]. |
| Derive `RECONNECT_BACKOFF_SECS` from `backoff_delay`; one `wait_until` | [A §1.4] | about 30 | Small. The array is summed by `store-client/tests/port.rs:119`, so it is already checked. |
| vergen 10.1.0 (MSRV 1.96.0) for the build id | [P3] crates.io | 32 (`lab/build.rs`) | A dependency to replace a 32-line build script that never fails the build. Not worth it. Not spiked. |
| obake 1.0.5 for versioned envelopes | [P3] crates.io | part of about 200 | Last release 2023-04-20, 33,848 downloads. ~~Its GitHub repository could not be read (the API returned nothing), so maintenance is **unverified**.~~ **2026-11-29:** the repository moved to `cofibrant/obake`: not archived, last push 2025-02-26, 4 open (GitHub API, redirect followed). The envelopes (`snapshot.rs`, `persist.rs`) are short version-then-body decodes tied to `deny_unknown_fields`. Not spiked. |
| parking_lot 0.13.0 for the 8 poisoned-mutex helpers | [inv row 19], [P3] crates.io | about 40 | It removes lock poisoning, which changes behaviour after a panic on purpose. That needs a ruling of its own for about 40 lines. |
| DuckDB offline cross-check of headline readings | [C2] | 0 | An idea for study, not a finding: a second, independent reading run in the existing venv. |
| Report live-feed sanitizer missing U+061C | [B4], P3 verified (`report/src/feed.rs:28` lacks it; `lab/src/console/render.rs:40` has it; `:42` at `ec18ddb`, re-checked 2026-11-29) | +1 | A behaviour fix, not a refactor, kept out of item 4. **2026-11-29:** planned as its own small step (it changes what the live feed shows). |

## 2. Decoupling

### 2.1 What the artifact's coupling is made of, and what a library can reach

The artifact's verdict rests on the strong marks between FR1, FR4, FR5, FR6 and FR7. These run through the Spark allowance (DP-5) on every path [art, "Where the coupling comes from"; loops C2, C3, C5, C6]:
- the wake scheduler and Spark (C2, C6);
- coin orders and Spark (C3);
- shift cost and cells (C5).

The artifact's own test of a mark is "turning DPj's settings changes how well FRi is met". **Nothing in this study changes a setting or its effect.** Each candidate replaces or moves code that carries no game parameter: file writes, error formatting, column mapping, text policies, trait locations, shell copies. So:

- **A library can remove none of the 37 marked cells or 6 loops.** It can only change how much of the codebase each composite's code is tangled with: dependency edges, duplicates, and copies of constants.
- **Only a design change can decouple the block.** The artifact found that no variant breaks the FR1–FR5 cycle except dropping FR5 [art, "How firm is the verdict"]. Its "what would confirm" table names paid A/B runs, not code, as the evidence that is missing.
- **This study cannot support any design change to the block.** It ran no world and measured no partial derivative.
- The artifact's text export lists the cells only in summary (counts and the 2×2 fine block), so this file maps effects to **loops and asserts**. A cell-level mapping is not available from the text.

### 2.2 Per adoption: seam and effect on the artifact's coupling

The 16 cross-composite asserts are the artifact's 11, all re-found at new lines [inv §4a], plus 5 more [inv §4b]. P3 grepped for `const _: () = assert` and `const {` over the files items 3–6 move or edit: `port.rs`, `supervisor.rs`, `view.rs`, `ledger_delta.rs`, `persist.rs`, `spend.rs`, lab `telemetry.rs`, `cli.rs`, `retention.rs`, `app/summary.rs`, `console/render.rs`, report `src/`, exporter `src/`, cognition `text.rs`, `words.rs`, `prompt/render.rs`, world-core `turn.rs`, `day_length.rs`, and store-client `connect.rs`.
- The one hit is `lab/src/retention.rs:34` (`MIN_RETAIN_DAYS * TICKS_PER_GAME_DAY > PRUNE_DISTANCE_TICKS`). Item 6 reads the day-length rule beside it, but neither moves nor edits it.
- No build item moves or removes an assert.

| Item | Seam it creates or needs | Inventory inversions | Artifact loops and asserts |
|---|---|---|---|
| 1 fsio | Crate boundary (std plus tempfile). No harness, report, exporter or lab sits under all four [A §1.7]. | none; #10 stays | none. Its code is DP-4's state dir and DP-8's export, never a parameter. |
| 2 thiserror | none (a leaf derive) | none | none |
| 3 serde_arrow + telemetry-schema | Crate boundary: names, `TableSpec` and row structs move below lab and report. A test compares each row's traced schema with its spec, because a short schema drops fields silently [C1, spiked]. | removes #8 (string literals: 33 + 14 + 8 + 3 sites [inv]); shrinks #7 | none. All DP-8-internal. `lab/retention.rs:34` sits beside `verify.rs` and is untouched [C1]. |
| 4 pure dedupes | Crate boundary (`text-rules`, no dependencies, wasm32); one function instead of two for `first_object` | halves #4 (report stops importing `cognition::words`; `clock` and the constants remain) | none. It touches DP-3's persona text plumbing only, with `control_only` kept byte-identical by design [B4]. |
| 5 world-ports | **Trait port and crate boundary.** `WorldPort`, `RecordSink`, `TickDriver`/`DriverInput`, `PortError`, the record data, `view` and `ledger_delta`. **Moved constant:** `MAX_SAMPLES_HELD = 48` (`view.rs:204`; `:213` at `ec18ddb`) into `cognition::constants` (it is a tunable outside both constants modules today). | closes #1 and #3 **for normal dependencies only**; #6 can go in the same step; #2 and #5 stay | none. The traits' deterministic-input-order contract (`supervisor.rs` doc) moves with `TickDriver` and keeps E's replay rule in one place. |
| 6 profile subcommand | Process boundary: Rust prints, the shell evals. **Moved constants:** the shell's day-length rule and the `391` literal now read `day_length::validate` and `WORST_CASE_CALL_TICKS`. | the shell half of #11; 2 shell rules in inv §3 | none removed. It touches the DP-4/DP-1 tie through the retention and gate rules (`retention.rs:34`; jq gate at `run-real.sh:267`). Today a retune of the day length or of 391 leaves the shell copies stale with no check. After the change they follow. It **exposes** the tie to the compiler and adds no assert. |

**Item 5 needs a closer look.** store-client imports from harness in four places:
- `port`, `view` and `ledger_delta`;
- `supervisor::{DriverInput, TickDriver}` at `world.rs:32`.

Area B's figure (about 455 lines) covered only the first group [P3]. `DriverInput` holds only world-core types. `TickDriver` returns `impl Future<Output = Result<u64, PortError>> + Send`. Neither uses tokio [P3, `supervisor.rs:42–74`]. The record types move cleanly: every use in `port.rs` of `CallError`, `Completion`, `Refusal`, `RetryError`, `SPEND_REFUSAL`, `UNPRICED_REFUSAL` and `is_refusal` is at `:293` or later, in `error_class`, `retry_error_class` and `CallHead`, which stay in harness [P3].

After the move, store-client keeps harness only as a **dev-dependency**:
- `mirror.rs:424` and `:481` use `SimWorld` inside `#[cfg(test)]`;
- `tests/port.rs:17` uses `port_contract`.

That dev edge goes away only with the parked `world-sim` and `port-contract` splits [C §3].

**Ruling between [A] and [C] on how to cut store-client off from reqwest.** Area A §1.5 and §5 propose a default `openrouter` feature on harness, with store-client taking `default-features = false`.
- Under resolver 2 that works for builds without lab (`cargo build -p loadgen`, `cargo test -p store-client`).
- In any build that includes lab, Cargo unifies the feature on, so the adapter compiles reqwest anyway [C §3].
- More to the point, the feature leaves store-client's manifest edge to harness in place, so inversion #1 (the adapter depends on the runtime) stays open. Only the crate boundary removes it.

**Use the crate boundary (item 5). Reject the feature route.** The two areas do not offer two build items. They offer one.

### 2.3 Independent of any adoption: seams worth having

These are design-level moves. "Supported" means this study has code evidence for the benefit. None of them reaches the coupled block.

- **Supported: tunables that live outside both constants modules.**
  - `MAX_SAMPLES_HELD` (`view.rs:204`) [P3]
  - `MIN_RETAIN_DAYS` (lab, derived) [inv §4a]
  - `JITTER_SALT` (loadgen `run.rs:38`) [inv row 25]
  - world constants hard-coded in `tools/worlds-live/worlds.py:16–18` [A §2.3]

  Moving each into `world_core::constants` or `cognition::constants`, or reading it from the run profile, is a K-rule fix. It makes an existing tie visible. It decouples nothing.
- **Supported: the shell rule copies (item 6).**
- **Correction to [A] §1.4.** It says a change to `MAX_TRANSIENT_ATTEMPTS` "must be checked by hand against 391". That is false. `crates/harness/src/model.rs` test `worst_case_call_ticks_matches_retry_policy` already asserts `attempts·REQUEST_TIMEOUT + Σ backoff == WORST_CASE_CALL_TICKS` [P3]. The tie is checked at test time, not at compile time. Making 391 a `const` derivation would need the retry constants in `cognition::constants`: a moved-constant design change on DP-1, which the deadline proof rests on. The gain is compile time against test time, about 0 lines. **Parked; not recommended now.**
- **Not supported by any evidence here:**
  - moving the cell sale and dividend from DP-4 to DP-5, which the artifact's variant says takes FR4 out of the block [art];
  - changing the wake-gap or Rested settings;
  - turning fairness (FR5) into a constraint.

  These are game-design choices. The artifact's evidence for each is a judgment, or the agent-world:S14 simulation, and it names paid A/B runs as the missing measurement. A library study cannot add to that.

## 3. Ordered plan

**Ordering rule, in the artifact's terms.** In the strong-only reordering "FR8 comes last because it only reads from others" [art, "The matrix"]. DP-8 does have outgoing edges, and the reorder tolerates them because they are not strong marks: loop C1 runs from discipline status to refill (DP-8 → DP-5), and the asserts `safe_default.rs:56` and `money.rs:37` tie DP-8 to DP-1 and DP-4. None of the DP-8 code the build items touch (export, readers, error text) is on those edges. Items that touch only DP-8 or tooling go first. Items whose code sits under DP-4's plumbing come next. Items that move a DP-1 or DP-4 constant go last. Inside each band, smaller blast radius comes first.

Each item is one `/step`. "Check" is what the step's review runs. "Spike first" is what to do in a scratch crate before planning.

**1. fsio: one atomic write** (tooling, DP-8 and DP-4 storage).
- **Gain:** about 120 lines removed (5 copies to 1); `summary.rs` gains fsync and a unique temp name [A §1.7].
- **Check:**
  - harness resume tests (`tests/loops.rs`)
  - exporter `a_failing_export_leaves_no_manifest_and_no_tmp`
  - `batch.rs:279`, rewritten to check the prefix and suffix of the new temp name
  - lab `tests/shock_samples_resume.rs`
- **Puts at risk:** run-summary.json for `run-real.sh:544` (O). G, Y and E: none, because no hash covers file names.
- **Spike first:** none needed. [A] spiked both the 9-line helper and the failure path.

**2. thiserror** (no composite). One step per crate, lab and harness first.
- **Gain:** 370–520 native lines removed, extrapolated [A]. The first step measures the real figure on `lab/src/app/error.rs` (206 lines) before any other crate is done. About 75 more in pure crates [B5]. **2026-11-29, measured (spike T):** lab `error.rs` 205 to 135 lines with byte-identical `Display` and `source()`; harness `roster.rs` 275 to 257; re-extrapolated about 480 (430–550). Two hand `From` impls stay in lab, to keep `source()` `None`.
- **Check:**
  - every pinned error text: lab `format_errors.rs`, `cli.rs` refusal tests, `key_safety.rs`
  - `source()` unchanged: use `#[error(transparent)]` or plain fields; do not add `#[from]` onto a non-transparent variant [A §1.2]
  - a wasm32 build of world-core and store-rows
  - `module/Cargo.lock` gains thiserror 2.0.21 [B5]
- **Puts at risk:** the "never echoes the value" errors (`ConfigError::NotAUrl {}`), which keep no field. G, Y, E: none.
- **Spike first:** none. [A] and [B] each spiked byte-equal Display.

**3. serde_arrow and telemetry-schema** (DP-8).
- **Order inside the step:**
  1. readers (report `load.rs`, `columns.rs`);
  2. the schema crate;
  3. exporter `ColumnData`, only once `report/tests/common/mod.rs` (523 test lines) builds from row structs;
  4. builders last, after the shape-check test exists [C1].
- **Gain:** 300–350 lines removed [C1], plus one percentile shared by lab's day close and report's reading [C8]. Inversion #8 is gone.
- **Check:**
  - `each_table_round_trips_every_column_through_an_export`
  - `schema_doc_is_current`
  - lab `tests/export.rs` (19)
  - exporter (18)
  - report `tests/*`
  - a new traced-schema-against-`TableSpec` test
- **Puts at risk:** reader leniency, named in the plan. An out-of-range integer and a wrongly typed column now fail where they used to read 0 or `None`. Both happen only after a retype, which the versioning rule already turns into a new table name [C1]. `dropped_optional` needs `deserialize_with`. G, Y, E: none. The coin readings keep their Rust arithmetic.
- **Spike first:** none beyond [C1]'s two. All 48 writer-to-reader type pairs were run.

**4. Pure dedupes** (DP-3 and DP-8 text plumbing; wasm32).
- **Gain:** about 60 lines removed; one source for each sanitizer policy and for `char_count`; half of inversion #4 gone.
- **Check:**
  - `cognition/src/prompt/tests.rs` pins byte-identical
  - the persona system-half equality test, unchanged
  - `turn.rs`'s 26 inline tests, including 12 that reach `first_object` [B3]
  - report `tests/feed.rs` (5)
  - console `clean_maps_bidi_and_zero_width_to_spaces`
  - the new `unicode-properties` oracle test: every listed char is Cf, Zl or Zp, and Bidi_Control is covered by the display policies
  - wasm32 build of the new crate
- **Puts at risk:** **Y.** `is_forbidden` (`text.rs:28`) feeds `BoundedText`, which persona and memory text use [B4]. It must stay the same function. A test pinning `truncate` and `BoundedText::new` output goes in before the move.
- **Spike first:** none. [B] ran the 2,000,000-input fuzz of `first_object` and the full-range Unicode check.

**5. world-ports** (DP-4 and DP-1 plumbing; no parameter moves except `MAX_SAMPLES_HELD`). The same step makes `store-testkit` dev-only in loadgen by moving `run_key` [C §3].
- **Prerequisite:** owner ruling Q1 (§5).
- **Gain:** about 660 lines moved, 0 removed. store-client and loadgen stop compiling reqwest and the OpenRouter client in their normal build (inversions #1 and #3). loadgen's normal tree loses store-testkit (192 lines).
- **Check:**
  - `cargo tree -e normal -p store-client` and `-p loadgen` show no harness and no reqwest
  - `store-client/tests/port.rs` (`store_world_passes_the_port_contract`), `rows_drift.rs`, `replay.rs`
  - harness `tests/supervisor.rs` (10) and `tests/loops.rs` (17)
  - a wasm32 build of the new crate
- **Puts at risk:** E only if the moved `TickDriver` doc or a `view` fold changes. It is a pure move. `store-client/tests/replay.rs` and `state_hash_golden_after_fixed_tick` are the guard. G and Y: none.
- **Spike first:** a scratch crate with one return-position-`impl Future` trait over `core::future` plus one serde type, built for `wasm32-unknown-unknown` on 1.99.1. ~~This is **unverified**: no Phase 2 spike built such a trait for wasm32.~~ **Done 2026-11-29 (spike P): passes**, in the minimal form and in the real shape (the moved code copied unchanged from `ec18ddb`); the copy also shows that `rejected_excerpt` (private, uses `Completion`) stays in harness beside `error_class`, `retry_error_class` and `CallHead`.

**6. lab profile subcommand** (DP-1 and DP-4 constants reach the shell; the O path).
- **Gain:** the shell's 2 copies of the day-length rule, the `391` literal, the 4 money functions, the jq schema and the DB-name copy all become reads of the Rust rule [A §2.1]. It is a gain in rules written once, not in lines.
- **Check:**
  - lab `tests/run_worlds.rs` (20 tests) and `d1_run_inputs.rs`, moved to the subcommand in the same commit
  - for every `bench/runs/*/run.json`, the env the subcommand prints equals what today's `set_day_length_env` and `PROFILE_FILTER` marker blocks produce. Both sit inside the `# BEGIN profile_loading` / `# END profile_loading` block (`run-real.sh:243–359` at main), which `d1_run_inputs.rs:694` already cuts out and runs in `bash`; no launcher run
  - no `run-real.sh dry-run` either: it sends the key to OpenRouter (`GET /key`, `GET /models`, `run-real.sh:78`, `:404–408`). No network call, no paid run
- **Puts at risk:** **O.** Every paid run's launcher. The step must land when no paid run is live, per the project rule.
- **Spike first:** write the subcommand against two existing `run.json` profiles in a scratch copy of the scripts, and diff the env it prints against today's `set_day_length_env` and `PROFILE_FILTER` output. **Done 2026-11-29 (spike E): passes** over all 14 committed profiles and 47 mutants × 5 environments: byte-equal env and stderr for every committed profile; the only disagreements are money values (the shell's `valid_usd` accepts zero and any size and refuses `.5`; the lab's `parse_usd` refuses zero and over-ceiling and accepts `.5`). Refusal texts also differ (146 of 191 joint refusals; three are pinned as substrings in `d1_run_inputs.rs`). `eval "$(…)"` hides a refusal; the script must capture first.

## 4. What was not measured

- **thiserror's line saving across all 94 native impls.** 370–520 is extrapolated from one file [A §6]. **2026-11-29: measured on two files, re-extrapolated to 430–550 over 666 error-only lines (spike T).**
- ~~**The wasm32 build of RPITIT port traits** (item 5's spike).~~ **Closed 2026-11-29 (spike P).**
- **The moved-LOC figure for item 5.** **2026-11-29: 694 at `ec18ddb`, from a compiled copy (spike P).** It comes from line ranges (`port.rs:1–292`, `:446–460`, `supervisor.rs:38–77`) and [B]'s view and ledger_delta counts. Comments and doc lines are included, and it was not brace-matched.
- **Item 3's builder saving** (about 100) is [C]'s per-column estimate. The schema-crate move (about 150) is an estimate made here.
- ~~**xshell and duct dependency counts** come from crates.io dependency lists, not a lockfile resolve.~~ **2026-11-29: resolved, 2 and 6 (spike R).** **syn 3.0.10 under clap_derive** came from a fresh resolve and was not checked further [A §6]. **2026-11-29:** not a new major; the workspace lock already has syn 3.0.9 (serde_derive).
- **async-openai's Retry-After handling** is read from a doc comment [A §6].
- **The fsync behaviour** of tempfile and atomic-write-file is read from source; strace was not available [A §6].
- ~~**obake's maintenance:** the GitHub API returned no repository data.~~ **2026-11-29: verified (moved to `cofibrant/obake`).** **vergen and obake were not spiked** (still not, 2026-11-29: skipped as optional; neither verdict depends on a spike).
- **DataFusion's overflow and float-order behaviour** is from memory [C2]. DuckDB was measured on the Python build 1.5.6, not the Rust crate's engine.
- **No world run, paid or mock.** No change to any FR-DP cell was measured, and none is claimed.
- **Cell-level mapping to the artifact.** The text export gives counts and loops, not each cell's evidence.
- **[A]'s completeness.** [A] was written without an advisor check. The gaps closed here:
  - ranks 11 (envelopes), 15 (build metadata) and the row-19 lock helpers had no candidate; they are now in 1c;
  - the feature-route conflict with [C] (§2.2);
  - the false "checked by hand" claim about 391 (§2.3);
  - its jq gate line, `:269`, is `:267` at main.

  **Still unverified in [A]:** (2026-11-29: all three closed; area-a.md now opens with a dated review section of 17 corrections)
  - ~~xshell and duct, from README only, not spiked;~~ resolved (spike R); still not spiked as runners, which no verdict needs;
  - ~~listeners' licence and maintenance beyond its crates.io figures;~~ MIT, maintained (spike R);
  - ~~`reqwest-retry`'s dependency list, not resolved.~~ resolved: it also brings reqwest 0.13 (spike R).

## 5. Rulings

**Q1. May a new pure ports crate carry async trait signatures?** **Owner, 2026-11-29: "Yes for async trait signatures".**
- **Recommend yes**, under a written rule for that crate: no I/O, no clock, no runtime crate (no tokio), `std`/`core::future` only, `BTreeMap` only, and a wasm32 build in its check.
- The traits are already return-position `impl Future + Send` with no `async` keyword and no tokio import (`port.rs:101–115`, `supervisor.rs:72`) [P3]. The "no async" rule names world-core, cognition and store-rows only.
- **Cost of yes:** one more crate under the purity rule, and the wasm32 spike of item 5.
- **Cost of no:** two crates, a pure `world-view` (record types, `view`, `ledger_delta`) and a `ports` crate for the three traits. That is one more manifest and one more dependency edge for store-client, with the same decoupling.

**Q2. Does "randomness only from `ChaCha8Rng::seed_from_u64(seed ^ x ^ SALT)`" cover test-input generation (proptest)?** **Owner, 2026-11-29: "No for randomness and chacha8".** Read as: no, the rule does not cover a property test's case generator, so proptest may be used, world-core included, with `RngSeed::Fixed` and `failure_persistence: None`; the rule still covers every stream that reaches world state or a pinned value. The owner can correct this reading.
- **Recommend:** the rule covers every stream that can reach world state or a pinned value. A property test's case generator reaches neither, if it runs with `RngSeed::Fixed` and `failure_persistence: None`.
- Until the ruling, start proptest in native crates (`ledger_delta`, the item-3 percentile), where the path rule does not apply [C5].
- **Cost:** world-core's zero-sum and replay properties wait for the ruling. That costs nothing today, since `soak.rs` and the seed sweeps stay either way [B7, C5].

**Q3. insta or expect-test** (the conflict between [B8] and [C4]).
- **Ruling:** neither is built now, because the measured mechanism at stake is about 15 lines [C4]. If one is ever adopted, **insta, in inline mode**.
- **Evidence:**
  1. expect-test's repository is archived: GitHub `archived: true`, last push 2026-11-10 [P3]. Its last release is 1.5.1 of 2024-12-21 [C4].
  2. C's objection, that the pin moves out of the test file, came from a spike of insta's **file** snapshots. insta's README says inline snapshots "are stored right in your source file", updated through `cargo-insta` [P3, README read]. That answers the objection, at the cost of the `cargo-insta` tool.
  3. insta's default `auto` mode never overwrites an accepted value; it writes a pending file [B8, source read].
  4. insta 1.49.0 has 43.6M recent downloads against expect-test's 11.4M [P3 crates.io].
- **Under either tool**, `GOLDEN_HASH_SEED_7_TICK_1`, `GOLDEN_ORDER_SEED_7_TICK_1`, the prompt caps and the persona equality test stay hand-written [B8, C4].

**Q4. Crate boundary or cargo feature to cut store-client off from reqwest?**
- Ruled in §2.2: crate boundary.
- A's feature would cut reqwest out of builds without lab (loadgen, store-client alone) under resolver 2, but not out of any build that includes lab, where features unify [C §3]. It also keeps store-client's dependency on harness, so inversion #1 stays open.
- **Cost of the boundary:** the item-5 step and its Q1 ruling. **Cost of the feature:** smaller now, but the inversion stays.
