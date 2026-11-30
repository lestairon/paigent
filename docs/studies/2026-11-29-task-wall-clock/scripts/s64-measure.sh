#!/usr/bin/env bash
# S64 measurement driver: runs one batch of timed full checks, serially, under a
# lock, in the throwaway worktree of main. Measurement only.
#
# Usage: s64-measure.sh <dry|ab|c|d> [a|b]
#   dry  one cold (a) run and one (b) run on target-a, uncounted
#   ab   (a) and (b), cold x3 (a,b / b,a / a,b), then warm: prime a, prime b, x3
#   c    fast parts (fmt, clippy, wasm32) concurrent with the test phase of the
#        runner given (default b), same target dir and separate, cold and warm
#   d    two full checks at once on target-a and target-b, cold and warm
#
# Writes $MEAS/logs/<batch>-<case>-<state>-<runner>-<n>[-<side>].log per run and
# side, $MEAS/<batch>.log, $MEAS/mem/<batch>.tsv and, when it ends,
# $MEAS/<batch>.done holding its exit code.
# Exit codes: 0 batch done, every phase exit 0; 1 batch done, some phase failed;
# 2 usage; 3 lock held or batch already done (no .done written); 4 worktree HEAD
# is not meas-sha; 5 filesystem, free space or a configured rustc wrapper;
# 6 paid run live; 7 logs of this batch already exist (move them to
# $MEAS/logs/aborted-<epoch>/ first).
set -u
MEAS=/home/lestairon/.cache/agent-world-s64
WT=/home/lestairon/projects/agent-world/.worktrees/S64-measure-main
STEP_WT=/home/lestairon/projects/agent-world/.worktrees/S64-measure-parallel-test-binaries
BATCH=${1:-}
RUNNER=${2:-b}
case "$BATCH" in dry|ab|c|d) ;; *) echo "usage: $0 <dry|ab|c|d> [a|b]" >&2; exit 2 ;; esac
case "$RUNNER" in a|b) ;; *) echo "runner must be a or b" >&2; exit 2 ;; esac

mkdir -p "$MEAS/logs" "$MEAS/mem"
exec 9>"$MEAS/driver.lock"
flock -n 9 || { echo "S64: driver lock held" >&2; exit 3; }
[ -e "$MEAS/$BATCH.done" ] && { echo "S64: $MEAS/$BATCH.done exists; not relaunching" >&2; exit 3; }

exec >>"$MEAS/$BATCH.log" 2>&1
MEMPID=
finish() {
  local e=$?
  [ -n "$MEMPID" ] && kill "$MEMPID" 2>/dev/null
  echo "S64-BATCH $BATCH end $(date +%s.%N) exit=$e"
  echo "$e" > "$MEAS/$BATCH.done"
}
trap finish EXIT
echo "S64-BATCH $BATCH start $(date +%s.%N) runner_arg=$RUNNER"

# --- setup checks ---
fs=$(df -T "$MEAS" | awk 'NR==2{print $2}')
echo "S64-SETUP fs=$fs path=$MEAS"
[ "$fs" = ext4 ] || { echo "S64: $MEAS is not on ext4"; exit 5; }
avail=$(df -B1 --output=avail "$MEAS" | awk 'NR==2{print $1}')
need=$((40 * 1000 * 1000 * 1000))
if [ "$BATCH" = c ] || [ "$BATCH" = d ]; then
  [ -d "$MEAS/target-a" ] || { echo "S64: no target-a to size the free-space check"; exit 5; }
  ta=$(du -sb "$MEAS/target-a" | cut -f1)
  need=$((3 * ta + 10 * 1000 * 1000 * 1000))
fi
echo "S64-SETUP avail_bytes=$avail need_bytes=$need"
[ "$avail" -ge "$need" ] || { echo "S64: not enough free space"; exit 5; }

