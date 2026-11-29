//! Spike for study item 6: `lab profile env <run.json>` written against the
//! Rust rules, printing the shell assignments load_profile sets today.
//! Not product code. Exit 1 with a "run-real: ..." line on stderr on refusal.
use std::process::ExitCode;

use cognition::constants::WORST_CASE_CALL_TICKS;
use harness::spend::{parse_usd, parse_usd_up_to, KEY_MAX_USD_CEILING_MICROS};
use serde::Deserialize;
use world_core::day_length::{is_valid_day_ticks, DEFAULT_DAY_TICKS, DAY_TICKS_ENV};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Profile {
    state_dir: String,
    export_dir: String,
    db_prefix: String,
    agents: u64,
    seed: u64,
    stop_at_tick: u64,
    dry_run_max_usd: String,
    certify_max_usd: String,
    run_max_usd: String,
    #[serde(default)]
    gate_at_tick: Option<u64>,
    #[serde(default)]
    key_max_usd: Option<String>,
    #[serde(default)]
    ticks_per_game_day: Option<u64>,
}

fn rel_dir(d: &str) -> bool {
    let mut b = d.bytes();
    matches!(b.next(), Some(c) if c.is_ascii_alphanumeric())
        && d.bytes().all(|c| c.is_ascii_alphanumeric() || b"._/-".contains(&c))
        && !d.contains("..")
}

fn q(s: &str) -> String {
    format!("'{}'", s.replace('\'', "'\\''"))
}

fn run(path: &str) -> Result<String, String> {
    let text = std::fs::read_to_string(path).map_err(|_| format!("no run profile {path}"))?;
    let p: Profile = serde_json::from_str(&text)
        .map_err(|e| format!("{path} is not a run profile: {e}"))?;
    let day = p.ticks_per_game_day;
    if let Some(d) = day {
        if !is_valid_day_ticks(d) {
            return Err(format!("{path} is not a run profile: ticks_per_game_day {d}"));
        }
    }
    let day_len = day.unwrap_or(DEFAULT_DAY_TICKS);
    if let Some(g) = p.gate_at_tick {
        if !(g > day_len + WORST_CASE_CALL_TICKS && g < p.stop_at_tick) {
            return Err(format!("{path} is not a run profile: gate_at_tick {g}"));
        }
    }
    let mut out = String::new();
    let mut key_flag = "KEY_MAX_FLAG=()".to_owned();
    if let Some(k) = &p.key_max_usd {
        parse_usd_up_to(k, KEY_MAX_USD_CEILING_MICROS)
            .map_err(|e| format!("{path}: key_max_usd must look like 2.60, got: '{k}' ({e})"))?;
        key_flag = format!("KEY_MAX_FLAG=(--key-max-usd {})", q(k));
    }
    let (run_usd, source) = match std::env::var("AW_RUN_MAX_USD") {
        Ok(v) => (v, format!("AW_RUN_MAX_USD, in place of the profile's {}", p.run_max_usd)),
        Err(_) => (p.run_max_usd.clone(), "the profile's run_max_usd".to_owned()),
    };
    for d in [&p.state_dir, &p.export_dir] {
        if !rel_dir(d) {
            return Err(format!("{path}: a directory must be a relative path of letters, digits and ._/-, got: '{d}'"));
        }
    }
    let prefix_ok = !p.db_prefix.is_empty()
        && p.db_prefix.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        && p.db_prefix != "agent-world";
    if !prefix_ok {
        return Err(format!("{path}: db_prefix must be lowercase letters, digits and '-', and not agent-world, got: '{}'", p.db_prefix));
    }
    if p.agents == 0 { return Err(format!("{path}: agents must be a whole number from 1, got: '0'")); }
    if p.stop_at_tick == 0 { return Err(format!("{path}: stop_at_tick must be a whole number from 1, got: '0'")); }
    if p.gate_at_tick == Some(0) { return Err(format!("{path}: gate_at_tick must be a whole number from 1")); }
    for usd in [&p.dry_run_max_usd, &p.certify_max_usd, &run_usd] {
        parse_usd(usd).map_err(|e| format!("{path}: a max-usd must look like 0.70 (AW_RUN_MAX_USD included), got: '{usd}' ({e})"))?;
    }
    eprintln!("run-real: run cap {run_usd} ({source})");
    for (k, v) in [
        ("STATE_DIR", p.state_dir.clone()), ("EXPORT_DIR", p.export_dir.clone()),
        ("DB_PREFIX", p.db_prefix.clone()), ("AGENTS", p.agents.to_string()),
        ("SEED", p.seed.to_string()), ("STOP_AT_TICK", p.stop_at_tick.to_string()),
        ("GATE_AT_TICK", p.gate_at_tick.map(|g| g.to_string()).unwrap_or_default()),
        ("DRY_RUN_MAX_USD", p.dry_run_max_usd.clone()), ("CERTIFY_MAX_USD", p.certify_max_usd.clone()),
        ("RUN_MAX_USD", run_usd.clone()), ("KEY_MAX_USD", p.key_max_usd.clone().unwrap_or_default()),
        ("RUN_MAX_USD_SOURCE", source.clone()),
    ] {
        out.push_str(&format!("{k}={}\n", q(&v)));
    }
    out.push_str(&key_flag); out.push('\n');
    match day {
        None => {
            out.push_str(&format!("unset {DAY_TICKS_ENV}\n"));
            eprintln!("run-real: game day 14400 ticks (the default build; AW_TICKS_PER_GAME_DAY unset)");
        }
        Some(d) => {
            out.push_str(&format!("{DAY_TICKS_ENV}={d}\nexport {DAY_TICKS_ENV}\n"));
            eprintln!("run-real: game day {d} ticks (AW_TICKS_PER_GAME_DAY={d}; dev-up.sh must publish the module with the same value)");
        }
    }
    Ok(out)
}

fn main() -> ExitCode {
    let path = std::env::args().nth(1).unwrap_or_default();
    match run(&path) {
        Ok(s) => { print!("{s}"); ExitCode::SUCCESS }
        Err(e) => { eprintln!("run-real: {e}"); ExitCode::FAILURE }
    }
}
