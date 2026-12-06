# Area A: native edges (network, LLM client, retry, config, secrets, CLI, logging, files, scripts)

## Review 2026-11-29

Reviewed after the fact: the author was stopped at the usage limit and the file had no review. Every line reference, count and quoted code below was checked with `git show`/`git grep` at main `ec18ddb` (agent-world:S55 merged after the study base `9e8ac90`) and at the file's own base `1bda4b6`; the registry rows against the crates.io API and the GitHub REST API on 2026-11-29; the four "from crates.io deps, not resolved" dependency lists with a fresh `cargo generate-lockfile` in scratch crates (spikes/RESULTS.md, spike R). Wrong lines are fixed in place below and marked "(review 2026-11-29)"; 18 in all.

| # | Old claim | Fact | How checked |
|---:|---|---|---|
| 1 | §1.4 and §5: "Any change to MAX_TRANSIENT_ATTEMPTS must be checked by hand against 391"; §5 proposes adding the test | False. `crates/harness/src/model.rs:371` `worst_case_call_ticks_matches_retry_policy` already ties them at test time | `git grep` (also corrected in study.md §2.3) |
| 2 | jq gate rule at `run-real.sh:269`; `PROFILE_FILTER` at `:257–271`, its day-length rule at `:265–266`; `valid_usd` at `:273` | `:267`; `:255–268`; `:263`; `:271`. The script is the same at `1bda4b6` and `ec18ddb`, so these were wrong when written | `git show 1bda4b6:scripts/run-real.sh \| grep -n` |
| 3 | `WORST_CASE_CALL_TICKS = 391` at cognition `constants.rs:248` | `:285` at `ec18ddb` (agent-world:S55 added 37 lines above it); `:248` held at `9e8ac90` | `git grep -n` at both revisions |
| 4 | persist.rs temp name `.<name>.<pid>.<n>.tmp` | `<name>.<pid>.<n>.tmp`, no leading dot (`persist.rs:122`); the leading-dot form is exporter's `unique_tmp` (`batch.rs:97`) | read |
| 5 | Shell scripts 1,379 lines | 1,371 (8 files under `scripts/`, same at both revisions) | `wc -l` |
| 6 | `lab/src/app/error.rs` 206 lines; `run_worlds.rs` 1,074; `spend.rs` 431; report bin 124 | 205; 1,073; 430; 123 (off by one each; same at both revisions) | `wc -l` |
| 7 | Poll loop at `feed.rs:391` | store-client `feed.rs:369` (no feed.rs has a poll loop at :391) | `git grep` at `1bda4b6` |
| 8 | harness "does not print at all (1 site, in loops.rs)" | 1 in the library (`loops.rs`) plus 3 in the operator binary `src/bin/fatigue-check.rs` | `git grep -c` |
| 9 | duct: "4 new crates … not measured by lockfile" | 6 new on Linux, resolved: duct, os_pipe, shared_child, shared_thread, sigchld, signal-hook | fresh resolve |
| 10 | reqwest-retry "pulls reqwest-middleware, anyhow, async-trait, retry-policies (not resolved)" | resolved: 4 new names on Linux (reqwest-middleware, retry-policies, async-trait, tracing-attributes; anyhow is already in the lock) **and reqwest 0.13.5 beside the workspace's 0.12.28**, a second HTTP stack. The rejection stands, with one more reason | fresh resolve, version-aware diff |
| 11 | xshell "2 (not measured by lockfile)" | 2 measured (xshell, xshell-macros) | fresh resolve |
| 12 | listeners "7, mostly windows-* crates"; licence and maintenance unverified | 7 in an all-target lockfile, but **1 on Linux** (listeners; rustix is present). Licence MIT (the repository's LICENSE file read), not archived, last push 2026-11-23, 4 open issues plus PRs, commits monthly (dependabot merges 2026-08-31 to 2026-10-28) | fresh resolve; GitHub API |
| 13 | tokio-retry last push 2026-06-09 | 2026-11-06 (2026-06-09 is its last release) | GitHub API |
| 14 | §1.5 and §5: a default `openrouter` cargo feature on harness | Not a factual error, but **superseded**: study.md §2.2 / Q4 rules for the crate boundary (item 5), because features unify in any build with lab and the manifest edge stays | study.md |
| 15 | §2.3 `tools/worlds-live` (worlds.py, poller.py, status.log) | `tools/` is **untracked** in the main checkout, so none of §2.3 can be checked against main; kept as read, unverified against git | `git ls-files tools` (empty) |
| 17 | §1.3: "syn 3.0.10 for clap_derive, a second syn major next to the workspace's syn 2" | The workspace lock already holds syn 3.0.9 (through serde_derive 1.0.229) beside 2.0.119, so it is not a new major | read of `Cargo.lock` |
| 18 | §0 and §1.2: 740 native lines of error boilerplate in 94 impls | The count is right for every `impl Display`/`Error`/`From`, but 74 of those lines are impls on types that are not errors (`From<Models> for Roster`, `Display for StopReason`, `AgentFatigue`, `Account`, …). Error types only: **666 lines in 86 impls**. thiserror's saving measured on two files: spikes/RESULTS.md, spike T | brace matching at `ec18ddb`, restricted to types with an `impl Error` |
| 16 | "lab, loadgen and store-client already compile thiserror 2.0.21 through spacetimedb-sdk" | Holds, but indirectly: 2.0.21 comes through prometheus (spacetimedb-metrics) and tungstenite (tokio-tungstenite), both under spacetimedb-sdk; spacetimedb-sdk itself brings 1.0.69 | `cargo tree -i` (reads the lock, builds nothing) |

Held as written (checked): the native impl counts (94 impls, 740 lines; per crate exactly as §0's table, recounted by brace matching at both revisions), the 10 key_safety tests, `safe_default.rs:56`, the 2 hand-written `source()` impls, reqwest in exactly 3 harness files, the 12 cli tests and their names, `backoff_delay` and `LONGEST_BACKOFF` as const, `link.rs:36` and `tests/port.rs:119`, `ConfigError::NotAUrl {}`, `summary.rs`'s fixed temp name and plain `fs::write`, `run-real.sh:544` (jq edit), `:510`, `:78`, the 16 jq call lines, `confirm_day_length` at module `reducers.rs:59`, `proc.rs` 150 non-test lines, `command.rs` 322 non-test lines at `1bda4b6` (341 at `ec18ddb`), every crate's version, release date, licence and MSRV in the registry tables, and the two RustSec advisories (RUSTSEC-2025-0012 backoff, RUSTSEC-2024-0384 instant, read from advisory-db).

Rows are numbered in the order found; 17 and 18 came from the spikes. Still unverified after this review: async-openai's Retry-After handling (doc comment); the fsync behaviour of tempfile and atomic-write-file (read from source; strace still not installed); rust_decimal accepting a sign (docs); thiserror's no-std mode (Group B's, not re-run). thiserror's saving is now measured: spikes/RESULTS.md, spike T.

---


Phase 2 of the libraries-and-decoupling study, Group A, 2026-11-29. Code read in the study worktree (main 1bda4b6 plus the Phase 1 commit). Builds on inventory.md (rows 1–19 and ranks 5, 6, 8, 9–12, 14–16, 18, 19); its figures are not re-derived here unless marked "re-measured".

Everything in this group is native: harness, lab, loadgen, report, exporter, store-client, scripts and the Python dashboard. **No candidate here has to build for wasm32 or be free of I/O.** That is stated once here rather than on every candidate. Two things still bind: the key-safety rule (the key goes only to https://openrouter.ai, it is never echoed, and 10 tests in harness tests/key_safety.rs check this) and the deadline proof (DP-1/DP-8; the const assert at runner/safe_default.rs:56).

## 0. Method

- **Registry data** comes from the crates.io API (latest stable version, its release date, licence, declared rust-version, total and recent downloads) and the GitHub REST API (last push, open issues plus PRs), fetched 2026-11-29. Advisory data comes from the RustSec advisory-db repository.
- **API facts** come from reading each crate's source after "cargo fetch" in a scratch crate (~/.cargo/registry/src/...). Where a fact comes from a doc comment and was not exercised, the text says so.
- **Transitive cost** was measured. Each candidate was resolved alone in its own scratch crate (cargo generate-lockfile --offline), and the crate names were compared against the workspace Cargo.lock. "New crates" are the names the workspace lock does not hold. A second, version-aware diff flags new major versions. Plain patch-version differences are noise from a fresh resolve and are ignored.
- **What is already compiled.** This was checked with "cargo tree --offline -i <crate> -e normal --workspace", which reads the lock and builds nothing:
  - thiserror 2.0.21 and 1.0.69 come in through spacetimedb-sdk, prometheus and tungstenite, so lab, loadgen and store-client already compile them.
  - tracing 0.1.44 and tracing-core come in through hyper-util and reqwest, so they are in harness.
  - log comes in through reqwest and the SDK. zeroize comes in through rustls. anyhow comes in through spacetimedb-lib.
  - tempfile 3.27.0 is a dev-dependency only.
  - tracing-subscriber, clap, procfs, secrecy, backon and atomic-write-file are not in the lock.
- **Spikes** were scratch crates under the session scratchpad (spike-a-errors, spike-a-cli, spike-a-dotenv, spike-a-proc, spike-a-atomic, spike-a-tempfile, spike-a-lock/*, spike-a-fetch). Each had its own CARGO_TARGET_DIR, deleted afterwards. None depends on a workspace crate. strace is not installed, so the fsync behaviour below is read from source, not traced.
- **Error-boilerplate lines were re-measured.** I counted every impl Display, impl Error and impl From block outside bindings by brace matching:

  | Crates | impls | lines |
  |---|---:|---:|
  | All (matches Phase 1) | 109 | 835 |
  | Native: harness | 41 | 251 |
  | Native: lab | 28 | 306 |
  | Native: store-client | 14 | 92 |
  | Native: report | 5 | 38 |
  | Native: exporter | 4 | 47 |
  | Native: loadgen | 2 | 6 |
  | Native total | 94 | 740 |
  | Pure (Group B): world-core | 10 | 55 |
  | Pure (Group B): store-rows | 5 | 40 |

## 1. Ranked deep candidates

Ranked by native non-test LOC at stake. Summary first, details after.

| # | Capability (LOC at stake) | Candidates | Verdict |
|---:|---|---|---|
| 1 | Shell orchestration (1,371 shell lines; review 2026-11-29, was 1,379) | xshell 0.2.7, duct 1.1.2 | **Reject both crates.** Adopt the seam in §2.1: rules move into a Rust subcommand, and process control stays in shell. |
| 2 | Error boilerplate, native part (740 lines in 94 impls) | thiserror 2.0.21 | **Adopt** (spike passed: Display byte-equal, no new source()) |
| 3 | CLI parsing (lab 203 + 150 types, loadgen 137, report bin 124, fatigue-check 29) | clap 4.6.10, lexopt 0.3.2 | **Reject clap** (changes accepted input, error text and duplicate handling). **lexopt is optional**, a marginal gain. |
| 4 | Retry, backoff and poll loops (about 250) | backon 1.6.0, tokio-retry 0.3.2, backoff 0.4.0 | **Reject all three.** The schedule must stay a const fn. |
| 5 | LLM HTTP client (about 230 generic of 750) | async-openai 0.43.0 | **Reject.** It sends the key to any base URL, retries internally, and uses reqwest 0.13. |
| 6 | Process and port lookup (150 Rust + 44 shell) | procfs 0.18.0, listeners 0.6.1 | **Try in a step** (procfs; spike passed) |
| 7 | Atomic file writes (about 135 in 5 copies, plus a 6th in Python) | tempfile 3.27.0, atomic-write-file 0.3.1 | **Adopt one shared helper over tempfile** (spike passed). **Reject atomic-write-file**: it leaks its temp file when the rename fails (spike). |
| 8 | Logging layer (about 100 print sites) | tracing-subscriber 0.3.23 | **Reject for now.** The prints are operator UI and pinned output, not diagnostics. |

Shallow candidates (checked, not ranked): secrecy 0.10.3 is "try, small". dotenvy 0.15.7 is rejected (spike). rust_decimal 1.43.0 is rejected. reqwest-retry 0.9.1 is rejected. See §3.

---

### 1.1 Shell orchestration: xshell / duct (rank 5 in inventory, 1,371 lines; review 2026-11-29, was 1,379)

**What the scripts do.** Re-read; line numbers are in the study worktree.

- **Rules duplicated with Rust, each written twice or more:**
  - DB name: aw-db.sh aw_db_resolve and store-client connect.rs:70–83.
  - Day length:
    - run-real.sh set_day_length_env, :283–295
    - the PROFILE_FILTER jq expression, :255–268, which has the day-length rule a third time at :263 (review 2026-11-29: was :257–271)
    - world-core day_length.rs
  - WORST_CASE_CALL_TICKS = 391. The literal sits inside the jq gate rule at run-real.sh:267 (".gate_at_tick > ($day + 391)"; review 2026-11-29: was :269). Phase 1 did not list this copy. The tunable lives once in cognition constants.rs:285 at ec18ddb (:248 at 9e8ac90) and is repeated here as a literal.
  - USD amounts. The shell has three parsers and one formatter: valid_usd (run-real.sh:271, a regex; review 2026-11-29: was :273), usd_to_micros (:389, six decimals required), usd_micros (run-worlds.sh:104) and fmt_micros (:111). Rust has spend.rs parse_usd_up_to and format_usd.
  - Profile schema: the PROFILE_FILTER jq expression, with 16 jq calls in run-real.sh.
- **Process control:** cargo build or run, setsid, kill -INT of process groups, per-world logs in target/run-worlds-*.log, waiting on PIDs, ss -p lookup, the git build id.
- **Tests:** lab tests/run_worlds.rs (20 tests, 1,073 lines) runs the real scripts against stubbed tools. d1_run_inputs.rs runs the text between the "# BEGIN … / # END …" markers of run-real.sh in a shell. The script text is therefore itself pinned.

**Candidates.**

| | xshell | duct |
|---|---|---|
| Version, release | 0.2.7, 2024-11-16 | 1.1.2, 2026-09-03 |
| Licence | MIT/Apache-2.0 | MIT |
| MSRV | 1.63 | not declared |
| Maintenance | last push 2024-12-23, 19 open, 23M downloads | last push 2026-09-20, 35 open, 46M downloads |
| New crates | 2 (xshell, xshell-macros); measured by a fresh resolve (review 2026-11-29) | **6** on Linux (duct, os_pipe, shared_child, shared_thread, sigchld, signal-hook); measured by a fresh resolve (review 2026-11-29: was "4, not measured") |

Both are command runners (from README and API, not spiked). They make "run cargo, then kill a process group" easier to write in Rust. They do not remove any duplicated rule, because the rules are not in the process-control part.

**Verdict: reject both crates.** The LOC at stake is real, but what is wrong is the duplicated rules, and those need a seam rather than a library (§2.1). Rewriting the launcher in Rust with duct would:
- re-implement about 900 lines of process control that works;
- replace 1,074 lines of script tests;
- put the path every paid run takes through new code.

That is the highest-risk path in Group A, and nothing in the matrix gains from it. Revisit only if run-worlds.sh grows further.

**Decoupling.** A Rust subcommand. Proposal: "lab profile check <run.json>" and "lab profile env <run.json>". It uses a serde struct with deny_unknown_fields for the profile, together with:
- day_length::validate
- parse_usd_up_to
- resolve_database_name
- WORST_CASE_CALL_TICKS

It prints shell assignments (or JSON) that the scripts eval. This removes the third and fourth copies of the day-length rule, the shell copy of 391, all four shell money functions and the jq schema. It is the shell half of inventory items §1.11 (day length as a build input) and §3 (DB-name rule, USD parsing). It touches the cross-composite tie that the artifact lists for DP-4/DP-1: day length feeds the retention window (lab retention.rs:34) and the gate rule. Risk: run_worlds.rs and d1_run_inputs.rs pin script text by marker blocks, so the step must move those tests to the subcommand in the same commit.

---

### 1.2 Error boilerplate: thiserror (native: 740 lines, 94 impls)

- **Crate:** thiserror 2.0.21, released 2026-09-23, MIT OR Apache-2.0, rust-version 1.77 (1.99.1 is fine).
- **Maintenance:** 1.97 billion downloads, 581 million recent; last push 2026-11-23, 33 open issues plus PRs.
- **Transitive cost:** zero new crates. Its 6-crate closure (thiserror, thiserror-impl, syn, quote, proc-macro2, unicode-ident) is all in the workspace lock already. lab, loadgen and store-client already compile thiserror 2.0.21 through spacetimedb-sdk. harness, report and exporter would compile thiserror and thiserror-impl for the first time.
- **Determinism:** a derive macro that generates the same Display and Error impls by hand-equivalent code. No runtime state.

**Spike (spike-a-errors).** I reproduced ConfigError (harness config.rs) and a cut of LabError (lab app/error.rs) in two forms, hand-written as today and derived. The cut covers five kinds of arm:
- a struct variant whose message names a constant;
- a transparent wrapper arm;
- an arm using escape_debug on a path;
- the two-arm DayLength match (a nested pattern on the inner error, written as #[error("{}", day_text(.0))] with a helper fn);
- a prefixed wrapper arm.

Results:
- All 7 Display strings were **byte-equal**.
- source() returned None in both forms for every arm, including #[error(transparent)] with #[from]. Transparent forwards the inner error's source, which is None here.
- So the derive adds no error chain that a "{e}: {source}" printer could repeat.
- Caveat, read from the thiserror docs, not spiked: a non-transparent variant with #[from] or a field named "source" does gain a source(). Only 2 hand-written source() impls exist today (exporter batch.rs:68, report lib.rs:88), so a migration should use transparent or plain fields to keep that.

**Size.** Extrapolated from one file, not measured across all 94 impls. In lab app/error.rs, about 116 of 205 lines are impl blocks: Display about 65, Error 1, and 10 From impls at 5 lines each. They become about 22 attribute lines plus a 10-line helper, which saves about 85 lines (about 70%). Across 740 lines that suggests 370–520 lines removed. The enum definitions and doc comments stay.

**What a migration must keep:**
- The "never echoes the value" errors stay as they are. ConfigError::NotAUrl {} carries no field on purpose. scrub() in openrouter.rs still runs before an error leaves the module; thiserror only formats what is in the variant. Tests a_bad_url_error_never_echoes_the_url and key_safety.rs are the guard.
- Exit-code mapping and the "lab: " prefixes are in main and modes, not in Display, so they are unaffected.

**Golden and persona risk:** none. No error text is in a prompt or a hash. Some error texts are pinned by tests (lab format_errors.rs, cli.rs refused(...)). Byte-equal output keeps those tests passing, and a failing pin is the migration's check.

**Verdict: adopt**, crate by crate, starting with lab (306 lines) and harness (251). Pure crates are Group B's call: thiserror 2 has a no-std mode (from its docs, not spiked here), and world-core with store-rows hold 15 impls and 95 lines.

**Decoupling:** none needed. It is a leaf derive. It does not touch an inversion or a cross-composite assert.

---

### 1.3 CLI argument parsing: clap / lexopt (about 815 lines, 805 test lines)

| | clap 4.6.10 | lexopt 0.3.2 |
|---|---|---|
| Released | 2026-11-24 | 2026-02-28 |
| Licence | MIT/Apache-2.0 | MIT |
| MSRV | 1.85 | not declared |
| Downloads | 1.4 billion | 16 million |
| Last push | 2026-11-26 | 2026-02-28 |
| Open issues plus PRs | 454 | 3 |
| New crates (measured) | 13: anstream, anstyle ×4, clap, clap_builder, clap_derive, clap_lex, colorchoice, is_terminal_polyfill, once_cell_polyfill, utf8parse. The fresh resolve also pulled syn 3.0.10 for clap_derive, a second syn major next to the workspace's syn 2, though this may be resolver noise; not checked further. | 1 (lexopt), no dependencies |

**Spike (spike-a-cli).** Three parsers for the same three flags (--agents u32, --seed u64, --mock), run over 11 inputs:
- today's hand-written loop with lab's number();
- lexopt with the same number();
- clap derive with defaults.

| Input | Today | lexopt | clap |
|---|---|---|---|
| --agents +5 | refused ("expects a whole number") | refused | **accepted as 5** |
| --agents=5 | refused (unexpected argument) | **accepted** | **accepted** |
| --seed -1 | "expects a whole number" | same | "unexpected argument '-1'" |
| --agents 5 --agents 7 | last wins (7) | last wins | **error: cannot be used multiple times** |
| --mock --mock | ok | ok | **error** |
| --agents "" / Arabic-Indic digit | refused | refused | refused, other wording |
| --agents (no value) | "--agents needs a value" | "missing argument for option '--agents'" | clap wording, exit 2 |
| --help | lab sets help=true | caller handles it | clap prints its own help, exit 0 |

**Reading of the spike.**
- clap changes what is accepted ("+5") and what is refused (repeats). It replaces every error string.
- Its help text would replace USAGE (cli.rs, about 90 lines of owner-ruled wording, such as the --max-usd resume bounds), or be overridden wholesale.
- The tests that pin this:
  - cli.rs has 12 tests, some on refusal text (bad_values_are_refused, max_usd_help_states_the_resume_bounds).
  - run_worlds.rs and dry_run.rs check exit code 2 and message content.
- The cross-flag refusals are domain logic and stay hand-written in any case, about 110 of lab's 203 parsing lines. Examples: --resume needs --store; --retain-days needs --export; --tick-ms below TICK_MILLIS breaks the deadline proof; --agents above ECONOMY_AGENTS; --tick-ms within 1..=PAUSED_TICK_MS with --store.
- lexopt keeps every behaviour that matters. It removes only the value() helper, about 5 lines per binary, and adds "--flag=value" and OsString handling. That is a marginal gain for a new dependency.

**Verdict.**
- **Reject clap** for lab and loadgen. Accepting "+5" and refusing repeats are input-validation changes on the path a paid run takes, for about 90 lines saved.
- **lexopt is optional.** Take it only if a binary needs "--flag=value".
- The real duplication is the four number() and value() helpers: lab cli.rs (ASCII digits only), loadgen args.rs (plain parse, so it accepts "+5" today), console command.rs and fatigue-check. Recommend **one shared hand-written helper**. The loadgen difference is an existing inconsistency, recorded here and not fixed.
- The console command parser (command.rs, 322 lines) parses lines typed at the lab console with their own grammar and wording. clap's no_binary_name mode could parse them, but with clap's messages. Keep it hand-written.
- The report bin's 124 lines are seven near-identical match arms. A local helper (run a reading, print it as JSON, map to an exit code) removes about 50 lines without a crate.

**Decoupling.** cli.rs imports the following, and those imports are the cross-composite ties of the deadline proof (DP-1/DP-8) and the coin bound (DP-4):
- harness::spend: parse_usd, format_usd, KEY_MAX_USD_CEILING_MICROS
- cognition TICK_MILLIS
- store_client PAUSED_TICK_MS
- world_core ECONOMY_AGENTS
- lab retention MIN_RETAIN_DAYS

The seam to keep is that **refusal rules read the constants and are not copied into a parser declaration**. §2.1's profile subcommand would reuse the same functions.

---

### 1.4 Retry, backoff and poll loops: backon / tokio-retry / backoff (about 250 lines)

| | backon | tokio-retry | backoff |
|---|---|---|---|
| Version, release | 1.6.0, 2025-10-18 | 0.3.2, 2026-06-09 | 0.4.0, 2021-12-14 |
| Licence | Apache-2.0 | MIT | MIT/Apache-2.0 |
| MSRV | 1.85 | 1.85 | none declared |
| Maintenance | last push 2026-11-12, 22 open, 125M downloads | last push 2026-11-06 (review 2026-11-29: was 2026-06-09, its release date) | last push 2024-02-05; **RUSTSEC-2025-0012, unmaintained** (the advisory recommends backon); its "instant" dependency has **RUSTSEC-2024-0384**, also unmaintained |
| New crates (measured) | 1 (backon; fastrand is present) | 1, but pulls **rand 0.10** next to the workspace's pinned 0.9 line (version-aware diff) | 2 (backoff, instant) |

**API fit (from source):**
- backon's ExponentialBuilder defaults are 1 s minimum, factor 2.0 as an **f32**, 60 s maximum, 3 attempts and no jitter. Jitter comes from fastrand, seeded at random unless with_jitter_seed is called. The builder methods are const fn, but the delay sequence is produced by Iterator::next at run time, with Duration::mul_f32 (backoff/exponential.rs:234, :257). Sleep is injectable (.sleep(Sleeper)), and .when, .notify and .adjust exist (retry.rs:150–329).
- tokio-retry's ExponentialBackoff::from_millis(b) yields b^n milliseconds times a factor (strategy.rs:19–61). That is a power series, not "1 s doubling". Its sleep is not injectable.

**What decides it.**
- harness retry.rs computes the schedule in const context: "pub const fn backoff_delay" and "pub const LONGEST_BACKOFF = backoff_delay(MAX_TRANSIENT_ATTEMPTS - 2)". That feeds MAX_CHECK_GAP_TICKS, which feeds the const assert at runner/safe_default.rs:56 (DP-1/DP-8 in the artifact's table, confirmed in inventory §4a).
- No library schedule can be evaluated in a const item. A replacement would move the deadline proof from compile time to a runtime test. That is a downgrade of a guarantee the owner relies on.
- after_failure() is also called from Runner::call_model, which acts between attempts. backon's .notify covers part of that; the runner's loop stays.
- The policy itself is domain: which statuses are transient, "Decode is fatal but charged", "Refused is free", and dormant with no model switch.
- store-client's RECONNECT_BACKOFF_SECS = [1,2,4,8,16] (link.rs:36) is a const array that a test sums (store-client tests/port.rs:119).
- The poll loops are each under 15 lines: store-client wait.rs wait_until, store-client prune.rs:99, loadgen finish.rs:54 and store-client feed.rs:369 (review 2026-11-29: was feed.rs:391).

**Verdict: reject all three.**
- backoff is unmaintained.
- tokio-retry has the wrong curve and a second rand major.
- backon is the best of them but cannot replace a const schedule.
- What is worth doing by hand: make link.rs's array a const derived from retry::backoff_delay, or document why they differ (16 s against 60 s caps), and share one wait_until.

**Decoupling.** None from a crate. The schedule's link to the deadline proof is a cross-composite tie (safe_default.rs:56). WORST_CASE_CALL_TICKS = 391 is a literal in cognition constants.rs (:285 at ec18ddb), so cognition cannot see harness's backoff. ~~Any change to MAX_TRANSIENT_ATTEMPTS must be checked by hand against 391.~~ (Review 2026-11-29: false. harness model.rs:371 `worst_case_call_ticks_matches_retry_policy` already asserts the tie at test time; study.md §2.3.)

---

### 1.5 LLM HTTP client: async-openai (about 230 generic lines)

- **Crate:** async-openai 0.43.0, released 2026-11-01, MIT, rust-version 1.75.
- **Maintenance:** 11.5M downloads, last push 2026-11-17, 26 open issues plus PRs, 127 versions (fast API churn).
- **Transitive cost (measured):** 24 new crate names, including aws-lc-rs and aws-lc-sys (a C build with cmake) and jni. The version-aware diff also shows **reqwest 0.13.5**, beside the workspace's 0.12.28, and hyper 1.13.

**API fit (from source):**
- config.rs:186–216. OpenAIConfig::headers() inserts "Authorization: Bearer <key>" unconditionally, for whatever api_base it was given (url() is format!("{}{}", api_base, path)). This **bypasses config::sends_key_to**, the one-origin allowlist that key_safety.rs (10 tests) pins.
- executor.rs:143–148. The default executor wraps every request in OpenAIRetryLayer. Per middleware/mod.rs:86–92, that layer uses exponential backoff on 429, 5xx and connection errors, and honours Retry-After (doc comment, not exercised). This **doubles** harness's retry, breaks the "dormant after 6" count, and lengthens the worst case that the deadline proof bounds.
- client.rs:151. with_http_client takes a reqwest 0.13 Client, so our no-redirect 0.12 client (openrouter.rs build_client) cannot be passed without moving the workspace to 0.13.
- OpenRouter-only body fields (provider.order, allow_fallbacks, data_collection: "deny", usage.include, reasoning.enabled) and the response fields cost and cached tokens are not part of the OpenAI types. They would need the "byot" (bring your own types) feature, which leaves request_body() hand-written anyway.

**Verdict: reject.** It breaks the key rule and the retry and deadline accounting, and it adds a second HTTP stack. The 230 generic lines are a thin layer over reqwest that encodes owner rulings: data_collection deny, no redirects, scrubbed errors.

**Decoupling.** This is the seam that matters in this area. reqwest is used in exactly three harness files: openrouter.rs, model.rs and config.rs. The runner, port, spend, gate, dream, owner and bench modules import only the transport-neutral types Completion, CallError and Refusal, plus REQUEST_TIMEOUT, from openrouter.rs. (Review 2026-11-29: this feature route is superseded by study.md §2.2 / Q4, which rules for the crate boundary of item 5.) Moving those types into a neutral module (model or port) and putting the three reqwest files behind a default "openrouter" cargo feature (or into a small crate) lets store-client depend on harness with default-features = false. The SpacetimeDB adapter then no longer compiles reqwest or the OpenRouter client.

This fixes the network half of **inventory inversion #1** without waiting for Group B's move of view, ledger_delta and the port traits into a pure crate. It also fixes #3's dev-dependency cost for loadgen. REQUEST_TIMEOUT feeds MAX_CHECK_GAP_TICKS (safe_default.rs:56), so it must move with the neutral types and stay const.

---

### 1.6 Process and port lookup: procfs / listeners (150 Rust + 44 shell)

| | procfs | listeners |
|---|---|---|
| Version, release | 0.18.0, 2025-08-30 | 0.6.1, 2026-08-02 |
| Licence | MIT/Apache-2.0 | MIT |
| MSRV | 1.70 | none declared |
| Downloads | 102M | 1M |
| Last push | 2026-06-26 | 2026-11-23 |
| Open issues plus PRs | 45 | 4 |
| New crates (measured) | 2 (procfs, procfs-core); rustix and bitflags are present. With default features it also pulls flate2 and friends; turn them off. | 7 in an all-target lockfile, mostly windows-* crates; **1 on Linux** (review 2026-11-29, fresh resolve). Licence MIT (LICENSE file read), not archived |

**Spike (spike-a-proc).** The spike bound a TcpListener on 127.0.0.1:0 and found it by port with each crate.
- **listeners** returned the right PID, name and path in 9.7 ms. It has no RSS.
- **procfs**, with default features off, found the right PID through net::tcp()/tcp6() and FDTarget::Socket, and read VmRSS and VmHWM from status(), in 5.3 ms.
- Both ran on Linux, as loadgen already does. procfs exists only on Linux, which proc.rs already assumes.

**Verdict: try in a step (procfs).**
- It replaces listening_inodes, status_kb and the /proc walk in loadgen proc.rs, about 120 of 150 lines plus 4 inline tests. The RssSampler thread stays.
- stop-server.sh's "ss -p" lookup could call a tiny loadgen subcommand instead, so one answer serves both. That is optional, because the script also checks the process name before it kills.
- Low stakes: tooling only, no composite.

**Decoupling:** none. It is a leaf in loadgen.

---

### 1.7 Atomic file writes: tempfile / atomic-write-file (about 135 lines in 5 copies, plus a 6th in Python)

**Finding first: the five Rust copies give three different durability levels.** Re-read at the lines below.

| Copy | create_new and unique name | fsync file | fsync dir | removes temp on failure |
|---|---|---|---|---|
| harness persist.rs:116–139 (minds, meter, certificates) | yes ("<name>.<pid>.<n>.tmp", no leading dot; review 2026-11-29)  | yes | **yes** | yes |
| report fsio.rs:14 | yes | yes | no | yes |
| exporter batch.rs:124 write_parquet / schema.rs:272 write_manifest | yes (unique_tmp, batch.rs:97) | yes | no | yes |
| lab app/summary.rs:111–113 run-summary.json | **no**: fixed name ".run-summary.json.tmp", plain fs::write | **no** | no | **no** |
| tools/worlds-live poller.py:113 state.json (Python) | no: fixed name | no | no | no |

The summary.rs writer is the weakest of the five. A crash after rename can leave an empty or partial run-summary.json, which run-real.sh later edits with jq (run-real.sh:544).

| | tempfile | atomic-write-file |
|---|---|---|
| Version, release | 3.27.0, 2026-03-11 | 0.3.1, 2026-08-11 |
| Licence | MIT/Apache-2.0 | BSD-3-Clause |
| MSRV | 1.63 | 1.85 |
| Downloads | 1.05 billion | 6.6M |
| Last push | 2026-11-27 | 2026-08-11 |
| Open issues plus PRs | 12 | 1; 37 stars |
| New crates (measured) | **0**: already in the workspace lock as a dev-dependency | 2 (atomic-write-file, nix 0.31), and **rand 0.10**, a second rand major |

**API fit (from source):**
- atomic-write-file's commit() calls sync_all on the file, then renameat, then fsync on the directory (lib.rs:611–617; imp/unix/mod.rs:184–186). That matches persist.rs exactly. Its temp name is ".<name>.<random>", with no .tmp suffix. O_TMPFILE is only behind a non-default "unnamed-tmpfile" feature.
- tempfile's persist() is a bare rename (file/imp/unix.rs:94–97). It syncs nothing, so the caller adds as_file().sync_all() before and a directory fsync after.

**Spikes.**
- **spike-a-atomic: atomic-write-file leaks its temp file when the commit fails.** With the target path an existing directory (the case exporter's test a_failing_export_leaves_no_manifest_and_no_tmp builds), commit() returned IsADirectory and ".isdir.6nG4xG" stayed in the directory. _commit sets finalized = true before the rename, so Drop does not discard. The existing test filters on ".tmp" and would not notice: the leak would pass the test silently.
- The normal path behaved as documented: the named temp file was visible during the write, there was one file after commit, and a drop without commit left the old content.
- **spike-a-tempfile:** a 9-line write_atomic over tempfile::Builder with prefix ".<name>.", suffix ".tmp", sync_all, persist and a directory fsync. After a successful write only the target remained. With a directory as the target it returned IsADirectory and **left no temp file**: PersistError hands back the NamedTempFile, which is removed on drop.
- Readers are safe from mid-write names. Every production read_dir matches strict names: day-<n> directories (report run.rs:54/71, load.rs:310, readings), and <id>.json that must round-trip through u32 (persist.rs:216). A random-suffixed temp name is skipped by all of them.

**Verdict: adopt one shared helper, written over tempfile.** It has persist.rs's semantics: unique name, file fsync, rename, directory fsync, temp removed on failure. It replaces all five Rust copies, about 135 lines down to about 15, and fixes summary.rs. **Reject atomic-write-file** because of the failure leak and the second rand major. exporter batch.rs:279 pins the ".<name>.<pid>.<n>.tmp" form; with tempfile the form becomes ".<name>.<random>.tmp", so that test is rewritten to check the prefix and suffix. The Python copy should use os.replace after f.flush() and os.fsync(). It already uses os.replace, so it needs about 2 lines.

**Decoupling.** No native crate sits under all of harness, report, exporter and lab. exporter is under report and lab, but not under harness. Either add a small std-plus-tempfile crate (for example "fsio", about 30 lines), or accept two copies (harness, exporter) with report and lab using exporter's. Recommend the tiny crate. It is also the natural home for the hand-written export lock in lab export.rs (acquire). This does not fix **inventory #10** (persist.rs owns lab's shock-samples and budget-skips files), but it removes one reason harness's persist module is imported widely.

---

### 1.8 Logging layer: tracing + tracing-subscriber (about 100 print sites)

- **Crate:** tracing-subscriber 0.3.23, released 2026-03-13, MIT, rust-version 1.65.
- **Maintenance:** 790M downloads; the tokio-rs/tracing repository was last pushed 2026-11-12 and has 926 open issues plus PRs.
- **Transitive cost (measured):**
  - default-features off with fmt and std: 4 new crates (tracing-subscriber, sharded-slab, thread_local, tracing-attributes).
  - with env-filter: 8 new crates (adds matchers, nu-ansi-term, tracing-log, valuable).
  - tracing 0.1.44 itself is already in harness's tree through hyper-util.

**Classification of the prints.** Re-read lab modes/openrouter.rs (30 sites) and modes/mod.rs (19).
- Nearly all are **operator output**:
  - pre-flight and certification progress ("pre-flight (no paid call)...", "dry run: no paid call was made");
  - console status lines;
  - "lab: <error>" refusals on stderr.
- They are contracts:
  - dry_run.rs asserts that stdout contains "dry run" and never the key;
  - run-real.sh:510 tells the operator "the reason is the lab: line above (stderr)";
  - run-worlds.sh merges each world's stdout and stderr into target/run-worlds-<db>.log;
  - report's bin prints the path it wrote, or one JSON object, on stdout.
- harness, the runtime, does not print at all (1 site, in loops.rs; plus 3 in the operator binary src/bin/fatigue-check.rs, review 2026-11-29). Its events go to the telemetry tables (DP-8), which is the project's observability layer.

**Secrets.** A global subscriber would also surface hyper, h2 and reqwest events. Those carry URLs (whose userinfo could hold a secret) and header debug output at trace level. Any adoption needs a filter that allows only our crates by default, and a key_safety test that runs with the subscriber on.

**Verdict: reject for now.**
- Turning operator lines into tracing events changes their format (timestamps, levels) for no reader that wants it, and puts pinned output at risk.
- The real gaps are that the per-world logs have no timestamps and that there is no diagnostic channel for harness. Both are small and can be fixed without a subscriber (a timestamp prefix in run-worlds.sh's redirect).
- Revisit when a diagnostic need appears. If adopted, use the 4-crate fmt-only build, scoped to our crates.

**Decoupling:** none.

## 2. Rules that should live once (no crate replaces them)

### 2.1 Shell copies of Rust rules

See §1.1 for the subcommand seam. The copies, with locations:

| Rule | Rust (the one copy to keep) | Shell copies |
|---|---|---|
| DB name | store-client connect.rs:70–83 | aw-db.sh:16–24 |
| Day length (multiple of 24, 1,200–14,400) | world-core day_length.rs | run-real.sh:283–295 set_day_length_env, and run-real.sh:263 in PROFILE_FILTER |
| WORST_CASE_CALL_TICKS = 391 | cognition constants.rs:285 (ec18ddb) | run-real.sh:267 (jq gate rule), **not in Phase 1's list** |
| USD parse | spend.rs parse_usd_up_to (82–116), settings.rs parse_price_per_token (126–158) | run-real.sh valid_usd :271, usd_to_micros :389; run-worlds.sh usd_micros :104 |
| USD format | spend.rs format_usd :119 | run-worlds.sh fmt_micros :111; also report render.rs cost_usd and lab console render.rs cost_text |
| Profile schema | none in Rust; it exists only as jq | run-real.sh:255–268 |

### 2.2 Money parsing (86 Rust lines plus shell)

rust_decimal 1.43.0 (MIT, rust-version 1.67.1, 185M downloads) was considered and **rejected**. From its docs, not spiked: Decimal::from_str accepts a sign, and the scale is up to 28 digits, so every refusal rule (no sign, at most 6 or 12 decimals, no zero, the ceiling) stays hand-written. It adds a dependency to save the about 10 lines of digit splitting.

The two Rust parsers share the same shape (split on ".", digits only, pad, checked multiply-and-add) at scales 10^6 and 10^12. Recommend one hand-written parse_fixed(s, scale_digits) in harness, with each caller keeping its own refusals. That is about 25 lines saved. Integer micro-dollars stay, as economic integrity requires.

### 2.3 Python dashboard (tools/worlds-live, read only in the main checkout)

(Review 2026-11-29: `tools/` is untracked, so nothing in this section can be checked against main; it stays as read, unverified against git. A fix to it cannot fold into a step on main.)

- worlds.py:16–18 hard-codes RUN_TICKS = 3660, DAY_TICKS = 1200 and CAP_MICROS = 250_000, and WORLDS (:6) lists the databases and seeds. Every one of these is a field of the run profiles (bench/runs/<dir>/run.json: stop_at_tick, ticks_per_game_day, run_max_usd, db_prefix, seed). The store does not expose the day length as data: confirm_day_length is a reducer (module reducers.rs:59).
- **Seam:** the dashboard reads the profiles of the runs it watches (stdlib json), instead of copying them. With §2.1, "lab profile env --json" is its source too.
- **status.log is 25.7 MB, 104,766 lines, with no rotation.** poller.py:406 appends with open(..., "a"). Python's stdlib logging.handlers.RotatingFileHandler (or a size check before the append) fits the brief's stdlib-only rule.
- state.json (poller.py:113) is written with a fixed temp name and os.replace, without fsync (§1.7).
- A Rust rewrite was not considered further. The dashboard was built under a stdlib-only, no-build rule while paid worlds ran, and it holds 886 lines of display logic that no crate supplies.

## 3. Shallow candidates

| Crate | Facts | What it would replace | Verdict |
|---|---|---|---|
| secrecy 0.10.3 | 2024-10-09; Apache-2.0/MIT; rust-version 1.60; 217M downloads; repository last pushed 2026-11-16; 1 new crate (zeroize is already in the tree through rustls, although the fresh resolve picked a newer zeroize patch) | The api_key: String fields; 25 mentions in harness src. Debug prints "SecretBox<str>([REDACTED])" (lib.rs:141–143, read). model.rs's hand-written Debug stays, because it also strips userinfo from the base URL. | **Try, small.** The gain is at the type level: a future derive(Debug) on a struct holding the key cannot leak it, and expose_secret() marks the 3 places it is sent. About 0 lines saved. Decoupling: none. |
| dotenvy 0.15.7 | 2023-03-22 (no release in 3.7 years); MIT; rust-version 1.56.1; 229M downloads; repository last pushed 2026-08-18, 50 open | harness dotenv.rs (81 lines plus 85 test lines) | **Reject (spike-a-dotenv).** I ran the 8 fixture lines from dotenv.rs's tests, plus 5 more, through from_read_iter on an in-memory string (never a real .env). The 8 fixture values agreed. But dotenvy **expands environment variables**, in both the bare dollar form and the braced dollar form, from the process environment in unquoted and double-quoted values ("ab" + "$X" became "ab/h"). It processes escapes in double quotes ("x\ny" became a newline). It returns **errors** for lines ours skips ("no equals sign", "=novalue"). It did not change the process environment. A secret containing "$" would be silently altered. Ours is 81 lines and correct for its documented syntax. |
| reqwest-retry 0.9.1 | 2026-02-05; MIT/Apache-2.0; resolved (review 2026-11-29): 4 new names on Linux (reqwest-middleware, retry-policies, async-trait, tracing-attributes; anyhow is present) and **reqwest 0.13.5 beside the workspace's 0.12.28** | Retry around the reqwest client | **Reject.** It has the same const-schedule problem as §1.4, and it wraps the client below harness's retry. It would also bring a second reqwest major (review 2026-11-29). |
| rust_decimal 1.43.0 | §2.2 | the money parsers | **Reject** |

## 4. What stays hand-written, and why

- **The retry policy** (retry.rs): the const schedule feeds the deadline assert (safe_default.rs:56). The status classes and "dormant, never switch model" are owner rulings.
- **The OpenRouter request body and key gate** (openrouter.rs request_body, authorize, scrub; config.rs sends_key_to): these are owner rulings (data_collection deny of 2026-11-16, no redirects, a one-origin key allowlist), pinned by key_safety.rs.
- **The spend meter** (spend.rs, 431 lines): reservation semantics come from owner rulings. No generic budget-semaphore crate is known to me that reserves the worst case and trips permanently (unverified; not searched further, since its semantics are domain).
- **CLI refusal rules and USAGE text:** about 110 lines of cross-flag checks tied to constants from four crates. The USAGE wording carries owner-facing rules.
- **The .env parser:** §3.
- **The console command parser:** §1.3.
- **The operator output of lab and report:** §1.8. It is a contract with the scripts and tests.
- **Shell process control:** §1.1.

## 5. Decoupling summary for this area

| Change | Seam | Inventory inversion or artifact assert touched |
|---|---|---|
| (Superseded by study.md Q4: crate boundary, item 5; review 2026-11-29) Put the reqwest files of harness behind a default feature or crate; move Completion, CallError, Refusal and REQUEST_TIMEOUT to a neutral module | cargo feature or crate boundary | Inversion #1 (store-client pulls in reqwest and OpenRouter), #3 (loadgen's dev-dependency on harness); REQUEST_TIMEOUT feeds safe_default.rs:56 (DP-1/DP-8) and must stay const |
| A "lab profile check/env" subcommand that the scripts eval | process boundary (Rust prints, shell evals) | §1.11 (day length as a build input, its second and third copies), §3 (DB-name and USD duplication), the 391 literal in jq; the DP-4/DP-1 retention and gate tie |
| A shared write_atomic over tempfile in a small std crate | crate boundary | Not an inversion; reduces the use of harness persist; #10 stays |
| One shared numeric-flag helper | module | Removes the lab and loadgen inconsistency over "+5" |
| Derive RECONNECT_BACKOFF_SECS from backoff_delay, or document the difference; a test that ties WORST_CASE_CALL_TICKS = 391 to MAX_TRANSIENT_ATTEMPTS and REQUEST_TIMEOUT already exists (model.rs:371; review 2026-11-29) | moved constant, test | Deadline proof (DP-1/DP-8) |
| The dashboard reads the run profiles instead of copying them | data file | World constants copied outside the K rule (inventory §3, last row) |

## 6. Unverified or estimated claims

- thiserror's line savings (370–520) are extrapolated from one file. (Review 2026-11-29: measured, spikes/RESULTS.md spike T.) Its no-std mode and its "#[from] adds source()" behaviour come from its docs, not from a spike.
- ~~The xshell and duct dependency counts come from crates.io dependency lists, not from a lockfile resolve.~~ Resolved in the 2026-11-29 review (2 and 6).
- The async-openai retry layer's statuses and Retry-After handling come from its module doc. The unconditional bearer header is read from code.
- The fsync behaviour of atomic-write-file and tempfile is read from source (strace is not installed). The temp-file leak on a failed commit was observed.
- rust_decimal accepting a sign comes from its docs, not a spike.
- The syn 3.0.10 under clap_derive comes from a fresh resolve and was not checked further.
