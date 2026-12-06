# Area B: pure crates, determinism and the store contract

Phase 2 of the libraries-and-decoupling study, Group B. Written 2026-11-29 against the study worktree at `51209c6` (main `1bda4b6` plus the Phase 1 inventory; agent-world:S62 since merged on main is test-only and touches nothing here). It builds on `inventory.md` (rows 20–26, 33–35; §1 inversions 1–5 and 9) and does not re-derive it. No product code was changed.

## 0. Method

- **Spikes.** All spikes ran in standalone scratch crates under the session scratchpad (`spike-b/`). Each crate depended only on the candidate crates, built with its own `CARGO_TARGET_DIR` and used `cargo +1.99.1` (the repo's `rust-toolchain.toml` channel). The target dir was deleted at the end. The hand-written functions under test were copied verbatim from the code into the spike, so "identical" below means identical to today's code, not to a paraphrase.
- **Registry and repo figures.** Taken on 2026-11-29 from two sources:
  - the crates.io API: version, release date, licence, declared MSRV, all-time and recent (90-day) downloads;
  - the GitHub API: `open_issues_count`, which counts open pull requests as well as issues, last push date, and archived flag.
- **Dependency counts.** These are distinct crates in `cargo tree -e normal --no-dedupe`, the root crate excluded.
- **API claims.** API claims come from the crate source in `~/.cargo/registry/src` or from a compiling spike. Claims that come only from memory or a README are marked **(unverified)**.
- **Spike facts used throughout:**
  - **wasm32.** One lib crate depends on `thiserror =2.0.21` (no default features), `unicode-properties =0.1.5` (general-category only), `aho-corasick =1.1.5` (no default features), `rand 0.10`/`rand_chacha 0.10` (no default features), `serde_json 1.0.154` and `sha2 0.10`. It **builds for wasm32-unknown-unknown on 1.99.1**.
  - **No randomness or clock in the wasm tree.** `cargo tree --target wasm32-unknown-unknown -e normal -i getrandom` prints nothing. getrandom enters only through the dev-dependency `proptest`, and resolver 2 keeps it out of the normal build.
  - **serde_json map order.** `cargo tree -e features -i serde_json` shows only `default`/`std`. No candidate, dev-dependencies included, turns on `preserve_order`, so `serde_json::Value` maps stay `BTreeMap`-ordered. world-core's state holds no `serde_json::Value` (rg). The only `f64` in world-core is `chat.rs`'s `cost_to_micros` input, which is converted to integer micros before it is stored.

## 1. Verdicts at a glance

| # | Rank | Candidate | Replaces | LOC at stake (non-test) | wasm32 | No I/O | Iteration | Bytes identical | MSRV vs 1.99.1 | Verdict |
|---|---:|---|---|---:|---|---|---|---|---|---|
| B1 | 2 | One field list for the store rows (hand-written `macro_rules!`, no crate) | the conversion copies in `module/src/store.rs` and `store-client/src/rows.rs` | 280 (74 + 206), about 240 net | yes (built with spacetimedb =2.14.0) | yes | n/a | yes (pure copies) | n/a | **try in a step** |
| B2 | 1 | Move harness's pure parts into a pure crate (a move, no library) | `view.rs` 482 total, `ledger_delta.rs` 48, `LlmCallRecord`/`ReviewItem` data | about 455 non-test moved (view 269 + ledger_delta 48 + record types `port.rs:174–292` 119 + `ReviewItem` about 19) | must stay pure | yes | BTreeMap already | unchanged | n/a | **adopt** (decoupling) |
| B3 | 5 | `first_object`: one copy, optionally `serde_json::StreamDeserializer` | cognition `text.rs:118–147` (duplicate of world-core `turn.rs:240–272`) | 30 (dedupe) / 63 (stream) | yes (serde_json already) | yes | n/a | **identical on 2,000,000 fuzzed inputs** | 1.71 | **adopt dedupe**; stream **reject for now** |
| B4 | 3 | Sanitizer policies in one module, `unicode-properties` as a test oracle | four sanitizers (cognition ×2, report, lab) | about 110 | yes | yes | n/a | kept, by keeping explicit sets | none declared | **adopt** the consolidation; the crate as **dev-dependency only** |
| B5 | 4 | `thiserror` 2 in the pure crates | the Error-enum share of 15 hand impls | about 75 | yes | yes | n/a | yes (Display spiked identical) | 1.77 | **adopt** (low value), if Group A adopts it workspace-wide |
| B6 | 6 | `rand`/`rand_chacha` 0.9 → 0.10 (upgrade, not replacement) | nothing hand-rolled | 0 | yes | yes | n/a | **identical streams in spike** | 1.85 | **optional upgrade**; keep the exact pins |
| B7 | 7 | `proptest` for ledger and replay invariants | the hand loops in `world-core/tests/soak.rs` (754 test lines) | 0 non-test | dev only | needs `failure_persistence = None` | seeded | n/a | 1.88 | **try in a step** (additive) |
| B8 | 8 | `insta` (or the archived `expect-test`) for exact-string golden pins | hand-updated raw-string pins (`world-core/tests/wire.rs` 74 literals, prompt tests) | 0 non-test | dev only | in CI writes nothing; locally writes `.snap.new` | n/a | pins exact values | 1.66 | **try in a step** on one file |

Rank: ranked by non-test LOC at stake, with moves ranked by the LOC moved (B2) and ties at 0 ranked by expected value. The B numbers are labels only.

Rejected after a shallow look (§3): aho-corasick, stop-words, serde_jcs and other canonical-JSON crates, hecs and bevy_ecs, rust_decimal and fixed, madsim and turmoil, serde-reflection, struct-field-names-as-array, facet, o2o, serde_with for `Account`, schemars, and the hex crate (sha2's own `LowerHex` does the job).

The headline. Group B holds very little generic code that a library could take over. The pure crates already lean on serde, sha2 and rand_chacha for the hard parts. What remains is mostly duplication (B1, B3, B4) and misplaced code (B2). Removing those is a matter of moving code, not adding crates. The libraries that do pay off here are test-only (B7, B8).

## 2. Deep candidates

### B1. One field list for the store rows (no crate)

**What exists.** There are four row shapes: store-rows `rows.rs` (9 row structs), the module's `#[table]` structs in `module/src/tables.rs` (199 lines, 16 tables), the generated bindings, and store-client's conversions. The conversion functions total 74 lines in `module/src/store.rs` (field-by-field, written as `row.x` accesses, **not** destructured) and 206 lines in `store-client/src/rows.rs` (destructured, every field named, no `..`). `store-client/tests/rows_drift.rs` (2 tests) compares field names at run time by parsing the `{:#?}` output.

The module's copy builds every target with a struct literal and reads `row.x`. That is also checked in both directions, by spike in `neg`:
- a field dropped from the row struct is E0609 (no field) and E0560;
- a field added to the table only is E0063 (missing field in initializer).

So both hand copies are already compile-checked. What B1 buys is one field list instead of three, not extra safety.

**Library search.** Nothing fits. SpacetimeDB itself (repo: 981 open issues and PRs, pushed 2026-11-28) offers no client-side mapping.
- **SpacetimeDB's `SpacetimeType`/`#[table]` on the store-rows types.** This puts the SDK in a pure crate, which breaks the rule. Rejected.
- **o2o 0.5.5** (MIT/Apache, released 2026-07-04, 428k downloads, 6 open issues and PRs, pushed 2026-10-03) derives conversions on a local struct. In store-client both sides are foreign types (bindings and store-rows), so the orphan rule rules out `From` there, and o2o would also have to know both types. Rejected.
- **serde-reflection 0.7.0, struct-field-names-as-array 0.3.0 and facet 0.46.5**. struct-field-names-as-array has 7 open issues and PRs and was last pushed 2024-11-26. They were considered for the drift test's field reading. The bindings derive SATS `__lib::ser::Serialize`, not serde (`bindings/src/module_bindings/*_type.rs:7`), and codegen output cannot be annotated, so none can see the bindings' fields. Rejected. The `Debug`-parsing reader stays.

**Spike (done).** store-rows exports one callback macro per row, for example `balance_fields!($cb)`, which expands to `$cb! { Balance balance BalanceRow { #[module(primary_key)] account: String, amount: i64 } }`. The `#[module(..)]` tokens are plain tokens, so store-rows names no SDK item.
1. store-rows' own `pure_row!` callback emits the plain row struct and drops the module attributes. It builds.
2. **Passing the whole `#[spacetimedb::table]` struct through `macro_rules!` fails** on spacetimedb =2.14.0 (wasm32, 1.99.1). The errors are E0424 (`self` not found) and E0425 (`_table_name` not found) inside the table macro's expansion: a hygiene clash between the forwarded tokens and the proc macro's generated code. Only this one form was tried, so whether some other form works is **unverified**.
3. **Generating only the conversions works.** The `#[table]` struct stays hand-written in the module, and a module-side `convert_row!` callback emits `From<rows::BalanceRow> for Balance` and the reverse, both destructured with every field named. This built to a 157 KB `.wasm` with a reducer that uses it.
4. Negative check: dropping a field from the target struct is a compile error (E0560, E0026) at the invocation. The generated code destructures without `..`, so an extra unlisted field is caught the same way.

**Fit and cost.**
- The field list lives once, in store-rows. The module keeps its `tables.rs` structs (one hand copy, made safe by the destructuring conversions). store-client gets free functions from the same callback, because the orphan rule forbids `From` there.
- The module-only columns (`id`, `started` on `world_meta`, `id` on `prune_state`) need an "extra fields" arm. The spike's `convert!` had one (`extra { id: 0 }`).
- About 280 lines of conversions become about 9 invocations plus about 40 lines of macros. The drift test stays: it is the only guard against stale codegen in `crates/bindings`.
- **Risk:** golden hashes none, since these are pure field copies and `state_hash` is computed from `World`, not from rows. Persona none. The real cost is that macro errors are harder to read than plain code.

**Decoupling.** No crate boundary moves. The seam is "store-rows owns the column list; the module and the client only map". It touches inventory §1 item 9. It does not touch §1 item 1 (store-client → harness) or any compile-time assert.

### B2. The pure parts of harness move to a pure crate (a move, no library)

**What exists (verified by rg).**
- `harness/src/view.rs` imports only world-core, cognition (perception types and constants) and `crate::port::{LlmCallRecord, PortError}`.
- `ledger_delta.rs` imports only world-core.
- store-client has 23 `use harness|cognition` lines.
- `port.rs` is not pure as a whole. It imports `crate::openrouter::{CallError, Completion, Refusal}`, `crate::retry::RetryError`, `crate::spend::{SPEND_REFUSAL, UNPRICED_REFUSAL}` and `crate::gate::is_refusal`. The record **data** (`LlmCallRecord` at `:239`, the `BudgetSource`/`CallPurpose`/`CallOutcome` enums, `ReviewItem`) is plain serde data. The classifiers `error_class(&CallError)` and `retry_error_class(&RetryError)` are runtime code.

**Proposal.** A new crate, working name `world-view`, with dependencies world-core, cognition, serde and serde_json, and the same purity rule as store-rows. It would hold:
- `view.rs` and `ledger_delta.rs`;
- the record data types and `REJECTED_EXCERPT_CHARS`;
- `PortError`, which is pure (`Unknown { agent: AgentId }` and `Store { msg: String }`, `port.rs:30–47`).

The `WorldPort` and `RecordSink` traits use `std::future::Future` but no tokio. They can move to the same crate, or to a `ports` crate if the purity rule is read to forbid async signatures. The rule says "no async" for world-core, cognition and store-rows only, so this needs an owner ruling. `error_class` and `retry_error_class` stay in harness and fill the record's string fields, as they do today.

**Effect.**
- store-client and loadgen depend on `world-view` instead of harness, so the SpacetimeDB adapter stops pulling in reqwest and the OpenRouter client. This closes inventory §1 items 1 and 3.
- Item 2 (store-client → cognition) remains, because the perception types are cognition's.
- Item 5 (harness → store-rows for `order_input`) is unaffected.
- Item 6 (harness re-exporting `world_core::turn::*`) is worth dropping in the same move.

**Constants (K rule).** `view.rs:204 MAX_SAMPLES_HELD = 48` is a tunable outside both constants modules, and store-client reads it (3 sites). Moving it to `cognition::constants` in the same step keeps "every tunable once".

**Risk.** Pure moves: no golden hash, wire or persona change. The `port_contract.rs` suite and `SimWorld` stay in harness (Group C covers moving test support out of libraries).

**Decoupling.** This is a crate boundary. It touches no cross-composite assert. It does not move any `const _: () = assert!` site (none of the 31 asserts listed in inventory §4 is in `view.rs` or `ledger_delta.rs`).

### B3. `first_object`: one copy, and serde_json's stream parser tested as a replacement

**What exists.** Two copies:
- world-core `turn.rs:240–272` scans bytes and uses unchecked `depth -= 1`. That is safe, because the scan starts at the first `{` so depth is at least 1 before any `}`.
- cognition `text.rs:118–147` scans `char_indices` with checked arithmetic.

cognition already uses the world-core copy in `route.rs:14,212`. Only `dream.rs:82` and `narrate.rs:233` use the private copy. No caller stores the extracted slice: `REJECTED_EXCERPT_CHARS` (`port.rs:314`) cuts the raw reply, not the slice.

**Candidate.** `serde_json::Deserializer::from_str(&text[first_brace..]).into_iter::<Value>()` with `byte_offset()`. serde_json 1.0.154 is already a dependency (released 2026-10-11, 1.7 billion downloads, MSRV 1.71, MIT/Apache; repo: 261 open issues and PRs, pushed 2026-11-16).

**Spike (done).** A seeded ChaCha8 fuzz over 2,000,000 strings of up to 24 tokens drawn from `{ } " \ : a 1 space \n é 日 ``` , [ ]` gave:
- the two hand copies returned **identical slices on every input**;
- parsing the hand slice and parsing the stream's slice gave **identical `Value`s on every input** (0 differences);
- whenever the hand slice parsed, the stream's slice was **byte-identical** (0 differences);
- hand cases: fenced reply, escaped quote, `{"a":1}}` and an unclosed object all agree.

There is one designed difference: for `{not json} {"a":1}` the hand copy returns `{not json}` (which then fails to parse) and the stream returns `None`. The caller-visible result, a parse failure, is the same.

**Verdict.**
- **Adopt the dedupe:** delete cognition's copy and call `world_core::turn::first_object` (30 lines, no new dependency).
- **Reject the stream swap for now.** It saves 33 lines but changes the function's contract from "a balanced slice" to "a slice that parses". It also parses each reply twice, since `parse_action` and the dream and narration parsers deserialize the slice again. A fuzz is evidence, not proof, and the hand copy is pinned by 12 of `turn.rs`'s 26 inline tests (the ones that call `parse_action` or `first_object`).

**Decoupling.** This removes one of the two copies listed in inventory §3. No seam or assert is touched.

### B4. Sanitizer policies in one place; `unicode-properties` as the oracle in tests

**What exists (read in full).**

| Copy | Rule |
|---|---|
| cognition `text.rs:28 is_forbidden` | `c.is_control() && c != '\n'`. Used by `BoundedText`, which `persona.rs:11` and `memory.rs` use, so it **reaches the persona half** |
| cognition `prompt/render.rs:244 one_line` | control characters and U+2028/2029, collapsed to one space per run. Heard lines, in the user half |
| report `feed.rs:37 sanitize` | drops ESC sequences (CSI, OSC) whole; `\n \r \t` and U+2028/2029 become a space; drops other control characters and `is_display_hazard` (U+200E, U+200F, U+202A–202E, U+2066–2069, U+2028/2029) |
| lab `console/render.rs:35,51 clean` | control characters and `is_invisible_format` (U+2028/2029, U+061C, U+200B–200F, U+202A–202E, U+2060–2064, U+2066–2069, U+FEFF) become spaces |

**Candidate.** `unicode-properties` 0.1.5 (released 2026-10-31, 274M downloads, `(MIT OR Apache-2.0) AND Unicode-3.0`, no declared MSRV; repo: 2 open issues and PRs, pushed 2026-10-31; it built on 1.99.1 and on wasm32). Its tables are Unicode 18.0.0 (`UNICODE_VERSION` = `(18, 0, 0)`).

**Spike (done, every scalar value 0..=0x10FFFF):**
- std `char::is_control` equals General_Category Cc for every char. The pure crates need no table crate.
- lab's set is a **strict subset** of Cf ∪ Zl ∪ Zp. Switching lab to the category would add **149 code points**, for example U+00AD soft hyphen, U+0600–0605, U+06DD, U+180E, U+206A–206F, U+FFF9–FFFB and Egyptian format controls. The console output would change.
- **Finding:** report's `is_display_hazard` lacks **U+061C ARABIC LETTER MARK**, a Bidi_Control character that lab's list has. The 12-entry Bidi_Control list used in the spike matches the UCD's `PropList-18.0.0.txt`: U+061C, U+200E–200F, U+202A–202E and U+2066–2069, fetched 2026-11-29. U+061C's absence from report is verified by reading `feed.rs`. A live-feed line can therefore still carry one bidi mark.

**Verdict.**
- Keep explicit, named sets. They are security policies, and a category-wide swap changes output (lab) or the persona-reaching rule (cognition).
- Consolidate the four policies into one pure, dependency-free module: `control_only` (persona-safe, byte-identical), `one_line`, `terminal_line` (report) and `table_cell` (lab). Each keeps its exact rule, and the shared lists are written once.
- Add `unicode-properties =0.1.5` as a **dev-dependency** test oracle: every listed char is Cf, Zl or Zp, and every Bidi_Control char is covered by the display policies.
- The report gap is a behaviour change. Fixing it belongs in its own small step with the owner aware. It is not part of this refactor.
- Pin the oracle exactly. A table bump only fails a test, never changes output.

**Decoupling.** The natural home is a new leaf crate, working name `text-rules`, with no dependencies and pure and wasm32. It would hold the sanitizers, world-core's `char_count` (the C rule) and cognition's `words.rs` tokenizer and stopwords. report and lab would depend on it instead of on cognition for these helpers, which removes half of inventory §1 item 4 (`cognition::words`). `cognition::clock` and the constants report reads would remain. The prompt-size caps and the persona byte-identity rule are unaffected as long as `control_only` is the same function; a test that pins `truncate` and `BoundedText::new` output covers that.

### B5. `thiserror` 2 in the pure crates

**What exists.** 15 hand `impl Display / Error / From` blocks in the pure crates (rg), about 160 lines:
- store-rows: `rows.rs` 15 + 8, `day_length.rs` 9, `snapshot.rs` 14 + 11.
- world-core `fixture.rs`: `FixtureError` with three `From` impls, plus `Display` and `Error`, 37 lines.
- world-core `needs.rs` `NeedsError` 9, and `ids.rs` `ParseAccountError` 5 + 10.

Not candidates:
- `ids.rs:14 impl Display for Account` is the store and wire key (`"agent:3"`) and stays hand-written.
- `needs.rs:34–75` (42 lines) is a domain `Display`, not an error.

That leaves **about 75 lines** of error boilerplate in the pure crates. The other roughly 760 of the inventory's 835 lines are native (Group A).

**Candidate.** thiserror 2.0.21: MIT/Apache, released 2026-09-23, about 2 billion downloads, MSRV 1.77, 33 open issues and PRs, pushed 2026-11-23, `no_std` with `default-features = false`. It is **already in the workspace `Cargo.lock` at 2.0.21** (transitive), so no new workspace entry. `module/Cargo.lock` has only thiserror 1.0.69, so it gains `thiserror` and `thiserror-impl` 2.0.21; syn, quote and proc-macro2 are already there.

**Spike (done).** It builds for wasm32. A `#[error("account key {key:?} is not canonical")]` derive gives a `Display` byte-identical to the hand `write!`, including `{:?}` fields. `From` comes from `#[from]`.

**Risk.** Only if a message text is copied wrongly. Error messages are not hashed, but some are pinned by tests, which would catch that.

**Verdict.** Adopt, but only as part of Group A's workspace-wide decision: 75 lines alone do not justify a new rule. **Decoupling:** none (no seam, no assert).

### B6. `rand`/`rand_chacha` 0.9 → 0.10 (an upgrade check, not a replacement)

**What exists.** world-core pins `rand =0.9.2` and `rand_chacha =0.9.0` with no default features. It uses `SliceRandom::shuffle` (`world.rs:258`, seed `seed ^ tick`, the sanctioned exception) and `random_range(0..n)` (`events.rs:142,156,225` with `EVENT_SALT`, and `endowment.rs:242,249` with `ENDOWMENT_SALT`). Nothing is hand-rolled. `module/Cargo.lock` also has rand_chacha 0.3.1, a transitive copy (edge not traced).

**Latest.** rand 0.10.4 (2026-11-15) and rand_chacha 0.10.0, both MSRV 1.85 and MIT/Apache. The repo has 20 open issues and PRs and was pushed 2026-11-15.

**Spike (done).** The same program built against both versions:
- It **reproduces `GOLDEN_ORDER_SEED_7_TICK_1`** (`k1 k2 k0 k6 k4 k3 k7 k5`) under 0.9.2. That validates the harness against the repo's pinned golden.
- For 200 seeds salted with `EVENT_SALT`, `random_range` over `0..2, 0..3, 0..7, 0..100, 0..1000` plus a 13-element shuffle produced **byte-identical output** under 0.10.4/0.10.0 (`cmp`).
- The only API change is that `random_range` moved from `Rng` to `RngExt` (compiler error E0599).
- 0.10 builds for wasm32 with no getrandom in the normal tree.

**Verdict.** Keep. If the owner wants to be current, the upgrade is a one-line import change per file. It is expected to keep both goldens, but that is evidence on the sampled ranges, not proof; `shuffle_order_is_pinned`, `state_hash_golden_after_fixed_tick` and the `events.rs` 2,000-seed sweeps are the proof in a step. The workspace lock and `module/Cargo.lock` must move in the same commit, or the store and the client could replay differently.

**Salts.** No library replaces "a named salt per stream". Phase 1's two readings stand, and both are in native loadgen:
- the unsalted intent stream at `run.rs:146`;
- `JITTER_SALT` living outside the constants modules.

**Decoupling:** none.

### B7. `proptest` for ledger and replay invariants

**What exists.** Hand-written seeded loops with no shrinking:
- `world-core/tests/soak.rs` (754 lines);
- `events.rs` `for s in 0..2_000`;
- `world.rs` `for seed in 0..20`.

The invariants (the zero-sum ledger, a replay that reproduces `state_hash`) are domain and stay.

**Candidate.** proptest 1.12.0: MIT/Apache, released 2026-10-10, 264M downloads, MSRV 1.88, 157 open issues and PRs, pushed 2026-10-10. As a dev-dependency it pulls in 25 crates with default features. The defaults include `fork` and `timeout`, which bring in rusty-fork, tempfile and getrandom.

From source (`test_runner/config.rs`):
- the seed comes from `Config::rng_seed` (`RngSeed::Random` by default) or `PROPTEST_RNG_SEED`;
- with `std` the default `failure_persistence` is `FileFailurePersistence::default()` = `SourceParallel("proptest-regressions")` (`:189`, `file.rs:79`). That is a write into the source tree, so a project config must set `failure_persistence: None` and `rng_seed: RngSeed::Fixed(..)`.

**Spike (done).**
- With a fixed seed, two runs generated **identical** 50-case sequences, and a different seed generated different ones.
- A deliberately broken transfer (amount 37 mints one coin) under a zero-sum property **shrank to the minimal `[(0, 1, 37)]`** from random operation lists of up to 40 steps.

**Verdict.** Try in a step, as an addition rather than a rewrite. Use one fixed-seed proptest config in world-core's tests for "any operation sequence keeps the ledger sum at 0" and "replay of the logged inputs reproduces the hash". Keep the existing seed sweeps: they pin particular seeds the golden tests rely on. Retiring parts of `soak.rs` is a later call, once the property shows its shrinking value. Test-only, so the hard rules (R, B) do not bind its internal RNG, and production randomness stays salted ChaCha.

**Decoupling:** none. It touches the E rule's evidence, not its code.

### B8. `insta` (or `expect-test`) for exact-string golden pins

**What exists.** Exact-string pins are inline literals, updated by hand:
- `world-core/tests/wire.rs` (333 lines, 74 raw strings);
- `report/tests/day.rs`;
- the prompt tests (`cognition/src/prompt/tests.rs` and others).

There is one hand update switch, `UPDATE_SCHEMA_DOC=1`, in lab `telemetry.rs`.

**Candidates:**
- **expect-test 1.5.1** (MIT/Apache, released 2024-12-21, 47M downloads, MSRV 1.60) pulls in 3 crates. From its source docs, a mismatch fails, and only `UPDATE_EXPECT=1 cargo test` rewrites the literal in place. **Its GitHub repository is archived** (archived flag true, last push 2026-11-10), so it gets no further fixes.
- **insta 1.49.0** (Apache-2.0, released 2026-10-03, 138M downloads, MSRV 1.66, 66 open issues and PRs, pushed 2026-11-28) pulls in 12 crates. It offers inline snapshots, `.snap` files and the `cargo-insta` review tool. From source (`src/env.rs:246–262`, `:423–430`): with `INSTA_UPDATE` unset the mode is `auto`. In CI, `auto` writes nothing and the test fails. Locally it writes a `.snap.new` or pending file beside the test, never over the accepted value. Only `INSTA_UPDATE=always` or `force` rewrites in place.

**Fit.** The rule is "golden values re-pinned only to exact new values". `UPDATE_EXPECT` writes the exact new value into the diff, which a reviewer then reads. That fits better than hand-typing. It must **not** be used for `GOLDEN_HASH_SEED_7_TICK_1` or `GOLDEN_ORDER_SEED_7_TICK_1`: they are contract constants and should take deliberate effort to change. It is also unsuitable for the prompt-size caps, which are compile-time constants re-pinned to measured worst cases.

**Verdict.** Try in a step on `world-core/tests/wire.rs` first, with **insta** inline snapshots. expect-test is smaller (3 crates against 12) and simpler, but its repository is archived. insta's `auto` mode never overwrites an accepted value, which suits the exact re-pin rule: the new value is reviewed and accepted on purpose. Neither was spiked. The persona byte-identity tests should keep their structural assertion (system half equal across two turns): that is an equality between two outputs, not a snapshot.

**Decoupling:** none.

## 3. Rejected after a shallow look

- **aho-corasick 1.1.5** (23 open issues and PRs, pushed 2026-08-10) for `moderation.rs StaticRules` (about 30 lines). **Spiked.** ASCII case-insensitive matching misses `"\u{212A}ill yourself"` (KELVIN SIGN), which today's `to_lowercase()` blocks. That is a safety regression to save 30 lines. Reject.
- **stop-words 0.10.1.** The stopword list (about 145 lines, `words.rs:8`) is tuned data. A different list changes the fatigue line in prompts and report statistics. Reject. The list moves with B4's leaf crate instead.
- **serde_jcs 0.4.0 and json-canon 0.1.3** for state hashing. The canonical form is "serde_json of BTreeMap-ordered structs", which is already deterministic. JCS reorders struct keys, so every stored `state_hash` changes: a `STORE_SCHEMA_VERSION` bump and a golden re-pin for no gain. Reject.
- **hex 0.4.3** (already in both locks, transitively) for the three `format!("{b:02x}")` loops (`world.rs:501`, `persist.rs:96`, `text.rs:108`). **Spiked:** sha2 0.10's digest `format!("{:x}", digest)` is byte-identical to the manual loop, so no crate is needed if this is ever touched. Whether sha2 0.11 (2026-11-25, MSRV 1.88) keeps `LowerHex` on its output type is **(unverified)**. Today's loops are 1 line each. Leave them.
- **hecs 0.11.2 and bevy_ecs 0.20.1** as state containers. The world is BTreeMap-keyed serde state whose JSON is the replay and hash contract. An ECS replaces the contract, not boilerplate. Reject (contract-level reason; source not read).
- **rust_decimal 1.43.0 and fixed 1.31.0.** In-world money is integer `i64` coins and `u64` micros, with zero-sum checked in `ledger.rs` (353 lines of domain rules). USD parsing is native, so it belongs to Group A. Reject for Group B.
- **madsim 0.2.34 and turmoil 0.7.2** for deterministic simulation. Native and async-runtime-level. The deterministic world is already a pure `step` function, and `SimWorld` is a domain double. Reject.
- **serde_with 3.25.0** (`DisplayFromStr`) for `Account`'s hand serde (`ids.rs:92–103`, 12 lines). It needs `#[serde_as]` at every use site instead of once on the type. Reject.
- **schemars 1.2.3.** The pure crates hand-write no schema of their wire types. The telemetry schema document is Group C's. Not applicable.
- **serde-reflection, struct-field-names-as-array, facet and o2o:** see B1.

## 4. What stays hand-written, and why

- `World::state_hash` (sha256 over serde_json) and the two golden constants: they are the replay contract (E, S, B).
- The salted ChaCha streams and their named salts in `world_core::constants` (R, K).
- The ledger (`ledger.rs`), `ledger_deltas` and every coin rule (E).
- The store-rows refusal rules (an index copy disagreeing with its JSON, non-canonical JSON, `STORE_SCHEMA_VERSION` = 5) and the day-length mismatch check.
- The serde wire attributes (`tag = "type"`, `snake_case`, `deny_unknown_fields` on 95 types across world-core, cognition, store-rows and harness): no library improves on serde derive here.
- `Account`'s `Display`/`FromStr` with canonical-number parsing.
- The sanitizer sets (B4), `char_count`, the moderation substring matcher and the stopword list.
- The prompt template engine (`fill`, `split_template`, `fence`, `template_version`, about 50 lines). **No Group B candidate touches the persona system half.** The only one that comes close is B4, and it keeps `is_forbidden` byte-identical by design.

## 5. Decoupling summary for Group B

| Move | Seam | Inventory inversions | Artifact asserts |
|---|---|---|---|
| B2 `world-view` crate (view, ledger_delta, record data; `MAX_SAMPLES_HELD` into `cognition::constants`) | crate boundary; port traits possibly in a `ports` crate (owner ruling on "no async") | closes 1 and 3; 6 can go in the same step; 2 and 5 stay | none moved |
| B4 `text-rules` leaf crate (sanitizers, `char_count`, words, stopwords) | crate boundary | halves 4 (`words`; `clock` and the constants stay) | none |
| B1 one field list (store-rows callback macros) | macro seam; no boundary moves | shrinks 9 (one field list; both sides are already compile-checked, so no safety change) | none |
| B3 one `first_object` | none (cognition already depends on world-core) | none; removes a §3 duplication | none |

None of the Group B candidates moves a constant across composites or edits a `const _: () = assert!` site. The artifact's DP-4 (coins and record) is the only composite whose code they touch. They touch its plumbing (rows and views), never the ledger rules.

## 6. Spike record

All spikes were in `spike-b/` under the session scratchpad, built with `cargo +1.99.1`:
- `r09`/`r10`: the rand stream comparison.
- `main`: the wasm32 build of all the runtime candidates, plus native tests for B3, B4, B5, B7, the sha2 hex check and aho-corasick.
- `neg`: the compile-fail check for B1.
- `rows` + `stdbmod`: B1 against spacetimedb =2.14.0 on wasm32.
- `deps`: dependency counts.
- `neg` again: the field-access-style compile check for B1's module side.

The shared target dir (about 0.5 GB) was deleted after the runs, and nothing was written to the repository except this file.
