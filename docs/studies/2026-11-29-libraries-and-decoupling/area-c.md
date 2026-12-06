# Area C: observation and test infrastructure

Phase 2 of the libraries-and-decoupling study, Group C. Written 2026-11-29 against the study worktree at `51209c6`, whose product code is main `1bda4b6`. This file builds on `inventory.md` (ranks 1, 2, 3, 4, 20, 21 and 23) and does not repeat it.

**Scope.** Report analytics over the exports, the telemetry schema with its builders and readers, HTML pages, console tables, statistics helpers, snapshot and golden testing, property and invariant testing, deterministic simulation, test doubles and test-support code in production libraries, and mock servers. Group B's list also names golden pins and property tests. This file covers them only as test infrastructure: which tool runs the check. What the pins and invariants say stays with B.

**Method.**
- Registry figures come from the crates.io API: version, release date, licence, declared MSRV, all-time and 90-day downloads. Repository figures (last commit, open issues plus PRs, archived) come from the GitHub API. Both were read on 2026-11-29.
- Dependency cost was measured without building anything. Each candidate went into a scratch manifest at an exact version, `cargo tree -e normal,build` was run on it, and the result was compared by name with the workspace `Cargo.lock`.
- Spikes ran in standalone scratch crates under the session scratchpad (`spike-c-*`). Each had its own `CARGO_TARGET_DIR`, and each target directory was deleted afterwards. No workspace build was run.
- The DuckDB checks ran in the existing Python venv (`.worktrees/spike-state-store/target/duckdb-venv`, duckdb 1.5.6), in isolated mode, against synthetic values.
- A claim that rests only on memory or a README says so.

## 0. Corrections to the inventory

1. **`store-client/src/testing.rs` is not compiled into production.** `store-client/src/lib.rs:17` declares it `#[cfg(test)] mod testing;`. Rank 2's test-support code in production libraries is therefore 2,721 lines, not 2,830.
2. **Rank 1 split (5,582 lines).** Section 1 below splits it. The generic share is about 100 to 160 lines, so once it is split rank 1 drops from first place to about rank 15, beside secrets handling (about 95) and config (about 150).
3. **`policy_sim` is a policy model, not a concurrency harness.** It is a hand-written discrete-event model of wake and endowment policies, 4.9k test lines over logical ticks. No simulation-testing crate addresses what it does (section 2, C6).

## 1. Splitting rank 1: report analytics

**Rule.** Every function in the 20 files of rank 1 was classed from its graph span, with test modules stripped first. Each function falls into one of three classes:
- **Generic plumbing:** arithmetic or JSON-access helpers a library could supply without knowing the game.
- **Reading definitions:** the `put`, `reading`, `measure` and `rebuild` bodies. They implement pre-registered run-note definitions and owner rulings, so a query engine would change only their syntax.
- **Output shape:** the `json!` keys the run notes read.

| Class | Lines | What |
|---|---:|---|
| Generic helpers (upper bound, by name) | 158 | `len`, `float`, `ratio`, `dropped_share`, `median` (`readings.rs:236–271`); `percentile` (`readings/days.rs:43`); `count`, `median` and `mean` (`accept.rs:25–43`); `per_mille`; and the JSON accessors `u32_at`, `list`, `num`, `cell`, `json_cell`, `at`, `u`, `opt_at`, `uint`, `value` and `parse`, spread over 9 files |
| Reading definitions, their structures and output | 5,424 | the rest, comments included. The two rows below are subsets of this one. |
| of which group, filter and sum idiom lines | 436 | lines containing `entry(`, `or_insert`, `.filter(`, `.count()`, `saturating_add`, `BTreeMap::new` and similar. They sit inside the definitions and cannot be removed apart from them. |
| of which `json!` output lines | 353 | the keys the run notes and tests read |
| **Total** | **5,582** | 158 + 5,424 |

What a library could take over is in the readers rather than the readings. `load.rs` holds 204 lines of column-to-row mappers (`calls`…`budget_skips`, `required`, `at`, `small`, `categories`), and `columns.rs` holds 54 more. Both sit in rank 3's count. C1 covers them.

**Must stay Rust, under E.** `readings/spark.rs` `rebuild` (126 lines) rebuilds Spark with the engine's own arithmetic, in the engine's phase order. `readings/days.rs` `balances` relies on ledger coverage holes. Both are replay readings: they must be in the same language and arithmetic as the engine.

