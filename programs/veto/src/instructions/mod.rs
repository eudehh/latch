//! Instructions grouped by bounded context:
//! - `lifecycle`:  vault creation and deposits
//! - `withdrawal`: moving funds out under policy
//! - `admin`:      policy administration (whitelist, limits, roles)
//! - `emergency`:  freeze / unfreeze / rescue
//!
//! Each instruction = one `#[derive(Accounts)]` struct (account validation)
//! + a `handle` method (thin orchestration). Business rules live on the state types.

pub mod admin;
pub mod emergency;
pub mod lifecycle;
pub mod withdrawal;

pub use admin::*;
pub use emergency::*;
pub use lifecycle::*;
pub use withdrawal::*;
