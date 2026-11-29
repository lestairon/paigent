//! Scratch spike only: Display and source() of each LabError variant.
use exporter::batch::ExportError;
use harness::cert::CertError;
use harness::persist::PersistError;
use harness::port::PortError;
use harness::roster::RosterError;
use harness::runner::RunError;
use lab::app::LabError;
use std::error::Error;
use store_client::{DayLengthError, StartError, StoreError};

fn all() -> Vec<LabError> {
    let mut state: harness::spend::SpendState = Default::default();
    state.spent_micros = 1_234_567;
    state.refusals = 3;
    vec![
        LabError::AgentCount { agents: 0 },
        LabError::WorldAgents { world: 3, config: 4 },
        LabError::Cert(CertError::Snapshot { msg: "bad snap".into() }),
        LabError::Roster(RosterError::Json { msg: "eof".into() }),
        LabError::SpendCap { state },
        LabError::CertifyCall { class: "http 402".into() },
        LabError::State(PersistError::Io { path: "/x/y".into(), msg: "denied".into() }),
        LabError::World(PortError::Store { msg: "gone".into() }),
        LabError::Store(StoreError::NotStarted),
        LabError::Start(StartError::Refused("world already started".into())),
        LabError::DayLength(DayLengthError::Mismatch(store_rows::DayLengthMismatch { module: 1200, client: 14400 })),
        LabError::DayLength(DayLengthError::Unconfirmed("no answer".into())),
        LabError::ResumeMismatch { what: "seed", store: 1, given: 2 },
        LabError::ScheduleMismatch { detail: "shock 2 differs".into() },
        LabError::Bench(RunError::Units {}),
        LabError::Export(ExportError::Io(std::io::Error::other("disk full"))),
        LabError::Export(ExportError::BadTableName("Bad".into())),
        LabError::ExportBusy { dir: "/tmp/a\tb\"c".into() },
        LabError::LedgerReleased { day: 4 },
    ]
}

#[test]
fn snapshot() {
    let mut out = String::new();
    for e in all() {
        out.push_str(&format!("{e}\n  source={:?}\n", e.source().map(|s| s.to_string())));
    }
    std::fs::write(std::env::var("SNAP_OUT").unwrap(), out).unwrap();
}