unset RUSTC_WRAPPER CARGO_BUILD_RUSTC_WRAPPER
export CARGO_TERM_COLOR=never
for cfg in "$HOME/.cargo/config.toml" "$HOME/.cargo/config" "$WT/.cargo/config.toml" "$WT/.cargo/config"; do
  if [ -f "$cfg" ] && grep -q 'rustc-wrapper' "$cfg"; then echo "S64: $cfg configures a rustc wrapper"; exit 5; fi
done
echo "S64-SETUP wrapper=none env_rustc_wrapper=${RUSTC_WRAPPER:-unset}"

cd "$WT" || exit 4
head=$(git rev-parse HEAD)
want=$(cat "$MEAS/meas-sha")
echo "S64-SETUP head=$head meas_sha=$want"
[ "$head" = "$want" ] || { echo "S64: worktree HEAD is not meas-sha"; exit 4; }

summary=$(cd "$STEP_WT" && node .claude/tools/backlog-check.mjs --summary)
echo "$summary" | sed 's/^/S64-SUMMARY /'
if echo "$summary" | grep -q '^run in progress'; then echo "S64: a paid run is live"; exit 6; fi

if ls "$MEAS/logs/$BATCH"-*.log >/dev/null 2>&1; then echo "S64: logs of batch $BATCH already exist"; exit 7; fi

echo "S64-SETUP nproc=$(nproc) $(cargo --version) | $(cargo nextest --version 2>&1 | head -n 1)"
free -m | sed 's/^/S64-FREE /'

( while :; do echo "$(date +%s) $(awk '/^MemAvailable:/{print $2}' /proc/meminfo)"; sleep 1; done ) >>"$MEAS/mem/$BATCH.tsv" &
MEMPID=$!

# --- gate: no cargo or rustc outside the driver's own process tree ---
desc() { local p; for p in $(pgrep -P "$1"); do echo "$p"; desc "$p"; done; }
count_others() {
  local mine n=0 p
  mine=" $$ $(desc $$ | tr '\n' ' ') "
  for p in $(pgrep -x cargo) $(pgrep -x rustc); do
    case "$mine" in *" $p "*) ;; *) n=$((n + 1)) ;; esac
  done
  echo "$n"
}
GATE_LINE=
gate() {
  local i n
  for i in $(seq 0 90); do
    n=$(count_others)
    [ "$n" -eq 0 ] && break
    [ "$i" -lt 90 ] && sleep 10
  done
  GATE_LINE="S64-GATE load1=$(cut -d' ' -f1 /proc/loadavg) others=$n"
  [ "$n" -eq 0 ]
}

# --- phases; every phase runs whatever the one before it returned ---
# Each command runs with SIGINT and SIGQUIT at their default: a job started
# with & in a non-interactive shell inherits them ignored, and an ignored
# signal survives exec down to the tests (lab run_worlds sends SIGINT).
phase() {
  local name=$1 e
  shift
  echo "S64-PHASE $name start $(date +%s.%N)"
  env --default-signal=INT,QUIT "$@" 2>&1
  e=$?
  echo "S64-PHASE $name end $(date +%s.%N) exit=$e"
}
run_fast() {
  phase fmt cargo fmt --all --check
  phase clippy cargo clippy --workspace --all-targets -- -D warnings
  phase wasm32 cargo build -p world-core -p cognition -p store-rows --target wasm32-unknown-unknown
}
run_module() {
  phase module-clippy cargo clippy --manifest-path module/Cargo.toml --all-targets -- -D warnings
  phase module-wasm32 cargo build --manifest-path module/Cargo.toml --target wasm32-unknown-unknown
  phase module-test cargo test --manifest-path module/Cargo.toml
}
run_tests() {
  if [ "$1" = a ]; then
    phase tests cargo test --workspace --no-fail-fast
  else
    phase tests cargo nextest run --workspace --no-fail-fast --retries 0
    phase doc cargo test --workspace --doc
  fi
}

