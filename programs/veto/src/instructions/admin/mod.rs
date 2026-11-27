//! Policy administration. The rule of thumb:
//! - anything that WEAKENS protection needs owner + guardian;
//! - anything that STRENGTHENS it can be done by either alone.

pub mod add_trusted_address;
pub mod authorize_watchtower;
pub mod remove_trusted_address;
pub mod revoke_watchtower;
pub mod rotate_guardian;
pub mod tighten_policy;
pub mod update_policy;

pub use add_trusted_address::*;
pub use authorize_watchtower::*;
pub use remove_trusted_address::*;
pub use revoke_watchtower::*;
pub use rotate_guardian::*;
pub use tighten_policy::*;
pub use update_policy::*;
