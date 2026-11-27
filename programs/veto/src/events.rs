//! Events are the program's public interface to off-chain services (Watchtower, indexers).
//! Every state change that matters for security emits one. Every event carries
//! `vault` so consumers can partition streams by vault.

use anchor_lang::prelude::*;

use crate::state::Policy;

#[event]
pub struct VaultCreated {
    pub vault: Pubkey,
    pub owner: Pubkey,
    pub guardian: Pubkey,
    pub mint: Pubkey,
    pub policy: Policy,
    pub trusted: Vec<Pubkey>,
}

#[event]
pub struct Deposited {
    pub vault: Pubkey,
    pub from: Pubkey,
    pub amount: u64,
}

#[event]
pub struct TrustedWithdrawal {
    pub vault: Pubkey,
    pub destination: Pubkey,
    pub amount: u64,
    pub window_spent: u64,
}

#[event]
pub struct WithdrawalRequested {
    pub vault: Pubkey,
    pub request: Pubkey,
    pub nonce: u64,
    pub destination: Pubkey,
    pub destination_owner: Pubkey,
    pub destination_trusted: bool,
    pub amount: u64,
    pub executable_at: i64,
    pub policy_version: u64,
}

#[event]
pub struct WithdrawalApproved {
    pub vault: Pubkey,
    pub request: Pubkey,
}

#[event]
pub struct WithdrawalExecuted {
    pub vault: Pubkey,
    pub request: Pubkey,
    pub destination: Pubkey,
    pub amount: u64,
}

#[event]
pub struct WithdrawalCanceled {
    pub vault: Pubkey,
    pub request: Pubkey,
    pub canceled_by: Pubkey,
    /// True if the request was already dead (cleanup of a stale request).
    pub was_stale: bool,
}

#[event]
pub struct TrustedAddressAdded {
    pub vault: Pubkey,
    pub wallet: Pubkey,
}

#[event]
pub struct TrustedAddressRemoved {
    pub vault: Pubkey,
    pub wallet: Pubkey,
    pub removed_by: Pubkey,
}

#[event]
pub struct PolicyUpdated {
    pub vault: Pubkey,
    pub old: Policy,
    pub new: Policy,
    pub updated_by: Pubkey,
    pub policy_version: u64,
}

#[event]
pub struct GuardianRotated {
    pub vault: Pubkey,
    pub old_guardian: Pubkey,
    pub new_guardian: Pubkey,
}

#[event]
pub struct WatchtowerAuthorized {
    pub vault: Pubkey,
    pub watchtower: Pubkey,
}

#[event]
pub struct WatchtowerRevoked {
    pub vault: Pubkey,
    pub watchtower: Pubkey,
    pub revoked_by: Pubkey,
}

#[event]
pub struct VaultFrozen {
    pub vault: Pubkey,
    pub frozen_by: Pubkey,
}

#[event]
pub struct VaultUnfrozen {
    pub vault: Pubkey,
    pub watchtower_revoked: bool,
}

#[event]
pub struct Rescued {
    pub vault: Pubkey,
    pub destination: Pubkey,
    pub amount: u64,
}
