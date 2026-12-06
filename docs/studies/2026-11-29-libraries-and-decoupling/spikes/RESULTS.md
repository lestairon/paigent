# Spike results (2026-11-29)

Each spike ran in the scratch worktree `spk-wt` (`git worktree add --detach` of main `ec18ddb`/`3780c93`) with one shared `CARGO_TARGET_DIR`, both under the session scratchpad; nothing was built in the main checkout. Toolchain `rust-toolchain.toml`: channel 1.99.1, target wasm32-unknown-unknown (`cargo 1.99.1 (5f94df478 2026-08-27)`). No paid run was live (`backlog-check --summary`). No network call beyond crates.io and the GitHub API; `run-real.sh` was never run, `.env` never read.

## Spike R: fresh resolves (closes study §4 "still unverified in [A]")

One scratch crate per candidate (`[dependencies] <crate> = "*"`, empty `[workspace]`), `cargo generate-lockfile`, then `cargo tree -e normal --target x86_64-unknown-linux-gnu`; names compared with the workspace `Cargo.lock`, and a version-aware diff for new majors.

| Crate | Resolved | Packages in lock (all targets) | New names on Linux | New majors | Before (area-a) |
|---|---|---:|---|---|---|
| reqwest-retry | 0.9.1 | 111 | 5: reqwest-retry, reqwest-middleware, retry-policies, async-trait, tracing-attributes (anyhow is present) | **reqwest 0.13.5** beside 0.12.28 | "from crates.io deps, not resolved" |
| xshell | 0.2.7 | 2 | 2: xshell, xshell-macros | none | 2, not measured |
| duct | 1.1.2 | 11 | **6**: duct, os_pipe, shared_child, shared_thread, sigchld, signal-hook | none | 4, not measured |
| listeners | 0.6.1 | 26 | **1**: listeners (rustix present; the rest are macOS/BSD/Windows-only) | none | 7, mostly windows-* |

