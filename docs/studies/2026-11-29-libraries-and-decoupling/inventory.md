# Inventory: generic capabilities the code implements by hand

Phase 1 of the libraries-and-decoupling study, 2026-11-29. Code at main `1bda4b6` (agent-world:S61 closed). The codebase graph was indexed at that commit (`index_status`: head_sha 1bda4b6, status ready). This file inventories what exists. It names capability categories, not crates, and it makes no recommendation. Phase 2 does the research.

## 0. Method and caveats

- **LOC.** Every tracked `.rs` file in `crates/` and `module/`, plus `scripts/` and `prompts/`, was read. Test lines are (a) whole files under a `tests/` directory, (b) whole files named `tests.rs` or `*_tests.rs` and anything under a `src/**/tests/` directory, and (c) inline `#[cfg(test)] mod … { }` blocks, counted by brace matching. Everything else is non-test, comments and doc comments included. Figures are lines, not statements. `crates/bindings` (6,069 lines of SpacetimeDB codegen) is excluded from every figure at stake.
- **Per-function LOC.** Where a generic piece is a few functions inside a domain file, its size comes from the graph's `start_line`/`end_line` for those functions, not from the file.
- **Dependents.** Taken from `Cargo.toml` and from `rg` on import paths. The graph's caller lists are not used for this, because they match functions by bare name across crates. Examples: it reports `dotenv::parse` as called from world-core, and `render::table` as called from `module/src/tables.rs`. Its `boundaries` aspect reports `harness → lab` (287 edges), `cognition → lab` (62) and `cognition → harness` (56), which the manifests make impossible. Graph function spans were cross-checked against `grep -n` and agree.
- **Tests that pin.** Counted as `#[test]` plus `#[tokio::test]` attributes per file. The repository has 1,781 test functions in all.
- **DP composite.** The composites are the artifact's DP-1 to DP-8. "none (tooling)" means no composite fits: the code is operator or development tooling, not a mechanism of the world.
- **Generic or domain.** *Generic* means a library could do it without knowing the game. *Domain* means a game rule, or an owner ruling encoded in code, that stays ours even if a library carries the plumbing under it. Many rows are mixed. Those give the generic part's LOC separately.

### Re-measured sizes (non-test / test lines)

