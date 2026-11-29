#!/usr/bin/env bash
# Rebuild the ports-real spike from a checkout of main ec18ddb.
# Usage: make.sh <repo checkout> ; place this folder at <checkout>/spikes/ports-real first
# (its Cargo.toml has path deps ../../crates/{world-core,cognition} and an empty [workspace]).
set -euo pipefail
repo="$1"; here="$(cd "$(dirname "$0")" && pwd)"
h="$repo/crates/harness/src"
{ echo '//! Spike: harness port.rs:1-299 (minus :24-27) and :439-472, copied from main ec18ddb.'
  sed -n '1,23p;28,299p' "$h/port.rs"; echo; sed -n '439,472p' "$h/port.rs"; } > "$here/src/port.rs"
sed -n '1,278p' "$h/view.rs" > "$here/src/view.rs"
cp "$h/ledger_delta.rs" "$here/src/ledger_delta.rs"
{ echo '//! Spike: supervisor.rs:38-76, copied from main ec18ddb.'
  echo 'use std::future::Future;'; echo 'use std::sync::Arc;'
  echo 'use world_core::events::EventTrigger;'; echo 'use world_core::staff::{Flag, StaffAction};'
  echo 'use crate::port::PortError;'; echo; sed -n '38,76p' "$h/supervisor.rs"; } > "$here/src/supervisor.rs"
cp "$repo/Cargo.lock" "$here/Cargo.lock"
cargo build --target wasm32-unknown-unknown && cargo build