listeners: licence MIT (the repository's LICENSE file read through the GitHub API), not archived, last push 2026-11-23, 4 open issues plus PRs, merges roughly monthly from 2026-08-31 to 2026-10-28.

**Effect on verdicts:** none change. reqwest-retry gains a reason to reject (a second HTTP stack, like async-openai). xshell and duct stay rejected for the seam reason (rules, not process control, are what is duplicated). procfs stays the parked choice over listeners: listeners is now known to cost 1 crate on Linux, but it has no RSS and loadgen needs RSS.

Also from this review: the workspace lock already holds **syn 3.0.9** (through serde_derive 1.0.229) beside syn 2.0.119, so area-a's "syn 3.0.10 under clap_derive, a second syn major" is not a new major. obake's repository moved to `cofibrant/obake` (GitHub API, redirect followed): not archived, last push 2025-02-26, 4 open; that closes study §4's "obake maintenance unverified".

## Spike P: item 5 (world-ports) on wasm32

Sources: `spikes/ports-min/` (whole) and `spikes/ports-real/` (`Cargo.toml`, `lib.rs`, and `make.sh`, which copies the product ranges out of a checkout; the copied files are not committed).

1. **ports-min**: `#![no_std]` + `alloc`, one trait with two return-position `impl Future<Output = …> + Send` methods over `core::future`, an implementation returning `core::future::ready` and an `async` block, a generic `async fn` over the trait, and one `#[serde(deny_unknown_fields)]` struct. `cargo build --target wasm32-unknown-unknown`: **builds** (0.95 s after serde). One fix on the way: `no_std` needs serde's `alloc` feature for `String`.
2. **ports-real**: the code item 5 would move, copied unchanged from main `ec18ddb`: `port.rs:1–299` (`PortError`, `WorldPort` and its `Arc` impl, `BudgetSource`, `CallPurpose`, `CallOutcome`, `LlmCallRecord`, `REJECTED_EXCERPT_CHARS`) without its 4 `crate::` imports (`:24–27`), `port.rs:439–472` (`ReviewItem`, `RecordSink` and its `Arc` impl), `view.rs:1–278` (everything above its tests), the whole `ledger_delta.rs`, and `supervisor.rs:38–76` (`DriverInput`, `TickDriver` and its `Arc` impl), with path dependencies on world-core and cognition and serde only. **Builds for wasm32-unknown-unknown and natively**, one warning (the `char_count` import, used only by `CallHead`, which stays). `cargo tree -e normal`: no tokio, no reqwest, no harness; only world-core, cognition, serde, serde_json, sha2, rand 0.9.2, rand_chacha 0.9.0 and their leaves. No `HashMap`, `HashSet`, `std::time`, `std::fs` or `std::io` in the moved files.

**What has to change for the move** (the list of things the copy had to leave out):
- the 4 imports `gate::is_refusal`, `openrouter::{CallError, Completion, Refusal}`, `retry::RetryError`, `spend::{SPEND_REFUSAL, UNPRICED_REFUSAL}` stay in harness with `rejected_excerpt` (`port.rs:307`, private, uses `Completion`), `error_class`, `retry_error_class` and `CallHead` (`port.rs:300–438`). The study's list of what stays named only the last three; `rejected_excerpt` (present at `9e8ac90:300` too) also stays;
- `view.rs`'s `use crate::port::…` becomes the new crate's path; its tests (`view.rs:279–575`) use `crate::sim::SimWorld`, so they stay in harness or wait for the parked `world-sim` crate;
- `supervisor.rs` keeps `tokio::task::JoinSet` and the `Supervisor`; only the two items above move;
- the `Arc<T>` blanket impls move with their traits (orphan rule: they must live with the trait);
- `REJECTED_EXCERPT_CHARS` (`port.rs:299`, the copy included it) should stay in harness: its only user, `rejected_excerpt`, stays there, and a constant in the new pure crate would fall under "every tunable lives once" (pure-crates.md). `MAX_SAMPLES_HELD` is the only other `const` in the moved ranges (added after review, same day).

**Moved lines at `ec18ddb`:** 329 (port) + 278 (view) + 48 (ledger_delta) + 39 (supervisor) = **694**, up from the study's about 660 at `9e8ac90`: agent-world:S55 added 28 lines to `port.rs` and 93 to `view.rs` (`view.rs` is 575 lines now; `MAX_SAMPLES_HELD` moved from `:204` to `:213`; `view.rs` now also imports `world_core::home_view::Viewer`). Counted from the compiled copy, so brace-matched by construction.

**Verdict change:** item 5's "Spike first" is done and **passes**: RPITIT `+ Send` traits over `core::future`/`std::future` build for wasm32 on 1.99.1 with no runtime crate, in the real shape. Q1 (owner, yes) and this spike clear item 5 to plan.

## Spike E: item 6 (`lab profile env`) against today's `profile_loading` block

Sources: `spikes/profile-env/` (`src/main.rs`, `Cargo.toml`, and `drive/`: the two bash drivers, the 47 mutants, the per-row results). The spike is a small binary with path dependencies on world-core (`day_length::is_valid_day_ticks`, `DEFAULT_DAY_TICKS`, `DAY_TICKS_ENV`), cognition (`WORST_CASE_CALL_TICKS`) and harness (`spend::parse_usd`, `parse_usd_up_to`, `KEY_MAX_USD_CEILING_MICROS`). It reads the profile into a `deny_unknown_fields` serde struct and prints the assignments `load_profile` sets (`STATE_DIR` … `RUN_MAX_USD_SOURCE`, `KEY_MAX_FLAG=(…)`, then `AW_TICKS_PER_GAME_DAY=…; export` or `unset`), with the same two stderr lines. It built in 8.8 s from an empty target dir (harness and reqwest included).

The comparison reuses `d1_run_inputs.rs`'s approach: the text between `# BEGIN profile_loading` and `# END profile_loading` is cut out of `run-real.sh` and sourced by `bash` with a stub `die` (the block has no network call and reads no `.env`: read before running). The two drivers print the same 15 values; exit codes, values and stderr lines are compared. 61 profiles (the 14 committed `bench/runs/*/run.json` and 47 mutants) × 5 environments (none; `AW_RUN_MAX_USD=0.30`; `AW_RUN_MAX_USD=''`; `AW_RUN_MAX_USD=0`; a stray `AW_TICKS_PER_GAME_DAY=600`) = 305 rows.

| Result | Rows |
|---|---:|
| All 14 committed profiles under none, `0.30` and the stray day: same exit 0, same 15 values, same stderr | 42 of 42 |
| Committed profiles under `AW_RUN_MAX_USD=''`: both refuse | 14 of 14 |
| Every non-money mutant (extra or missing key, agents 0 / 8.0 / "8" / -1, seed -1 / 1.5, stop 0, gate at day+391, day+392, = stop, fractional, 0, short-day gates, day 1199 / 1201 / 1224 / 14400 / 14424 / 0 / "1200" / 1200.0, db_prefix agent-world / upper case / empty, dirs `a/../b`, `/abs`, `a b`, `-x`, not an object, not JSON): same accept or refuse | all |
| Disagreements | 47, **all money** |

**The disagreements are the shell's money rule against the lab's**, and nothing else:
- `valid_usd` (`run-real.sh:271`, `^[0-9]+(\.[0-9]{1,6})?$`) accepts zero (`0`, `0.0`, `AW_RUN_MAX_USD=0`) and any size (`99`, `2.01` for a cap; `10.01` for the key). `parse_usd` refuses zero and caps above `MAX_USD_CEILING_MICROS` (2.00); `parse_usd_up_to` refuses a key above 10.00.
- `parse_usd` accepts `.5`, which `valid_usd` refuses.
- Today the lab parses `--max-usd` and `--key-max-usd` with exactly those Rust functions (`lab/src/cli.rs:204`, `:210`), so every value the shell lets through and Rust refuses is refused anyway, **after** the release build. The subcommand moves that refusal before the build. `.5` is the one value the lab takes and the shell refuses: the step must choose whether `profile check` keeps the shell's stricter form (one extra rule, written in Rust) or takes the lab's. The key's over-ceiling text must reuse `cli.rs:210–221`'s wording: `SpendError::OverCeiling`'s own `Display` names the 2.00 cap whatever the ceiling (`spend.rs:63`).

**One trap found:** `eval "$(lab profile env …)"` hides a refusal, because `eval` of an empty string exits 0 under `set -e`. The driver uses `env_text="$(…)" || exit 1; eval "$env_text"`; the step's script change must do the same, with a `run_worlds.rs`/`d1_run_inputs.rs` test that a refused profile stops the script.

**Refusal wording differs** (added after review, same day): of the 191 rows both sides refuse, 146 print a different stderr line. The shell prints fixed texts ("… is not a run profile: it needs exactly …", "a max-usd must look like 0.70 …, got: '…'"); the spike prints serde's text or appends the `SpendError` reason. `d1_run_inputs.rs` pins substrings of these refusals (`:798` "key_max_usd", `:823` "AW_RUN_MAX_USD", `:839` "not a run profile"), so the step decides whether the subcommand keeps the shell's messages, and the pins move with it.

**Verdict change:** item 6's "Spike first" is done and **passes**: for every committed profile the printed env and stderr are byte-equal to today's. Two behaviour changes remain for the plan: the money rule (accept or refuse), which becomes the lab's own (earlier refusal; `.5` to be ruled), and the refusal wording. The step can be planned; it still must land while no paid run is live.

## Spike T: thiserror's saving, measured on two files (closes study §4 "thiserror extrapolated from one file")

In the scratch worktree: `thiserror = "2"` added to lab's and harness's `[dependencies]` (it resolved to 2.0.21, already in the lock), then `lab/src/app/error.rs` and the `RosterError` part of `harness/src/roster.rs` converted. Before each conversion a scratch test (`spikes/thiserror/zz_*_snapshot.rs`) wrote every variant's `Display` and `source()` to a file; after it, the same test ran again and the two files were compared with `cmp`. Pinned tests, by package and name only: `cargo test -p lab --test format_errors` (3 passed), `cargo test -p harness --test roster` (6 passed). No workspace check was run.

| File | Lines before | after | removed | impl lines before | removed / impl lines | Display and source() |
|---|---:|---:|---:|---:|---:|---|
| lab `app/error.rs` (`LabError`, 23 variants; 19 built in the snapshot) | 205 | 135 | **70** | 109 (12 impls) | **64 %** | byte-identical (`cmp`) |
| harness `roster.rs` (`RosterError`, 6 variants; 8 values built) | 275 | 257 | **18** | 22 (2 impls) | **82 %** | byte-identical |

What the lab file needed (`spikes/thiserror/lab-error.rs.converted`):
- `#[error(transparent)]` with `#[from]` for the 8 wrapper arms whose inner type has no `source()`; `{}`-style arguments for the two arms that name a constant or call a function (`MAX_AGENTS`, `format_usd`, `escape_debug`); one helper `fn day_length_text` for the two-arm `DayLength` match.
- **Two hand-written `From` impls stay** (10 lines): `Export` (the inner `ExportError` has a `source()`, `batch.rs:68`, so `transparent` would forward it) and `DayLength`. The first conversion put `#[from]` on the non-transparent `DayLength` arm and the snapshot caught it: `source()` went from `None` to `Some("the store's module is built for 1200 ticks per game day, this client for 14400")`. That is area-a §1.2's caveat, now observed: a step must snapshot `source()` as well as `Display`, before converting.

**Correction to the base.** The 740 native lines (and 835 in all) count every `impl Display`, `impl Error` and `impl From`, including impls on types that are not errors: `From<Models> for Roster` (15 + 5), `From<…> for u64` (mind.rs), `From<…> for Opened` (report), and `Display` for `StopReason`, `AgentFatigue`, `Account`. Counted only on types that implement `Error` (same brace matching, at `ec18ddb`): **native 666 lines in 86 impls** (harness 205, lab 294, store-client 84, exporter 47, report 30, loadgen 6); pure 76 (world-core 45, store-rows 31). The display-only error parts `Refusal` (9) and `StoreFailure` (8) could also derive; with them about 683.

**Saving, re-extrapolated.** Per crate, lab's dense file gives 64 % and harness's short `Display` impls 82 %; store-client, exporter, report and loadgen are taken at the mean, 73 %. Over 666 lines: lab 294 × 0.64 ≈ 188, harness 205 × 0.82 ≈ 168, the rest 167 × 0.73 ≈ 122: **about 480 lines, range about 430–550** (every crate at 64 % to every crate at 82 %), against the study's 370–520 over 740. The extrapolation moves up by about a tenth at the centre (445 to 480) although the base shrinks by 74 lines, because the measured ratio on short impls beats the one-file guess (70 %). Still extrapolated from two files: the per-crate figure is measured when each crate is converted.

Not run: `cargo test -p lab --lib` (the cli refusal tests): the scratch target is on a 7.6 GB tmpfs and the lab lib test binary alone is about 500 MB, so space ran out once during this spike (see comparison.md, L1). The snapshot covers `LabError`'s texts, which is what those tests pin through `Display`.