**Two medians with different definitions. Keep both.** `readings.rs:263` averages the two middle values and returns a float. `accept.rs:30` takes the lower middle value and returns an integer. They feed different run-note lines. Unifying them would change a pinned reading, so it needs an owner ruling, not a library.

## 2. Candidates (8 deep), ranked by lines at stake

The rule lines are the same for every candidate unless a row says otherwise:
- **Golden hash and persona byte-identity: not touched.** No candidate here reaches world-core serde, `state_hash` or prompt assembly.
- **wasm32 does not apply.** Every candidate lives in a native crate (lab, report, exporter, loadgen) or in dev-dependencies.
- **MSRV:** every declared MSRV is at or below 1.99.1. The highest is datafusion's 1.95.0. Crates that declare none are marked "none".

### C1. serde_arrow 0.15.1 for the telemetry builders and readers (rank 3): **adopt, readers first**

- **Registry and repo.** 0.15.1 released 2026-09-17. MIT. MSRV 1.83. 7.56M downloads, 2.95M in 90 days. Last commit 2026-11-15, 21 open issues and PRs.
- **Fit.** It has an `arrow-60` feature, and the workspace is on arrow 60.1.0 (`Cargo.lock`).
- **Dependencies.** 34 crates in its tree, 3 of them new to the workspace: `serde_arrow`, `marrow`, `bytemuck_derive`. chrono and half are already in the lock through arrow.
- **Determinism.** It does no hashing, reads no clock and draws no randomness. Floats appear only if a field is a float, and the export has none.
- **What it replaces:**
  - report `load.rs` mappers: 204 lines, plus `columns.rs` 54. The `Deserialize` derive goes on the existing `CallRow`…`SkipRow`.
  - exporter's `ColumnData`/`columns_to_batch` machinery: about 90 lines, `schema.rs:41–140`.
  - lab `telemetry.rs` builders: 338 lines over 91 columns in 8 tables. With serde_arrow each table becomes a flat row struct plus a struct literal, about 2.5 lines per column against 3.7 today, so the saving is about 100 lines.
  - Net about 300 to 350 lines removed out of 2,547.
  - Tests that pin this: `each_table_round_trips_every_column_through_an_export`, `lab/tests/export.rs` (19), exporter (18), report `tests/*`.
- **Spike** (`spike-c-serde-arrow`, arrow-array and arrow-schema 60, 302 MB target, deleted). Measured:
  - Default tracing gives `LargeUtf8` for strings. With `TracingOptions::strings_as_large_utf8(false)` the traced schema equals exporter's `ColType::arrow()` mapping exactly: `UInt32`, `UInt64`, `UInt64` nullable for `Option<u64>`, `Utf8`, `Boolean`, `Int64`.
  - Serializing with an explicit schema and reading back gives equal rows.
  - **Missing column with `#[serde(default)]`:** reads as the default. This matches the lenient readers for columns added later (`client_key`, `endowment_json`, `dropped_optional`).
  - **`UInt32` column into a `u64` field:** reads fine. This matches `columns.rs::uints`.
  - **Extra columns in the batch:** ignored.
  - **`UInt64` into a `u32` field:** reads fine in range. Out of range, the whole read fails. Today `load.rs::small` maps that case to 0.
  - **A column of the wrong type** (`Utf8` into a `u32` field): the read fails. Today `columns.rs` returns `None` and the field falls back.
  - **Serializing into a schema that lacks fields succeeds and silently drops them** (asked for 2 columns, got 2). So the strict shape check in `telemetry.rs::build` must survive as a test that compares each row struct's traced schema with its `TableSpec`.
