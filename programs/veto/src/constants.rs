use anchor_lang::prelude::*;

/// PDA seed for a vault: `[VAULT_SEED, owner, mint]`.
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

/// PDA seed for the vault's token account: `[VAULT_TOKENS_SEED, vault]`.
#[constant]
pub const VAULT_TOKENS_SEED: &[u8] = b"vault_tokens";

/// PDA seed for a withdrawal request: `[REQUEST_SEED, vault, nonce_le_bytes]`.
#[constant]
pub const REQUEST_SEED: &[u8] = b"request";

/// Maximum number of trusted (whitelisted) destinations per vault.
/// Bounded so vault account size is fixed and every instruction is O(1) in compute.
#[constant]
pub const MAX_TRUSTED_ADDRESSES: u32 = 10;

/// Floor for the withdrawal timelock. Enforced on-chain; nothing off-chain can shorten it.
#[constant]
pub const MIN_DELAY_SECONDS: i64 = 60 * 60; // 1 hour

/// Ceiling for the withdrawal timelock, so a typo cannot lock funds for years.
#[constant]
pub const MAX_DELAY_SECONDS: i64 = 30 * 24 * 60 * 60; // 30 days

/// Length of the cumulative spending window for instant (trusted) withdrawals.
#[constant]
pub const SPENDING_WINDOW_SECONDS: i64 = 24 * 60 * 60; // 24 hours
