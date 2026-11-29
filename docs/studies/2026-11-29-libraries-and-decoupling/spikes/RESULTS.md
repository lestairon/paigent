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
- the `Arc<T>` blanket impls move with their traits (orphan rule: they must live with the trait).

**Moved lines at `ec18ddb`:** 329 (port) + 278 (view) + 48 (ledger_delta) + 39 (supervisor) = **694**, up from the study's about 660 at `9e8ac90`: S55 added 28 lines to `port.rs` and 93 to `view.rs` (`view.rs` is 575 lines now; `MAX_SAMPLES_HELD` moved from `:204` to `:213`; `view.rs` now also imports `world_core::home_view::Viewer`). Counted from the compiled copy, so brace-matched by construction.

**Verdict change:** item 5's "Spike first" is done and **passes**: RPITIT `+ Send` traits over `core::future`/`std::future` build for wasm32 on 1.99.1 with no runtime crate, in the real shape. Q1 (owner, yes) and this spike clear item 5 to plan.