- **Every writer-to-reader type pair, checked.** Each `uints`/`ints`/`strs`/`bools` call in `load.rs` (48 columns) was diffed by a script against the writer's `ColType` for the same column in `telemetry.rs`, and against the reader struct's field type. Every distinct pair was then run in a second spike:
  - **These pass:** `U32→u32`, `U32→u64`, `U32→Option<i64>` (`day_close_v1.agents` and its six other counts), `U64→u64`, `U64→Option<u64>`, `U64→Option<i64>` (`spark_p50`), `I64→i64`, `I64→Option<i64>`, `OptU64→Option<u64>`, `OptI64→Option<i64>`, `Bool→Option<bool>`, `Str→String`.
  - **An absent column read into an `Option` field without `#[serde(default)]`** gives `None`. An absent column read into a required field fails with "missing field". That is what `required` does today.
  - **These fail:** `Str→Vec<String>` (`dropped_optional`, needs `deserialize_with`), a null read into a non-`Option` field, and `u64::MAX` read into `Option<i64>`. The writer never emits the null cases: those columns are non-nullable.
  - **The report test inputs are exporter-written.** `tests/fixtures/vs-pilot` is JSONL (`calls.jsonl`, `ticks.jsonl`), not Parquet. `tests/common/mod.rs` turns it into batches with exporter's own `ColumnData`. So no Parquet that some other tool wrote reaches the readers in tests.
  - **Consequence:** `tests/common/mod.rs` (523 test lines) builds batches with `ColumnData`. Removing `ColumnData` from exporter rewrites that helper too, so keep `ColumnData` until the helper moves onto the row structs.
- **Migration and risk.**
  - The readers' leniency changes in two cases: an out-of-range integer, and a column of the wrong type. Both happen only when a table was retyped, and the versioning rule (`telemetry.rs:7–9`) already bumps the table name for that. So the strict behaviour is acceptable, but the plan must name the change.
  - The per-column docs and `schema_doc_is_current` stay. `TableSpec` remains the documentation source. The new test checks names and types against it.
  - `dropped_optional` (comma-joined) needs `deserialize_with` or the existing post-step.
  - The builders compute derived columns (`day`, `tier`, `tag(source)`, JSON cells, endowment from a map), so they do not shrink much. That is why readers come first.
- **Decoupling.** One row type per table, in the crate that owns the table names, removes inversion 8: names shared only as string literals, 33 + 14 + 8 + 3 sites.
  - That crate cannot be lab, because report cannot depend on lab: lab → report would make a cycle. The specs, names and row structs move down to exporter, or to a new small `telemetry-schema` crate that lab, report and lab's `retention/verify.rs` depend on.
  - The builders that read harness types (`LlmCallRecord`, `HashedTick`) stay in lab.
  - This also shrinks inversion 7 (lab owns the specs exporter writes and report reads).
  - No cross-composite assert is touched. `lab/retention.rs:34` sits beside `verify.rs` and is not affected.
- **Verdict: adopt.** Every one of the 48 writer-to-reader type pairs was checked in a spike. All pass except the comma-joined `dropped_optional`, which needs `deserialize_with`. The report test inputs are written by the exporter, not by another tool. Do the reader side first, then the exporter column machinery once `tests/common/mod.rs` is moved, behind the existing round-trip tests. Do the builders only if the shape-check test is written first.

### C2. An embedded query engine for the readings (rank 1): DataFusion 56, DuckDB (Rust), Polars: **reject in the product; DuckDB stays operator tooling**

- **Registry and repo:**
  - datafusion 56.0.0, 2026-11-24, Apache-2.0, MSRV 1.95.0, 34.5M downloads, 2,472 open issues and PRs, active.
  - duckdb 1.20001.0, 2026-11-20, MIT, MSRV 1.88, 6.66M downloads, active.
  - polars 0.55.2, 2026-08-06, MIT, MSRV none, 18.4M downloads.
  - datafusion and duckdb both declare `arrow ^60`, so either could read today's batches without an arrow bump. Polars uses its own `polars-arrow`.
- **Dependency cost, measured:**

  | Crate | Crates in tree | New to the workspace |
  |---|---:|---:|
  | datafusion (default features off, `parquet` on) | 205 | 61 |
  | polars (`lazy` and `parquet`) | 263 | 95 |
  | duckdb (`bundled`) | 108 | 21 |

  duckdb's 21 include `libduckdb-sys`, which compiles DuckDB's C++ sources with `cc`. ureq and tar are also in its tree, presumably for a prebuilt-library download path. That use is unverified.
