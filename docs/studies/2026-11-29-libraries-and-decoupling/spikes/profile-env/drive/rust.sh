set -euo pipefail
die() { echo "run-real: $*" >&2; exit 1; }
env_text="$("$PROFILE_ENV" bench/runs/t/run.json)" || exit 1
eval "$env_text"
printf 'STATE_DIR=%s EXPORT_DIR=%s DB_PREFIX=%s AGENTS=%s SEED=%s STOP=%s GATE=[%s] DRY=%s CERT=%s RUN=%s KEY=[%s] SRC=[%s] FLAG=[%s] DAY=%s EXPORTED=[%s]\n' "$STATE_DIR" "$EXPORT_DIR" "$DB_PREFIX" "$AGENTS" "$SEED" "$STOP_AT_TICK" "$GATE_AT_TICK" "$DRY_RUN_MAX_USD" "$CERTIFY_MAX_USD" "$RUN_MAX_USD" "$KEY_MAX_USD" "$RUN_MAX_USD_SOURCE" "${KEY_MAX_FLAG[*]-}" "${AW_TICKS_PER_GAME_DAY-unset}" "$(env | sed -n 's/^AW_TICKS_PER_GAME_DAY=//p')"
