#![no_std]
//! Spike: a return-position `impl Future + Send` trait over core::future,
//! with one serde type, for wasm32-unknown-unknown. No runtime crate.
extern crate alloc;
use alloc::string::String;
use core::future::Future;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Record { pub agent: u32, pub text: String }

#[derive(Debug)]
pub enum PortError { Gone }

pub trait Sink {
    fn record(&self, r: Record) -> impl Future<Output = Result<(), PortError>> + Send;
    fn now(&self) -> impl Future<Output = u64> + Send;
}

/// A pure implementation: ready futures only.
pub struct Null;
impl Sink for Null {
    fn record(&self, _r: Record) -> impl Future<Output = Result<(), PortError>> + Send { core::future::ready(Ok(())) }
    fn now(&self) -> impl Future<Output = u64> + Send { async { 7 } }
}

/// Generic code over the trait, as the runner is.
pub async fn twice<S: Sink + Sync>(s: &S, r: Record) -> Result<u64, PortError> {
    s.record(r.clone()).await?;
    s.record(r).await?;
    Ok(s.now().await)
}