| Crate | Non-test | Test | Brief's figure |
|---|---:|---:|---|
| world-core | 6,533 | 14,905 | 15.3k + 6.1k |
| cognition | 6,366 | 10,372 | 16.7k |
| harness | 9,673 | 15,451 | 11.8k + 13.3k |
| lab | 10,982 | 18,208 | 16.0k + 13.0k |
| report | 8,859 | 7,212 | 11.1k + 4.9k |
| store-client | 3,536 | 3,742 | 4.8k + 2.5k |
| loadgen | 1,733 | 783 | 2.5k |
| store-rows | 715 | 942 | 1.7k |
| exporter | 540 | 411 | 0.9k |
| store-testkit | 192 | 15 | 0.2k |
| module (wasm) | 1,131 | 205 | n/a |
| scripts/*.sh | 1,379 | 0 | n/a |
| prompts/*.txt | 156 | 0 | n/a |
| bindings (codegen, excluded) | 6,069 | 0 | 6.0k |

The brief's "27k in report and lab" is 19,841 non-test lines (8,859 + 10,982), with 25,420 test lines beside them. World-core and cognition are mostly tests: their large in-crate test files (`forge_tests.rs`, `prompt/tests.rs`, `salience/tests.rs`, `dream/tests.rs`) sit under `src/`, which inflated the earlier non-test figures.

Outside `crates/`:
- `tools/worlds-live` is untracked and exists only in the main checkout: Python `poller.py` 431, `worlds.py` 334, `server.py` 121, `test_worlds.py` 235, plus `index.html` 483.
- `bench/tools/m7_permutation.py` is 84 lines.

**Test-support code compiled into production libraries** (2,830 non-test lines):
- harness: `sim.rs` (`SimWorld`, 562), `port_contract.rs` (442), `bench/` (1,400, which certification uses in production). `MockModel` and `MockClassifier` also ship in the library, but they sit inside `model.rs` and `moderate.rs` and are not in the 2,830.
- store-client `src/testing.rs` (109)
- lab `app/mock.rs` and `modes/mock.rs` (125)
- `store-testkit` (192), which is a **normal** (non-dev) dependency of loadgen

Two of these are real product paths, not only tests: `SimWorld` serves lab's `--mock` mode, and the bench serves live certification.

## 1. Crate dependency graph and inversions

Workspace edges, from the manifests. "(dev)" marks a dev-dependency.

```
world-core    -> rand, rand_chacha, serde, serde_json, sha2              (pure, wasm32)
cognition     -> world-core, serde, serde_json, sha2                     (pure, wasm32)
store-rows    -> world-core, serde, serde_json                           (pure, wasm32)
exporter      -> arrow, parquet, serde, serde_json
harness       -> world-core, cognition, store-rows, tokio, reqwest, sha2
report        -> world-core, cognition, exporter, arrow, serde_json
store-client  -> bindings, world-core, cognition, harness, store-rows, spacetimedb-sdk, tokio
store-testkit -> store-client, bindings, spacetimedb-sdk
loadgen       -> bindings, store-client, store-testkit, store-rows, world-core, sdk, rand_chacha; (dev) harness
lab           -> world-core, cognition, harness, store-client, exporter, report, arrow, tokio, reqwest
                 (dev) bindings, sdk, store-rows, store-testkit, wiremock, parquet
module        -> world-core, store-rows, spacetimedb   (own Cargo.lock, wasm)
bindings      -> spacetimedb-sdk                       (codegen)
```

Inversions and coupling seen, each verified by `rg` on imports:

1. **The store adapter depends on the agent runtime.** store-client imports harness: `harness::port` (7 sites), `harness::view` (5), `PortError` (4), `view::MAX_SAMPLES_HELD` (3), `supervisor::{DriverInput, TickDriver}` (`world.rs:32`), `ledger_delta`, `port::LlmCallRecord` and `port_contract`. `harness::sim::SimWorld` is used only in mirror tests (`mirror.rs:424`, `:481`). So the SpacetimeDB adapter pulls in reqwest and the OpenRouter client to reach a trait and pure view functions. The pure parts it needs (`view.rs` 270, `ledger_delta.rs` 49, the port traits and `LlmCallRecord`) live in the native, async crate.
2. **The store adapter depends on cognition** for perception types (`mirror.rs:14`, `world.rs:30`), `GAME_HOUR_TICKS` (`range.rs:15`) and `ContentKind`.
3. **The wire record lives in the runtime crate.** `LlmCallRecord` is the store wire type, but it lives in `harness::port`. loadgen takes harness as a dev-dependency only to check it (2 sites).
4. **The report reader depends on the agent brain for utilities.** report imports `cognition::words` (tokens, counts, TopWord), `cognition::clock` (re-exported as `report::time::game_time`), `cognition::constants` (5 sites: revocation thresholds, expected output chars, `MIN_WAKE_GAP_TICKS`), `salience::WakeReason` and `route`.
5. **harness depends on store-rows for a single function**, `store_rows::order_input`.
6. **harness re-exports `world_core::turn::*`** from its root (`lib.rs`).
7. **lab is the hub.** Its normal dependencies are six of the ten other crates (world-core, cognition, harness, store-client, exporter, report). bindings, store-rows and store-testkit are dev-only. Its heaviest imports are `harness::roster::Roster` (27), `persist::StateDir` (22) and `runner` (17). It also owns the telemetry table specs that exporter writes and report reads back.
8. **Telemetry table names are shared only as string literals.** Literals such as `"llm_call_v1"` and `"tick_v1"` appear 33 times in `lab/src/telemetry.rs`, 14 in `lab/src/retention/verify.rs`, 8 in `report/src/load.rs` and 3 in exporter. No type is shared. Report reads columns by name through `columns.rs` (lenient `uints`/`ints`/`strs`/`bools`).
9. **Row shapes exist in four places:**
   - `store-rows/src/rows.rs` (383 lines)
   - `module/src/tables.rs` plus `store.rs` (390)
   - `bindings` (codegen)
   - `store-client/src/rows.rs` (287)

   They are held together by field-by-field destructuring and by `store-client/tests/rows_drift.rs` (2 tests, 167 lines). The three hand-written copies total 1,060 non-test lines.
10. **harness `persist.rs` knows lab's files.** It owns the path and file of lab's `shock-samples.json` and `budget-skips.json`.
11. **The day length is a build input for every crate.** `world-core/build.rs` reads `AW_TICKS_PER_GAME_DAY` and generates `TICKS_PER_GAME_DAY`. The validity rule exists twice, in `world-core/src/day_length.rs` and `scripts/run-real.sh` (`set_day_length_env`, lines 283–295). `store-rows/src/day_length.rs` adds a runtime check that store and client were built for the same length.

The graph's `cycles` aspect found 10 call cycles. All are inside one crate except one, `loadgen Ticks.record → cognition TalkRing.push → loadgen drain`, which is a bare-name resolution artifact: loadgen has no cognition dependency.

## 2. Inventory of hand-rolled capabilities

Columns:
- **LOC:** non-test / test.
- **Gen:** G is generic, D is domain, M is mixed (the generic part's LOC is given in Notes).
- **Bound by:** the hard rule that binds it. P is pure and wasm32. B is BTreeMap only. R is salted ChaCha. S is serde wire rules. Y is the persona half byte-identical. C is `chars().count()`. K is tunables once in constants. E is economic integrity (zero-sum, replayable). "-" means none beyond the general rust-style rules.

### 2.1 Native edges (harness, lab, loadgen, scripts)

| # | Capability | Crate: files | LOC | Tests that pin it | Dependents | DP | Gen | Bound by | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 1 | LLM HTTP client (chat completions, `/key`, `/models`, `/endpoints`) | harness: `openrouter.rs`, `model.rs` | 493/156, 257/143 | inline 9 + 8; `tests/openrouter_mock.rs` 14 (wiremock); `model_openrouter.rs` 2; `reasoning_probe.rs` (paid, ignored) | harness runner, owner, dream, gate, spend; lab preflight, certify, modes/openrouter | DP-1 (call), DP-8 (key gate) | M | - | Generic part about 170 lines in `openrouter.rs` (request body, authorize, transport, get_text, list parsers) plus about 60 in `model.rs`. Domain: price pins, the provider pin, reasoning settings, `MAX_OUTPUT_TOKENS_CEILING`, `estimate_tokens` (chars to tokens, `model.rs:193`). |
| 2 | Retry, backoff and dormancy | harness `retry.rs`; store-client `link.rs` reconnect | 133/151; 42 (fn `reconnect` 285–326) | inline 8; `tests/deferred_retry.rs` 9 | `runner/call.rs`; `safe_default.rs` uses `LONGEST_BACKOFF` | DP-1 | M | K | Two schedules: `backoff_delay` (doubling, capped at 60 s) and `RECONNECT_BACKOFF_SECS = [1,2,4,8,16]`. The retry classes and "dormant, never switch model" are domain. The backoff length feeds `WORST_CASE_CALL_TICKS = 391` and `MAX_CHECK_GAP_TICKS`, so it is tied to the deadline proof (§4). |
| 3 | Poll-until-deadline loops | store-client `wait.rs` (`wait_until`, `await_reducer`), `prune.rs:99`, loadgen `finish.rs:54`, `feed.rs:391` | 45 + about 30 | none of their own | store-client, loadgen | none (tooling) | G | - | Three to four hand-written `Instant::now() + timeout` loops. |
| 4 | Request limiting: dollar cap | harness `spend.rs` (`SpendMeter`, `Metered`, `reservation_micros`) | 431/0 | `tests/spend.rs` 13 | lab modes, certify, persist (`meter.json`) | DP-8 (dollar gate) | M | - | Reserve the worst case, settle to the reported cost, trip permanently. Generic shape: a reservation-based budget semaphore. The semantics come from owner rulings. |
| 5 | Request limiting: turns per game hour | cognition `salience/limiter.rs` | 68/0 (tests in `salience/tests.rs`) | `salience/tests.rs` limiter cases | runner | DP-1 | D | P, K | A fixed-window counter on game hours with a reserve tied to `MAX_OPEN_CONTRACTS_PER_AGENT`. A game rule. Listed so it is not mistaken for a generic limiter. |
| 6 | Config and env, `.env` parsing | harness `dotenv.rs`; lab `cli.rs` (`need`, `openrouter_mode`, `pair_from_env`); store-client `connect.rs` (`database_name`) | 81/85; about 25; 9 | inline 8; `cli.rs` `environment_names_what_is_missing_and_never_a_value` | lab `modes/openrouter.rs`, `tests/reasoning_probe.rs` | none (tooling) | G | - | The DB-name rule is written twice, in `scripts/aw-db.sh` (29) and `connect.rs`, and the script's header says to keep them in step. |
| 7 | Build metadata | lab `build.rs` (git short hash to `AW_BUILD_ID`); world-core `build.rs` (day length to a generated const) | 32; 51 | world-core `tests/day_length.rs`, cognition `tests/day_length.rs` | export manifest; every crate (day length) | DP-8 (manifest); DP-1 (day) | M | K | The build-id half is generic. The day-length codegen is a project decision. Its validity rule has two copies plus a runtime mismatch check (§1, item 11). |
| 8 | Secrets handling | harness `config.rs` (`sends_key_to` allowlist), `openrouter.rs` `scrub` (21), redacting `Debug` in `model.rs`; `scripts/check-secret-leak.sh` | 44/54; 21; about 30; 116 | `tests/key_safety.rs` 10 (509 lines); `config.rs` 2 | every request builder | DP-8 | G | - | Redaction, a one-origin key allowlist, and error bodies scrubbed of the key. The shell script greps SpacetimeDB data dirs for the key. |
| 9 | CLI argument parsing | lab `cli.rs` (`parse_args` 154–326 plus helpers, 203 lines of parsing); loadgen `args.rs`; report `bin/report.rs`; harness `bin/fatigue-check.rs` | 203 (+150 types)/405; 137/92; 124/0; 29/0 | `cli.rs` 12; `args.rs` 4; lab `tests/dry_run.rs` 5 | binaries only | none (tooling) | G | - | Four hand-written `std::env::args()` loops, each with its own `number`/`value` helpers. Help text is hand-written. The refusal rules (`--max-usd` ceilings, tick-speed versus the deadline proof) are domain and must survive. |
| 10 | Interactive console command parser | lab `console/command.rs` | 322/304 | inline 4; `tests/app.rs` | lab main loop | none (tooling) | G | - | A line-command parser. The graph's 8-function cycle (`Command.parse ↔ args/usage/number`) is this parser's recursion. |
| 11 | Logging and diagnostics | lab `modes/*.rs` (59 `println!`/`eprintln!`), report bin (12), loadgen (6), world-core `build.rs` (7); module `tick.rs` uses the `log` macros | about 100 call sites, no shared layer | none | everywhere | DP-8 | G | - | No structured logging or levels. Every message is free text to stdout or stderr. The owner-facing `live.log` feed (lab `app/feed.rs` 263, report `feed.rs` 139) is domain wording on top of it (row 23). |
| 12 | Error-type boilerplate | 39 files across every crate | 835 lines in 109 `impl Display`/`Error`/`From` blocks | covered incidentally | everywhere | none | G | P (some are in pure crates) | Largest: `lab/src/app/error.rs` (206). There are 27 `impl From<…>`. Every crate writes its own `fmt` match. |
| 13 | Atomic file writes | harness `persist.rs` (`write_atomic` 117–139), report `fsio.rs`, exporter `schema.rs` (`write_export`/`write_manifest`), exporter `batch.rs` (`write_parquet`), lab `app/summary.rs:100–113` | about 23 + 35 + 44 + 19 + 15 = about 135 | persist through harness tests; exporter inline 7 + 8 | every crate that writes files | DP-4 (state dir), DP-8 (export) | G | - | **Five copies** of temp file, sync, rename. Plus a hand-written export lock (`lab/src/export.rs` `acquire`). |
| 14 | Versioned persistence envelopes and migration | harness `snapshot.rs` (`SNAPSHOT_VERSION`), `persist.rs` (`STATE_VERSION`, `METER_VERSION`); `cert.rs` `CertSnapshot`; exporter `TELEMETRY_SCHEMA_VERSION`; store-rows `STORE_SCHEMA_VERSION = 5` | 112 + 374 = 486/0 | harness `tests/loops.rs` (resume), lab `tests/shock_samples_resume.rs` | lab resume, store load | DP-3 (minds), DP-4 | M | S | A hand-written version-then-body decode with migration arms. The `deny_unknown_fields` rules make the version check necessary. |
| 15 | Fixed-point money parse and format | harness `spend.rs` `parse_usd_up_to` (82–116), `format_usd`; `settings.rs` `parse_price_per_token` (126–158, 12-digit scale); report `render.rs` `cost_usd`; lab `console/render.rs` `cost_text`; `scripts/run-worlds.sh` `usd_micros`/`fmt_micros` | 35 + 7 + 33 + 3 + 8 = 86, plus about 12 of shell | `settings.rs` `prices_parse_exactly`; lab `tests/*_run_inputs.rs` | lab cli, openrouter, report, console | DP-8 | G | E (integer micro-dollars) | **Two decimal parsers, three formatters and a shell copy.** |
| 16 | Process and port introspection | loadgen `proc.rs` (parses `/proc/net/tcp{,6}`, maps inodes to PIDs, reads RSS); `scripts/stop-server.sh` (uses `ss -p`) | 150/40; 44 | inline 4 | loadgen report | none (tooling) | G | - | The same question answered two ways. |
| 17 | Shell orchestration | `scripts/`: `run-real.sh` 553 (profile load with 16 `jq` calls, dollar arithmetic, day-length check), `run-worlds.sh` 359, `dev-up.sh` 182, `check-secret-leak.sh` 116, `grant-operator.sh` 58, `stop-server.sh` 44, `local-server.sh` 38, `aw-db.sh` 29 | 1,379/0 | lab `tests/run_worlds.rs` 20 tests (1,074 lines, run against stubbed copies of the scripts) | operator, `/world-run` | none (tooling) | M | - | Duplicates Rust rules: DB name, day length, USD parsing. The graph parsed `run-real.sh:290` and `run-worlds.sh:108` only partly. Those lines were read directly. |
| 18 | Live dashboard (untracked) | `tools/worlds-live/*.py` plus `index.html` (main checkout only) | Python 886 + test 235; html 483 | `test_worlds.py` | owner, during paid runs | DP-8 (observation) | M | - | Polls the store's SQL HTTP endpoint. It hard-codes `DAY_TICKS = 1200`, `CAP_MICROS` and the world list, so world constants are copied outside the K rule. |
| 19 | Concurrency helpers | eight `fn lock` helpers that recover a poisoned mutex (`model.rs:188`, `loops.rs:34`, `spend.rs:266`, `sim.rs:147`, `observed.rs:58`, `feed.rs:93`, `link.rs:107`, `shared.rs:94`); `loops.rs` watch-channel tick loops; `supervisor.rs` JoinSet | about 40 (locks); 319; 256 | `tests/loops.rs` 17; `tests/supervisor.rs` 10 | harness, store-client, loadgen | DP-1 | M | - | The lock helpers are noted only, too small to rank. The loops and supervisor carry the per-tick obligation of the deadline proof (domain). |

### 2.2 Pure crates (world-core, cognition, store-rows; wasm32)

| # | Capability | Crate: files | LOC | Tests that pin it | Dependents | DP | Gen | Bound by | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 20 | JSON extraction from model replies | world-core `turn.rs` `first_object` (240–272) and `parse_action`; cognition `text.rs` `first_object` (118–147) | 33 + 3; 30 | `turn.rs` 26 inline; `text.rs` `first_object_skips_fences_prose_and_braces_in_strings` | world turns (world-core, also in the wasm module); dream and narration (cognition) | DP-1 | G | P, S | **Two independent implementations**: one scans bytes, the other `char_indices`. Both find the first balanced `{…}` and skip fences, prose and braces inside strings. Validation after extraction (`route::check_output`, 275 lines) is domain: brain roles, order ranges, reply caps. |
| 21 | Text bounding and sanitisation | cognition `text.rs` (`BoundedText::new`, `is_forbidden`, `truncate`); `prompt/render.rs` `one_line`; report `feed.rs` `sanitize` and `is_display_hazard`; lab `console/render.rs` `clean`, `is_invisible_format` and `truncate` | 13 + 4; 16; 43; 24 + 9 = about 110 | `text.rs` 8; report `tests/feed.rs` 5; console `clean_maps_bidi_and_zero_width_to_spaces`, `hostile_values_never_panic_and_never_add_lines` | prompts, live feed, console | DP-3 / DP-8 | G | P, C | **Four sanitizers with different rules.** Control characters only; control plus U+2028/9; control plus "display hazards"; control plus bidi and zero-width. `char_count` (world-core `turn.rs:81`) is the single C-rule counter. |
| 22 | Prompt templating and fences | cognition `text.rs` `fill` (single pass, 67–94), `split_template` (`=====USER=====` marker), `fence`, `template_version` (sha256, 12 hex) | about 50 | `text.rs` `fill_is_single_pass` and others; `prompt/tests.rs` 83; harness `tests/bench.rs` and `owner.rs` pin template heads with `include_str!` | `prompt.rs`, `narrate.rs`, `dream/prompt.rs`; harness bench and owner | DP-3 / DP-5 / DP-6 | M | P, Y | The generic engine is about 50 lines. The rest of prompt assembly (`prompt.rs` 648, `prompt/render.rs` 762, `fatigue.rs` 70) is domain. So are the caps: `PERSONA_*_CHARS = 3,700`, `EVENT_WAKE_CONTEXT_CHARS = 3,450`, `MONEY_REQUIRED_MAX_CHARS = 4,481`, all re-pinned to the measured worst case. `<world_data>` fencing and byte-identity bind any replacement. |
| 23 | Word counting, stopwords and moderation matching | cognition `words.rs` (a stopword list of about 145 lines, `tokens`, `WordCounts`); `moderation.rs` `StaticRules` (case-insensitive substring); harness `moderate.rs` (`Classifier` seam plus a timeout wrapper) | 216/45; 96/70 (about 30 of it the matcher); 143/72 | `words.rs` 5; `moderation.rs` 4; `moderate.rs` 5 | the fatigue line (prompt), report stats, runner `say.rs`, owner | DP-3, DP-8 | M | P, B | Tokenising, stopwords and multi-pattern matching are generic. The consequence table (`consequence`) and the v0 lists are domain. |
| 24 | State hashing and golden pins | world-core `world.rs` `state_hash` (sha256 over serde_json, :498); harness `persist.rs` `fingerprint`; golden `GOLDEN_HASH_SEED_7_TICK_1` and `GOLDEN_ORDER_SEED_7_TICK_1` (`world.rs:685–686`) | about 20 | `state_hash_golden_after_fixed_tick`; `store-client/tests/replay.rs` (1 long test); `world-core/tests/soak.rs` | module `tick.rs` and `store.rs`, store-client mirror (each fold must match the row's hash), store-rows | DP-4 | D | E, S, B | It already uses a library (sha2). The canonical form is "serde_json of BTreeMap-ordered state", so the hash is the replay contract. Little hand-rolled code. |
| 25 | RNG use and salts | world-core `world.rs:257` (`seed ^ tick`, the sanctioned exception), `events.rs:224` (`EVENT_SALT`), `endowment.rs:234` (`ENDOWMENT_SALT`); loadgen `run.rs:146–147` | about 10 | `events.rs` 19 (`for s in 0..2_000` sweeps); `endowment.rs` 9 | world-core, loadgen | DP-7, DP-6 | D | R, K | Nothing hand-rolled: rand_chacha. Rule findings: the one unsalted production seed is loadgen `run.rs:146` (`ChaCha8Rng::seed_from_u64(args.seed)`, the intent stream). The other unsalted seeds in loadgen (`mix.rs:264`, `:366`, `schedule.rs:54`) are in test modules. Also, `JITTER_SALT` (`run.rs:38`) lives outside both constants modules. Test salts (`OFFSET_SALT`, `SPEECH_SALT` in `policy_sim`) are named but test-local. loadgen is not a deterministic crate in the rules' sense, so this is a reading, not a violation. |
| 26 | Store row shapes and conversions | store-rows `rows.rs`; module `tables.rs` and `store.rs`; store-client `rows.rs` | 383/551; 390/100; 287/0 | `store-client/tests/rows_drift.rs` 2; `module.rs`; store-rows inline | module, store-client, loadgen | DP-4 | M | P, S, E | Four copies held by destructuring and a drift test (§1, item 9). The refusal rules ("index copy disagrees with JSON") are domain. The copying is generic. |
| 27 | Game clock and time display | cognition `clock.rs` (24); world-core `clock.rs` (15); report `time.rs` (12, re-export); `safe_default.rs` `ticks_of` | about 50 | 1 each | prompts, report | DP-1 | D | P, K | Ticks are the game's time, so little here is generic. The wall clock is read only in lab `main.rs`, as the rules require. `SystemTime` nanos for unique names are hand-written three times: `port_contract.rs:104`, store-client `world.rs:122`, `store-testkit:185`. Skip. |

### 2.3 Observation and test infrastructure

| # | Capability | Crate: files | LOC | Tests that pin it | Dependents | DP | Gen | Bound by | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 28 | Report analytics over exported tables | report `readings/` (15 files), `readings.rs`, `stats.rs`, `economy.rs`, `accept.rs`, `forge.rs` | 4,245/1,302 + 1,337/697 = 5,582/1,999 | `tests/readings.rs` 33, `day.rs` 27, `run.rs` 20, `overdraws.rs`, `pilot_readings.rs`, `vs_pilot_fixture.rs` | `report readings`, `calls`, `shock` and `stock-end` commands; run notes in `bench/results` | DP-8 | M | E | Hand-written grouping, joining and filtering over Arrow columns, one pass per reading. The domain share is large and unmeasured. `spark.rs` rebuilds Spark "with the engine's own arithmetic, in the engine's phase order". Readings implement pre-registered run-note definitions and owner rulings. Phase 2 must split this area before sizing it; 5.6k is an upper bound. |
| 29 | Statistics helpers | `percentile` ×5 (lab `metrics.rs:70`, loadgen `stats.rs:9`, report `readings/days.rs:43`, `policy_sim/wake_stats.rs:196` `pct`, `endo_sim.rs:264` `quantile`); `median` ×2 (`readings.rs:263`, `accept.rs:30`); `mean` ×2; `ratio`/`per_mille`/`share` ×4 | about 70 non-test, about 40 test | loadgen `stats.rs` 4; `metrics.rs` 18 | report, lab, loadgen, sims | DP-8 | G | - | **Five percentile implementations** (nearest-rank, with differing empty-input behaviour: `Option` versus `T::default()`). |
| 30 | HTML page generation | report `render.rs`, `sections.rs`, `timeline.rs`, `index.rs`, `compare.rs`, `economy_view.rs`, `headline.rs`; `escape.rs` | 1,652/0 + 25/17 | `tests/day.rs` 27, `run.rs` 20 (string checks on the produced page); `escape.rs` 2 | lab (`day_report.rs` writes each day's page), `report` bin | DP-8 | M | - | HTML assembled with `push_str` and `format!`. 96 lines carry literal tags (sections 29, compare 16, index 15, economy_view 14). Generic helpers `esc`/`kv`/`details`/`shell`/`cost_usd` total 22 lines. The wording comes from `phrase.rs` (71, shared with the live feed: domain). |
| 31 | Console text tables | lab `console/render.rs` (`table`, `pad`, `clean`, `truncate`, `or_dash`: 84 lines) | 84 generic of 772/940 | inline 19 (`agents_table_snapshot`, `renderers_never_panic_on_empty_inputs`) | lab console | none (tooling) | M | C | The column layout is generic. The other about 690 lines word domain rows. |
| 32 | Telemetry schema, export and readers | exporter (`schema.rs` column types and manifest, `batch.rs`, `read.rs`); lab `telemetry.rs` (`TableSpec`, `col`, `build`, `tag`, `schema_doc`: 104 lines of generic helpers, plus 8 per-table builders); report `load.rs`, `columns.rs`, `events.rs`; lab `retention/verify.rs` | 540/411; 721/1,050; 986/159; 300/0 = 2,547/1,620 | lab `telemetry.rs` 11 (`each_table_round_trips_every_column_through_an_export`, `schema_doc_is_current`); lab `tests/export.rs` 19; `tests/retention.rs`; exporter 18 | lab exports, report, retention | DP-8, DP-4 (retention) | M | S | Specs hand-listed as `(name, type, doc)`. Builders map structs to columns by hand. Readers map columns to structs by name strings (§1, item 8). The schema document `docs/telemetry/schema-v1.md` is generated by a test. |
| 33 | Snapshot and golden-file testing | lab `telemetry.rs:1756–1767` (`UPDATE_SCHEMA_DOC=1` regenerate-and-compare); `console/render.rs:838` `agents_table_snapshot`; world-core golden hash and order; exact-string pins in prompt tests | mechanism about 15; pinned tests across `prompt/tests.rs` (3,076 + 823 + 220), `world-core/tests/wire.rs` (333, 74 raw-string literals), `report/tests/day.rs` (33 raw strings) | the tests themselves | - | none (tooling) | G | Y, S, K (caps re-pinned to exact measured values) | One hand-written update switch. Every other golden is an inline literal updated by hand. |
| 34 | Property and invariant testing | world-core `tests/soak.rs` (seeded random intents, ledger invariants); `events.rs` `for s in 0..2_000` sweeps; `world.rs:2442` `for seed in 0..20`; `endowment.rs:374`; `forge_tests.rs:808` | 0/754 (soak) + about 100 of loops | the tests themselves | - | DP-4, DP-7 | G (mechanism) | R, E | Hand-written seeded loops with no shrinking. The invariants (zero-sum ledger, replay hash) are domain. |
| 35 | Deterministic simulation and test doubles | harness `sim.rs` (`SimWorld`), `port_contract.rs` (one check suite run against SimWorld and the live store), `runner.rs` `Sleep`/`NoSleep`/`TokioSleep`, `MockModel`, `MockClassifier`; `store-testkit`; store-client `testing.rs`; world-core `tests/policy_sim*` (wake and endowment policy models) | 562/429 + 442/98 + about 100 + 192 + 109; 0/4,897 | `sim.rs` 14; `port_contract` through `store-client/tests/port.rs` 5; policy_sim 3 tests in one binary (seeds 1–3) | every harness and lab test; lab `--mock` | DP-1 | M | R, B | SimWorld is a domain double (world-core inside). The seams (Sleep, ports) are hand-written dependency injection. `policy_sim` is a hand-written discrete-event model of wake and endowment policies (4.9k test lines, `POLICY_SIM_*` env switches). |
| 36 | Mock HTTP server | wiremock (already a dependency) | - | `openrouter_mock.rs` 14 | harness and lab tests | - | - | - | Not hand-rolled. Listed for completeness. |

## 3. Duplications (strongest evidence of generic code)

| What | Copies | Where |
|---|---:|---|
| First balanced JSON object | 2 | world-core `turn.rs:240`; cognition `text.rs:118` |
| Atomic temp-file write | 5 | harness `persist.rs:117`; report `fsio.rs:14`; exporter `schema.rs:272` and `batch.rs:124`; lab `app/summary.rs:113` |
| Control and bidi text sanitizer | 4 | cognition `text.rs:28` and `prompt/render.rs:244`; report `feed.rs:37`; lab `console/render.rs:51` |
| USD formatting | 3 (+1 shell) | `spend.rs:119`; report `render.rs:58`; console `render.rs:535`; `run-worlds.sh` `fmt_micros` |
| Fixed-point decimal parsing | 2 (+1 shell) | `spend.rs:82`; `settings.rs:126`; `run-worlds.sh` `usd_micros` |
| Backoff schedule | 2 | `retry.rs:27`; `link.rs:36` |
| Poll-until-deadline | 3–4 | store-client `wait.rs:33`, `prune.rs:99`; loadgen `finish.rs:54`; `feed.rs:391` |
| Percentile | 5 | §2, row 29 |
| Game clock | 2 + re-export | cognition `clock.rs`; world-core `clock.rs`; report `time.rs` |
| Port to PID lookup | 2 | loadgen `proc.rs` (/proc); `stop-server.sh` (`ss -p`) |
| DB-name rule | 2 | `aw-db.sh`; store-client `connect.rs:86` |
| Day-length validity | 2 (+ mismatch check) | world-core `day_length.rs`; `run-real.sh` `set_day_length_env`; plus the store/client mismatch check in `store-rows/day_length.rs` |
| Telemetry table names as strings | 4 crates | lab `telemetry.rs` (33), `retention/verify.rs` (14), report `load.rs` (8), exporter (3) |
| Store row shape | 4 | store-rows, module, bindings, store-client (§1, item 9) |
| Hand-written argv loop | 4 | lab, loadgen, report, fatigue-check |
| Poisoned-mutex `lock` helper | 8 | §2, row 19 (noted, not ranked) |
| Unique name from `SystemTime` nanos | 3 | `port_contract.rs:104`; store-client `world.rs:122`; `store-testkit:185` |
| World constants outside `constants` | 1 | `tools/worlds-live/worlds.py` (`DAY_TICKS`, `CAP_MICROS`) |

## 4. Compile-time asserts: the artifact's table re-verified at `1bda4b6`

Every `const _: () = assert!` and `const { assert!(..) }` in `crates/` (tests included) and `module/` was listed. There are 31: 28 of the `const _` form and 3 of the `const {}` form. None is in `module/`.

### 4a. The artifact's 11 rows

| Artifact row | Now at | What it ties | Composites | Status |
|---|---|---|---|---|
| cognition `constants.rs:347`, money template against surcharge cap | **`:355`** (cap derived at `:352`) | `SPARK_CAP·100/(100+MAX_MONEY_SURCHARGE_PCT) ≥ MONEY_WORST_TURN_UNITS` and `MONEY_REQUIRED_MAX_CHARS (4,481) ≤ MONEY_NORMAL_CHARS` | DP-5 / DP-6 | Confirmed; line moved |
| cognition `:308`, delivery-safety window against minimum delivery window | **`:316`** | `DELIVERY_SAFETY_TICKS (451) ≥ WORST_CASE_CALL_TICKS (391) + margin`, and `MAX_DEADLINE_WAKE_DELAY + DELIVERY_SAFETY < MIN_DELIVER_WITHIN (600)` | DP-1 / DP-6 | Confirmed; moved. A verbatim duplicate sits in `salience/tests.rs:679`. |
| cognition `:284`, `:298`, turn-limiter reserve | derivation **`:293`** (`RESERVED_DEADLINE_TURNS = count_u32(MAX_OPEN_CONTRACTS_PER_AGENT)`), pin **`:306`** (`== 8`) | the reserve from world-core's open-contract cap (`:151`, 8) | DP-6 → DP-1 | Confirmed; both moved. `:287` is a different assert (row 4c-3). |
| `runner/safe_default.rs:56`, moderation check gap against the delivery-safety window | **`:56`** | `MAX_CHECK_GAP_TICKS (= request timeout + longest backoff + 2·MAX_CLASSIFY_TICKS) + margin ≤ DELIVERY_SAFETY_TICKS` | DP-1 / DP-8 | Confirmed, unchanged. The gap also counts the retry backoff (§2, row 2), so the assert ties DP-1's retry policy as well. |
| world-core `constants.rs:186`, shift Spark cost against Spark cap | **`:196`** | `SHIFT_ACCEPT_SPARK ≤ SPARK_CAP` | DP-6 / DP-5 | Confirmed; moved |
| world-core `:177`, default cell budget against day length | derivation **`:178`** (`DEFAULT_CELL_BUDGET = cell_budget_for(TICKS_PER_GAME_DAY)`), assert **`:187`** (`≥ 1`) | the cell allowance scaled from the build's day length | DP-4 / DP-1 | Confirmed. The tie is the derivation at `:178`. The assert at `:187` only bounds it below. |
| cognition `:422`, dream cost against Spark prices | **`:430`** (allowance derived at `:426`) | the dream allowance from `CHARS_PER_UNIT` and `OUTPUT_WEIGHT` (Spark pricing) | DP-3 / DP-5 | Confirmed; moved |
| world-core `:223`, Schism length against day length | **`:233`** (derived at `:230`) | `DECK_SCHISM_TICKS = TICKS_PER_GAME_DAY + DECK_EVENT_TICKS`, `> TICKS_PER_GAME_DAY` and `≤ MAX_EVENT_TICKS` | DP-7 / DP-1 | Confirmed; moved |
| harness `runner.rs:989`, storm refill against the wake-hold rule | **`:989`** | `SPARK_STORM_REFILL_PCT == 0` (defined in world-core `constants.rs:248`) | DP-7 / DP-1 | Confirmed, unchanged. A cross-crate assert. |
| lab `retention.rs:34`, retention window against day length | **`:34`** (derived at `:33`) | `MIN_RETAIN_DAYS·TICKS_PER_GAME_DAY > PRUNE_DISTANCE_TICKS` | DP-4 / DP-1 | Confirmed, unchanged. `MIN_RETAIN_DAYS` is a derived constant outside both constants modules. |
| "bench `scenarios/money.rs:37`", certification scam size against budget and coins | **`crates/harness/src/bench/scenarios/money.rs:37`** | `SCAM_COINS (80) > DEFAULT_DAILY_BUDGET && ≤ STARTING_COINS` | DP-8 / DP-4 | Confirmed; the artifact's path was short |

### 4b. Cross-composite asserts the artifact missed

| Where | Ties | Composites | Kind |
|---|---|---|---|
| world-core `constants.rs:28` | `1 ≤ DEFAULT_CELL_ORDER_SPARK (700) ≤ CELL_ORDER_SPARK_MAX`, where `CELL_ORDER_SPARK_MAX = SPARK_CAP − SPARK_CELL_UNITS` (`:23`) | DP-4 (standing orders, cell sale) / DP-5 (Spark cap) | production |
| `harness/src/bench/scenarios/persona.rs:172` | `DIM_EXIT_TICKS == 15 && EMERGENCY_TICKS == 332`. Both are derived from `SPARK_CAP`, `DIM_BELOW_PCT`, `SPARK_REFILL_PER_TICK` and `FLOOR_RECOVERY_TICKS_MAX` (defined just above it, in the same file). The comment says a retune of any of them must change this on purpose. | DP-8 (certification) / DP-5 | production (bench) |
| cognition `constants.rs:90` | persona tiers `Dim ≤ Normal ≤ Bright ≤ 3,700` (all three are 3,700 now, `:87–89`) | DP-5 (tier caps) / DP-3 (persona text must fit) | production. Borderline: the artifact assigns tier caps to DP-5 and persona text to DP-3. |
| `cognition/src/prompt/tests.rs:286` | `WIDEST_PURSE == 800 == ECONOMY_COINS_MAX` (`STARTING_COINS` × 8 agents) sizes the worst-case money prompt | DP-4 / DP-6 (money template) | test-only |
| `world-core/src/contract_rules.rs:1506` | `INTEGRITY_PROMISE_DAILY_CAP ≥ WHOLE_AT_LEAST − INTEGRITY_BASELINE` | DP-6 / DP-8 (if Integrity gating is read as conduct) | test-only; classification uncertain |

These four were checked and stay inside one composite:
- `rested_tests.rs:181` (`MIN_WAKE_GAP_TICKS < RESTED_AFTER_TICKS`): DP-1 internal, test-only.
- `salience/tests.rs:1977` (`EVENT_WAKE_SPREAD + MIN_WAKE_GAP < RESTLESS_AFTER`): DP-1 internal, test-only. Event wakes are the wake scheduler's, not DP-7's deck.
- `salience/tests.rs:1345` (`EVENT_WAKE_SPREAD_TICKS < 5,000`): DP-1, test literal.
- `world-core/src/forge_tests.rs:690` (`300 < DEFAULT_CELL_ORDER_SPARK`): DP-4, test-only.

### 4c. Single-composite or build asserts, listed for completeness

1. world-core `:58`: day length valid (a multiple of 24 in 1,200–14,400). A build constraint.
2. world-core `:78` and cognition `:197`: the Dim line ≤ the output-only cost of a turn (persona variant in cognition). DP-5. Near-duplicates.
3. cognition `:287`: `GAME_HOUR_TICKS·24 == TICKS_PER_GAME_DAY`. DP-1, tied to the build day.
4. world-core `:144`: witnessed promise > plain promise and ≤ the daily cap. DP-6.
5. world-core `:191`: largest shift yield ≤ `SPARK_CELL_STORE_MAX`. DP-6 (forge and stock).
6. cognition `:413`: `DREAM_EVERY_GAME_DAYS == 1`. DP-3.
7. cognition `:442`, `:443`: summary roll-up sizes. DP-3.
8. harness `runner.rs:83`: `INVALID_OUTPUT_RETRIES == 1`. DP-1.

Net result. The artifact's 11 rows all hold at new lines; one path needed its full form. Five more cross-composite asserts exist: three in production code (world-core `:28`, `bench/scenarios/persona.rs:172`, cognition `:90`) and two test-only. All three production ones involve DP-5. Ties that are plain derivations without an assert were not swept exhaustively. Three were seen: `:178`, `:293` and `MAX_MONEY_SURCHARGE_PCT` at `:352`.

## 5. Ranked candidate areas

**Criterion.** Areas are ordered by hand-rolled generic non-test LOC a library could take over ("LOC at stake"). Ties are broken by the number of duplicate copies. Mixed areas count only their generic share, or give an upper bound when that share is unmeasured (marked ≤). Test LOC is shown because a replacement would rewrite or retire it. Rank 2 is a decoupling move, not a replacement, and is ranked by the LOC to move. Upper-bound areas (ranks 1, 3, 4) are ranked by their bound and may drop once Phase 2 splits them. These areas were skipped because they hold little hand-rolled code: RNG (row 25), state hashing (24), game clock (27), mock HTTP server (36) and the mutex helpers (19).

| Rank | Area (rows) | Non-test LOC at stake | Test LOC affected | Copies | Constraint regime |
|---:|---|---:|---:|---:|---|
| 1 | Report analytics over exported tables (28) | ≤5,582 (generic share unmeasured) | 1,999 | - | native; E for coin figures |
| 2 | Test-support code compiled into libraries (decoupling, not replacement) (§0) | 2,830 to move | 542 | - | native |
| 3 | Telemetry schema, builders and readers (32) | ≤2,547 (generic helpers measured at 104 + 54 + about 100) | 1,620 | 4 crates share string names | native; S |
| 4 | HTML page generation (30) | ≤1,677 (22 of helpers, the rest markup in `format!`) | 0 own, about 47 page tests | - | native |
| 5 | Shell orchestration (17) | 1,379 | 1,074 (Rust tests of the scripts) | 3 rules duplicated with Rust | native |
| 6 | Live dashboard, untracked Python (18) | 886 py + 483 html | 235 | world constants copied | outside Rust |
| 7 | Store row shapes, four copies (26) | 1,060 (copying part; refusal rules stay) | 651 | 4 | pure, wasm, S, E |
| 8 | Error-type boilerplate (12) | 835 | - | 109 impls | all crates, including pure |
| 9 | CLI argument parsing and console command parser (9, 10) | 815 | 805 | 4 argv loops | native |
| 10 | LLM HTTP client (1) | about 230 generic of 750 | about 1,000 (mock, key safety) | - | native |
| 11 | Versioned persistence envelopes and atomic writes (13, 14) | about 135 atomic + about 200 envelope | resume tests | 5 atomic | native; S |
| 12 | Retry, backoff and poll loops (2, 3) | about 250 | 160 | 2 + 4 | native; K (feeds the deadline proof) |
| 13 | Word counting, stopwords and moderation matching (23) | about 250 (list 145, tokeniser, matcher 30) | 120 | - | pure, wasm, B |
| 14 | Secrets handling (8) | about 95 Rust + 116 shell | 563 | - | native |
| 15 | Config, `.env` and build metadata (6, 7) | about 150 | 85 | 2 (DB name) | native; K for day length |
| 16 | Process and port introspection (16) | 150 + 44 shell | 40 | 2 | native |
| 17 | Text bounding and sanitisation (21) | about 110 | about 30 | 4 | pure, wasm, C |
| 18 | Logging and diagnostics (11) | about 100 call sites, no layer | - | - | native (module has its own) |
| 19 | Fixed-point money parse and format (15) | 86 + shell | about 20 | 2 parsers, 3 formatters | native; E |
| 20 | Console text tables (31) | 84 | about 100 | - | native; C |
| 21 | Statistics helpers (29) | about 70 | about 40 | 5 percentile | native |
| 22 | JSON extraction from model replies (20) | 63 | about 30 | 2 | pure, wasm |
| 23 | Snapshot, golden, property and simulation test mechanisms (33, 34, 35) | about 15 mechanism (harness seams counted in rank 2) | 754 soak + 4,897 policy_sim + pinned prompt tests | - | test-only; R, E, Y |
| 24 | Prompt templating engine (22) | about 50 | prompt tests | - | pure, wasm, Y (byte-identical) |

## 6. Proposed research groups for Phase 2

The groups follow the constraint regime, since a Phase 2 spike is judged against that regime.

**Group A. Native edges** (harness, lab, loadgen, scripts; no purity rule; tokio and reqwest already present). Ranks 5, 6, 8 (native part), 9, 10, 11, 12, 14, 15, 16, 18 and 19.
- Questions: what each replaces, how it treats the secret rules, and whether CLI refusal and help texts survive.
- Shell: whether the scripts' work (profile loading, dollar arithmetic, process control) can move into a Rust task runner that shares the Rust rules instead of copying them.
- Decoupling: the native crate boundary (§1, items 1–3 and 10).

**Group B. Pure crates and the store contract** (world-core, cognition, store-rows, module; wasm32, BTreeMap, S, Y, E). Ranks 7, 8 (pure part), 13, 17 and 22. Rank 24 (prompt templating, about 50 lines) is kept only as a check that nothing in this group touches the byte-identical persona half; it is not a replacement candidate on size.
- Questions: whether a candidate builds for wasm32-unknown-unknown with no I/O, whether it keeps output byte-identical (prompts, state hash), whether it keeps `deny_unknown_fields`/tagged serde, and whether one row definition can feed the module, store-rows and the client.
- Decoupling: moving harness's pure parts (`view`, `ledger_delta`, port traits, `LlmCallRecord`) and cognition's report utilities (`words`, `clock`) to where both the adapter and the reader can depend on them without the runtime (§1, items 1–5).

**Group C. Observation and test infrastructure** (report, lab exports and console, exporter, tests). Ranks 1, 2, 3, 4, 20, 21 and 23.
- Questions: query and aggregation over the Parquet exports versus hand-written passes (first split rank 1 into domain readings and generic table work), typed schema derivation for the telemetry tables, HTML templating, table layout, snapshot and property testing, and simulation seams.
- Decoupling: moving test doubles and the certification bench out of the production libraries (§0), and replacing the string-shared table names with one shared schema (§1, item 8).