# side_run <log> <marker> <target> <full|fast|tests> <runner>, in a subshell so
# CARGO_TARGET_DIR stays local to the side.
side_run() {
  (
    echo "S64-RUN $2"
    echo "$GATE_LINE"
    echo "S64-TARGET $3"
    export CARGO_TARGET_DIR="$MEAS/$3"
    case "$4" in
      full) run_fast; run_module; run_tests "$5" ;;
      fast) run_fast ;;
      tests) run_tests "$5" ;;
    esac
  ) >"$1" 2>&1
}

REPEATS=()
# do_run <case> <state> <runner> <n>
do_run() {
  local case=$1 state=$2 r=$3 n=$4 sides targets whats i log
  case "$BATCH" in
    dry|ab) sides=(-); targets=(target-a); whats=(full) ;;
    c) sides=(tests fast); whats=(tests fast)
       if [ "$case" = same ]; then targets=(target-a target-a); else targets=(target-a target-b); fi ;;
    d) sides=(one two); targets=(target-a target-b); whats=(full full) ;;
  esac
  local logs=()
  for i in "${!sides[@]}"; do
    if [ "${sides[$i]}" = - ]; then log="$MEAS/logs/$BATCH-$case-$state-$r-$n.log"; else log="$MEAS/logs/$BATCH-$case-$state-$r-$n-${sides[$i]}.log"; fi
    [ -e "$log" ] && { echo "S64: $log exists"; exit 7; }
    logs+=("$log")
  done
  if [ "$state" = cold ]; then
    for i in $(printf '%s\n' "${targets[@]}" | sort -u); do rm -rf "${MEAS:?}/$i"; done
  fi
  if ! gate; then
    case "$n" in *r) ;; *) REPEATS+=("$case $state $r $n") ;; esac
  fi
  echo "S64-BATCHRUN $case $state $r $n start $(date +%s.%N) $GATE_LINE"
  local pids=()
  for i in "${!sides[@]}"; do
    side_run "${logs[$i]}" "$BATCH $case $state $r $n ${sides[$i]}" "${targets[$i]}" "${whats[$i]}" "$r" &
    pids+=($!)
  done
  wait "${pids[@]}"
  for i in "${!sides[@]}"; do
    echo "S64-DU ${targets[$i]} $(du -sb "$MEAS/${targets[$i]}" | cut -f1)" >>"${logs[$i]}"
  done
  echo "S64-BATCHRUN $case $state $r $n end $(date +%s.%N)"
}

cold_warm() { # <case> <runner list per n...> as "a b" strings for n = 1..3
  local case=$1; shift
  local n=1 order r
  for order in "$@"; do for r in $order; do do_run "$case" cold "$r" "$n"; done; n=$((n + 1)); done
  for r in $(printf '%s\n' "$@" | tr ' ' '\n' | awk '!seen[$0]++'); do do_run "$case" warm "$r" prime; done
  n=1
  for order in "$@"; do for r in $order; do do_run "$case" warm "$r" "$n"; done; n=$((n + 1)); done
}

case "$BATCH" in
  dry) do_run solo cold a 1; do_run solo warm b 1 ;;
  ab) cold_warm solo "a b" "b a" "a b" ;;
  c) cold_warm same "$RUNNER" "$RUNNER" "$RUNNER"; cold_warm separate "$RUNNER" "$RUNNER" "$RUNNER" ;;
  d) cold_warm pair "$RUNNER" "$RUNNER" "$RUNNER" ;;
esac

# One repeat of each run whose gate found another cargo or rustc.
for spec in "${REPEATS[@]+"${REPEATS[@]}"}"; do
  set -- $spec
  do_run "$1" "$2" "$3" "$4r"
done

if grep -E -q 'S64-PHASE [^ ]+ end [^ ]+ exit=([1-9]|-)' "$MEAS/logs/$BATCH"-*.log; then exit 1; fi
exit 0
