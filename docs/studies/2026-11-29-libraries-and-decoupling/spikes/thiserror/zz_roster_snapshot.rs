//! Scratch spike only.
use harness::roster::{Roster, RosterError};
use std::error::Error;
#[test]
fn snapshot() {
    let mut errs = vec![
        RosterError::Json { msg: "eof".into() },
        RosterError::AgentId {},
        RosterError::NoSettings { model: "m/x".into() },
        RosterError::Empty {},
        RosterError::Unlisted { agent: 3 },
    ];
    for bad in [r#"{"models":{"":{}}}"#, r#"{"models":{"a/b":{"reasoning":{"on":""}}},"default":{"persona":"a/b","money":"a/b"}}"#, r#"{"models":{"a/b":{"price":"x"}},"default":{"persona":"a/b","money":"a/b"}}"#] {
        if let Err(e) = Roster::from_json(bad) { errs.push(e); }
    }
    let mut out = String::new();
    for e in errs { out.push_str(&format!("{e}\n  source={:?}\n", e.source().map(|s| s.to_string()))); }
    std::fs::write(std::env::var("SNAP_OUT").unwrap(), out).unwrap();
}