- **What it would replace.** The 436 idiom lines inside the 5,424 lines of reading definitions, but only as a rewrite into SQL or expressions. Every predicate, window and owner-ruled exception would still be written out. Most readings work on JSON parsed out of `tick_v1.input_json` and `outcomes_json` (`events.rs`, 377 lines), so a columnar engine would first need a JSON extension or the same parse.
- **Semantics, measured on DuckDB 1.5.6** (the Python build; the Rust crate's engine version is not confirmed equal):
  - `SUM` over `UBIGINT` and `BIGINT` widens to `HUGEINT`: `u64::MAX + 10` gives 18446744073709551625. The Rust readings use `saturating_add`. The two disagree only past `u64::MAX`, but they disagree.
  - `quantile_disc` equals the project's nearest-rank formula in all 4,040 cases tried (n = 1..40, p = 0..100). On empty input it returns NULL.
  - DataFusion's overflow and parallel float-sum ordering were not measured. That it wraps on overflow and that its float order depends on partitioning is from memory and unverified.
- **Precedent.** Plan `docs/superpowers/plans/2026-11-09-daily-review-report.md:145` records "A Rust crate, not the Python generator. The lab must write reports automatically mid-run without depending on uv/Python." An embedded engine meets the letter of that ruling. It does not meet the reason: the readings stay definitions the tests pin line by line. The project already uses DuckDB the way it fits:
  - ad-hoc SQL over the Parquet (`crates/lab/README.md:269–273`);
  - the agent-world:S13 C9 readings in Python (`bench/results/2026-11-s13-value-slice-plan.md:95–113`);
  - fixture extraction for `report/tests/fixtures/vs-pilot`.
- **Golden and persona:** not touched. **E:** a second arithmetic for coin figures would be a second source of truth for the ledger readings.
- **Verdict: reject.** It would add 61 to 95 crates, or a C++ build, to save syntax, not lines. A cheap use exists that adds nothing to the build: a DuckDB cross-check script, run offline in the existing venv, that recomputes a few headline readings from the same export. It would be a second, independent reading, not a replacement. That is an idea for study, not a finding.

### C3. HTML templating for the pages (rank 4, 1,652 lines): askama 0.16.1 or maud 0.27.0: **reject for now**

- **Registry and repo:**
  - askama: 2026-09-04, MIT OR Apache-2.0, MSRV 1.88, 65.3M downloads, last commit 2026-11-22, 32 open issues and PRs. 18 crates in its tree, 7 new.
  - maud: last release 2025-02-02, about 22 months ago, but the repo had a commit on 2026-11-14. MIT OR Apache-2.0, MSRV none, 9.3M downloads, 68 open issues and PRs. 9 crates in its tree, 3 new.
- **What it would replace.** The `push_str`/`format!` markup in `render.rs`, `sections.rs`, `timeline.rs`, `index.rs`, `compare.rs`, `economy_view.rs` and `headline.rs`, plus `escape.rs` (25 lines). Line count would barely move, since the markup is still written. The real gain is escaping by default: today every untrusted string must be passed through `esc` by hand.
- **Spike** (`spike-c-askama`, `spike-c-maud`, deleted). Input: the string `a&b<c>d"e'f`, followed by a space, U+202E and `g`. Measured:
  - askama escapes with numeric references: `&#38; &#60; &#62; &#34; &#39;`.
  - maud escapes `&amp; &lt; &gt; &quot;` and leaves `'` as it is.
  - `escape_html` writes `&amp; &lt; &gt; &quot; &#39;`.
  - Neither library touches U+202E, and neither does `escape_html`.
  - So either library re-pins `report/src/escape.rs:33`, `tests/run.rs:296`, and `tests/day.rs:145` and `:584`, unless it is given a custom escaper: askama's escaper configuration, or a maud `Render` wrapper over `escape_html`.
- **Determinism.** Both are compile-time templates with no clock or I/O.
- **Golden and persona:** not touched. Page tests re-pin only as listed above.
- **Decoupling.** None. The pages already depend only on report's own types.
- **Verdict: reject for now.** It means rewriting 1,652 lines of markup for a safety property the tests already pin at three sites. Reconsider if the pages grow a second author or a new untrusted field. If it is ever adopted, prefer maud, with an escaper that matches `escape_html`: its markup stays Rust expressions, and it adds the fewest crates.

### C4. Snapshot and golden testing (rank 23): insta 1.49.0, expect-test 1.5.1: **reject insta; keep hand-written (expect-test is the fit if ever)**

- **Registry and repo:**
  - insta: 2026-10-03, Apache-2.0, MSRV 1.66, 138M downloads, active. 12 crates in its tree, 3 new.
  - expect-test: 1.5.1, released 2024-12-21 (the crates.io "updated" date of 2026-11-10 is not a release), MIT OR Apache-2.0, MSRV 1.60, 47M downloads, 2 crates in its tree. **Its GitHub repo is archived.** The README says the crate was vendored into the rust-analyzer repo. That rust-analyzer maintains or publishes it from there is an inference and was not verified. crates.io shows no release since 2024-12.
- **Spike** (`spike-c-insta`, `spike-c-expect`, deleted). Measured:
  - insta writes `src/snapshots/<crate>__<module>__<name>.snap` with a YAML header (`source`, `expression`), so a pin moves out of the test file into a separate file.
  - expect-test's `UPDATE_EXPECT=1` rewrote the inline literal in place. `expect![[r#"hello"#]]` became `expect!["hello world"]`.
  - `expect_file!` wrote the raw bytes with no header, which is exactly the `UPDATE_SCHEMA_DOC=1` pattern of `lab/src/telemetry.rs:1760`. It does not create missing parent directories: the first run panicked with `NotFound`.
- **What it would replace.** About 15 lines of mechanism: `telemetry.rs:1756–1767`. The inline literals (`prompt/tests.rs`, `world-core/tests/wire.rs`'s 74 raw strings, `report/tests/day.rs`, `agents_table_snapshot`) would only gain an update switch.
- **Rule fit:**
  - `GOLDEN_HASH_SEED_7_TICK_1` and `GOLDEN_ORDER_SEED_7_TICK_1` (`world.rs:685–686`) must be re-pinned only to exact new values, with the commit body saying so (determinism.md). A bulk accept (`cargo insta accept`, `UPDATE_EXPECT=1`) writes exact values, but it makes re-pinning every failing literal at once cheap and silent. That works against the rule's intent.
  - A snapshot tool cannot express the persona byte-identity rule, which compares two turns of one agent with each other, not with a stored file.
  - It also cannot express the cap rule: the measured worst case, rounded up to the next 50.
- **Determinism.** Neither crate does any hashing, reads a clock or uses randomness. Both write files only when told to update.
- **Verdict.** Reject insta. Keep the hand-written switch. expect-test would be the right tool if inline-pin churn ever becomes a measured cost, and then only for page and console strings, never for the golden hash or the prompt pins.

### C5. Property and invariant testing (rank 23): proptest 1.12.0 with proptest-state-machine 0.9.0: **try in a spike, dev-only, for small pure invariants; keep the soak**

- **Registry and repo:** proptest 2026-10-10, MIT OR Apache-2.0, MSRV 1.88, 264M downloads, last commit 2026-10-10, 157 open issues and PRs. proptest-state-machine 0.9.0 has 4.3M downloads.
- **Dependencies.** 26 crates in the tree, 9 new. Its RNG stack is `rand 0.10.4`, `rand_core 0.10`, `chacha20` and `rand_xorshift`. The workspace lock already holds `rand 0.10.3` beside the pinned `rand_chacha =0.9.0`.
- **Spike** (`spike-c-proptest`, deleted). Measured:
  - With `Config { rng_seed: RngSeed::Fixed(7), failure_persistence: None }`, two runs generated identical cases, and seed 8 generated different ones.
  - A nearest-rank percentile property passed.
  - A deliberately failing property shrank to `v = [74, 76]` and **wrote `src/lib.regressions` into the source tree**. The default persistence writes a `proptest-regressions/` directory. So in this repo persistence must be off, or the files committed.
- **What it would replace.** Nothing, line for line. `world-core/tests/soak.rs` (754 lines) is a stateful generator: it picks parties from the world's open contracts (`soak.rs:76–133`). Expressing it as a `proptest-state-machine` reference model would mean rewriting the generator, and shrinking a 3-day, 20-agent trace is costly. The `for s in 0..2_000` sweeps in `events.rs` and `endowment.rs` gain shrinking but no lines.
- **Rule question for the owner.** determinism.md (paths `crates/world-core/**`, which includes `tests/`) says randomness comes only from `ChaCha8Rng::seed_from_u64(seed ^ x ^ SALT)`. proptest uses its own generator. Whether the rule covers test-case generation needs a ruling before any proptest test lands in world-core. Native crates (harness, report, lab) are not under that path rule.
- **Golden and persona:** not touched. **E:** it could add a zero-sum property over random transfers for `harness::ledger_delta` (49 lines). That adds coverage and replaces nothing.
- **Decoupling.** None.
- **Verdict: try in a spike.** Make it a dev-dependency in one native crate first, with a fixed seed and persistence off. Good first targets: the consolidated nearest-rank percentile, the USD parse/format round trip (area A owns the code), and `ledger_delta`. Keep the soak as it is.

### C6. Deterministic simulation and test doubles (rank 2 and rank 23): mockall 0.15.0, turmoil 0.7.2, madsim 0.2.34, shuttle 0.9.10, tokio `test-util`: **reject**

- **Registry:**
  - mockall: 2026-06-28, MIT OR Apache-2.0, 199M downloads, MSRV 1.77, 15 crates in its tree, 9 new.
  - turmoil: 2026-04-24, MIT, 16.8M downloads, 33 crates in its tree, 4 new.
  - madsim: 2025-10-11, Apache-2.0, last commit 2026-02-16.
  - shuttle: 2026-11-05, Apache-2.0.
- **Spike** (`spike-c-mockall`, deleted). `#[automock]` on a trait method returning `impl Future<Output = Result<u64, String>> + Send` compiles. The expectation must return `Box::pin(...)`: the mock boxes the future inside, while the trait itself keeps `impl Future`, as the rust-style rule asks. Polling gave `Ready(Ok(42))`.
- **Why reject:**
  - The project's doubles are **fakes with behaviour**, not expectation mocks. `SimWorld` (562 lines) is world-core behind the port. `MockModel::from_fn` is already closure-scripted. `lab_mock` counts per (model, agent) so that two runs of one seed agree (`lab/src/app/mock.rs:11–19`). mockall replaces none of that.
  - The core is already deterministic by construction: logical ticks, salted ChaCha and BTreeMap. `Sleep`/`NoSleep` (`runner.rs:90–118`, about 30 lines) is the time seam. tokio's `start_paused` could stand in for `NoSleep` in tests, but `NoSleep` also runs in production under `lab --mock` (`lab/src/modes/mock.rs`), so it stays.
  - turmoil simulates networks, and the only remote parties are the SpacetimeDB SDK and OpenRouter, which wiremock already covers. madsim's last commit was nine months ago. shuttle checks thread interleavings, a separate question that only `supervisor.rs` and the poisoned-lock helpers could raise.
  - `policy_sim` models policy, not concurrency.
- **Determinism.** mockall has no clock and no randomness. turmoil and madsim bring their own simulated time and seeded randomness, which would be a second source next to salted ChaCha. That is from their docs, read from memory, and unverified.
- **Mock HTTP server.** wiremock 0.6.5 is already the tool (14 tests in `openrouter_mock.rs`). Its last release was 2025-08-24, with 112M downloads. Keep it.
- **Golden and persona:** not touched.

### C7. Console text tables (rank 20, 84 lines): comfy-table 8.0.1, tabled 0.22.0: **reject**

- **Registry and repo:**
  - comfy-table: 2026-09-25, MIT, MSRV 1.88, 122M downloads, last commit 2026-11-17, 4 open issues and PRs. 16 crates in its tree, 6 new, including crossterm by default.
  - tabled: 2026-09-05, MIT, 12 crates in its tree, 6 new.
- **Spike** (`spike-c-comfy`, deleted). Setup: preset `NOTHING`, padding `(0, 2)`, `trim_fmt`. Measured:
  - ASCII rows match `lab/src/console/render.rs::table`'s layout: two-space gaps, trailing space trimmed.
  - With a `日本語` cell, the column is sized by **display width** (unicode-width: 6) rather than `chars().count()` (3). The header came out as `name    `, where the current code gives `name  `. That conflicts with the C rule.
  - A U+202E inside a cell passed through, so `clean` and `is_invisible_format` (24 lines) would stay anyway.
- **Determinism.** No hashing, clock or randomness. The layout depends only on unicode-width tables, which change with that crate's version.
- **Golden and persona:** not touched. `agents_table_snapshot` (`render.rs:838`) holds for ASCII but would differ for wide characters.
- **Verdict: reject.** About 40 removable lines, a rule conflict and 6 new crates.

### C8. Statistics helpers (rank 21): statrs 0.19.1, hdrhistogram 7.6.0: **reject; consolidate by hand**

- **Registry:** statrs 2026-08-11, MIT, MSRV 1.89, 27 crates in its tree, 8 new (nalgebra, simba, wide and others). hdrhistogram 7.6.0, 2026-07-18, MIT/Apache-2.0, MSRV 1.88.
- **Determinism:** statrs computes in `f64`. The project's figures are integers.
- **Source read** (`statrs-0.19.1/src/statistics/slice_statistics.rs:125–147`). `percentile(p)` is `quantile(p/100)`, with `h = (n + 1/3)·τ + 1/3`: R-8 interpolation in `f64`, and NaN on empty input. Its `median` averages the two middle values. hdrhistogram's values are approximate by design (bounded precision). The project's percentiles are exact nearest-rank on integers.
- **Copies found** (verified):
  - `lab/src/metrics.rs:70`: returns `T::default()` on empty input. It feeds the exported `balance_p10/p50/p90` and `spark_p50`.
  - `loadgen/src/stats.rs:9`: `Option`.
  - `report/src/readings/days.rs:43`: `Option`. Its doc says "as the lab's day close computes it".
  - `world-core/tests/policy_sim/wake_stats.rs:196` and `endo_sim.rs:264`: `Option`, sorting a copy.
  - All five use the same rank formula, `ceil(p·n/100)` with a floor of 1.
  - They differ in three ways: empty input (`T::default()` in lab, `None` elsewhere), integer width, and clamping. lab and report clamp `pct.min(100)`, and lab also clamps the index to the last element. loadgen and the two policy_sim copies do not clamp, so for p > 100 their rank passes `n` and they return `None`. Every call site today passes p ≤ 100. The consolidated function must still pick one behaviour.
- **Verdict: reject both crates.** Consolidate into one nearest-rank function that returns `Option`, with the lab's day close mapping `None` to 0 explicitly (today's behaviour).
- **Decoupling.** Lab already depends on report, so the function can live in report (or in exporter, beside `DAY_CLOSE_V1` if the schema moves there under C1) and lab imports it. The day-close figure and the reading that re-derives it would then share one definition. loadgen and the world-core test sims keep their own copies, because a dependency edge for 5 lines is not worth it.
- The two medians stay two named functions (section 1).

## 3. Decoupling the test-support code in production libraries (rank 2)

This is a move, not a replacement. Cargo features cannot do it. `lab --mock` runs `SimWorld`, `MockModel`, `NoSleep` and the bench registry in production, and features unify across the workspace, so a `test-support` feature would be on in every build that has lab in it. Only crate boundaries work.

| Piece | Lines (non-test) | Who uses it outside tests | Move | Seam it needs | Touches |
|---|---:|---|---|---|---|
| `store-testkit` as a normal dependency of loadgen | 192 (one function used) | loadgen `run.rs:20`, `run_key` only | Move `run_key` (unique name from `SystemTime` nanos) into loadgen or store-client, and make store-testkit dev-only in loadgen | none. This is the cheapest step in area C. It also removes one of the three `SystemTime`-nanos copies (inventory §3). | none |
| `harness/src/port_contract.rs` | 442 | none. It is called only by harness's own test (`:459`) and `store-client/tests/port.rs:17` | A dev-only crate (for example `port-contract`) that store-client and harness take as dev-dependencies | the port traits outside harness (below) | inversion 1 |
| `harness/src/sim.rs` (`SimWorld`) | 562 | lab `app.rs`, `world.rs`, `app/view.rs` (the in-process world and `--mock`); the harness bench (certification) | Its own crate (for example `world-sim`) over world-core plus the ports | **a pure ports crate**: `harness::port` (traits, `LlmCallRecord`, `PortError`), `view.rs` (270) and `ledger_delta.rs` (49). This is Group B's proposed move. `SimWorld` also calls `store_rows::order_input` (inversion 5). | inversions 1, 3, 5 |
| `harness/src/bench/` | 1,394 | lab `certify.rs` (live certification) and `app/mock.rs` | Its own crate, which lab must take as a **normal** dependency | none beyond harness | **Cross-composite asserts `bench/scenarios/money.rs:37` (DP-8/DP-4) and `bench/scenarios/persona.rs:172` (DP-8/DP-5) move with it.** They keep guarding certification only while the crate stays in lab's normal build. As a dev-only crate they would compile only under test. |
| `MockModel`, `MockClassifier` (inside `model.rs`, `moderate.rs`) | not separately counted | lab `--mock` | They move with `world-sim` or stay; they are product code | the `Model`/`Classifier` traits | none |
| lab `app/mock.rs`, `modes/mock.rs` | 125 | `lab --mock` | Stay. This is a product mode. | none | none |

Order. Step 1 (`run_key`) stands alone. The `port-contract` and `world-sim` moves wait on the ports crate, which is Group B's decoupling. The bench move is independent, but it must keep lab's normal dependency.

## 4. What stays hand-written, and why

- **Every reading definition** in `report/src/readings/`, `economy.rs`, `accept.rs`, `forge.rs` and `stats.rs` (5,424 lines). These are pre-registered definitions and owner rulings. `spark.rs::rebuild` and `days.rs::balances` must keep the engine's integer arithmetic (E).
- **`events.rs` lenient parsing of `tick_v1` JSON** (377 lines). It skips unknown outcome types on purpose ("a newer world's export still reads"). world-core's own wire types are `deny_unknown_fields` and tagged, so deserializing with them would reject newer exports.
- **The `TableSpec` docs and `schema_doc`** (55 lines). They are the documentation source. C1 keeps them.
- **The percentile** (one copy after C8) and **the two medians**. Both are integer definitions that the exports pin.
- **`escape_html`** and the console `clean`/`is_invisible_format`. No candidate gives the same bytes or the same bidi and zero-width handling.
- **`SimWorld`, `MockModel`, `NoSleep`, `lab_mock`.** These are behavioural fakes, and they run in production under `--mock`.
- **The soak generator** and **`policy_sim`**. Stateful and domain-shaped.
- **The update switch** for the schema doc, and the inline golden literals (C4).

## 5. Summary

| # | Candidate | Lines at stake (non-test) | Verdict | Golden / persona |
|---|---|---:|---|---|
| C1 | serde_arrow 0.15.1 | about 300–350 of 2,547 | adopt, readers and exporter first; all 48 type pairs checked | not touched |
| C2 | DataFusion / DuckDB / Polars | 436 idiom lines inside 5,424 domain lines; no lines removed | reject in the product | not touched |
| C3 | askama / maud | 1,652 rewritten, about 25 removed | reject for now | not touched; 4 page pins re-pinned unless a custom escaper |
| C4 | insta / expect-test | about 15 | reject insta; keep hand-written | not touched (golden pins kept off any bulk-accept tool) |
| C5 | proptest (+ state-machine) | 0 replaced; adds coverage | try in a spike, dev-only, native crate first | not touched; the R rule needs an owner ruling for world-core tests |
| C6 | mockall / turmoil / madsim / shuttle | 0 | reject | not touched |
| C7 | comfy-table / tabled | about 40 of 84 | reject (C rule) | not touched |
| C8 | statrs / hdrhistogram | about 70 (5 copies) | reject; consolidate by hand | not touched |
| §3 | test support out of production libraries | 2,721 to move | decouple through crate splits, not features | not touched; bench asserts must stay in lab's normal build |

## 6. Spike log

| Spike | Built | Result | Target size, removed |
|---|---|---|---|
| `spike-c-serde-arrow` (two runs) | serde_arrow 0.15.1 with `arrow-60` | type mapping, round trip, missing, wider and narrower columns, and short schemas; then every writer-to-reader type pair, as in C1 | 302 MB, deleted |
| `spike-c-askama`, `spike-c-maud` | askama 0.16.1, maud 0.27.0 | escaping bytes as in C3 | deleted |
| `spike-c-insta`, `spike-c-expect` | insta 1.49.0, expect-test 1.5.1 | file formats and update behaviour as in C4 | deleted |
| `spike-c-proptest` | proptest 1.12.0 | a fixed seed repeats; persistence writes into `src/` | deleted |
| `spike-c-mockall` | mockall 0.15.0 | the `impl Future + Send` trait mocks, with a boxed return | deleted |
| `spike-c-comfy` | comfy-table 8.0.1 | ASCII layout identical; CJK sized by display width | deleted |
| `spike-c-duckdb` | none (existing venv, duckdb 1.5.6) | `SUM` widens to `HUGEINT`; `quantile_disc` equals nearest-rank in 4,040 cases | n/a |
| `spike-c-deps` | `cargo tree` only, no build | the dependency counts above | n/a |
