use anchor_lang::prelude::*;

use crate::{
    error::VetoError,
    events::WithdrawalCanceled,
    state::{Vault, WithdrawalRequest},
};

/// Owner, guardian or watchtower may cancel a live request.
/// Anyone may clean up a stale request (already dead after a freeze/policy change);
/// rent always goes back to the vault owner.
#[derive(Accounts)]
pub struct CancelWithdrawal<'info> {
    pub authority: Signer<'info>,

    #[account(mut, has_one = owner)]
    pub vault: Account<'info, Vault>,

    #[account(mut, close = owner, has_one = vault)]
    pub request: Account<'info, WithdrawalRequest>,

    /// CHECK: rent refund target only; pinned to `vault.owner` by `has_one`.
    #[account(mut)]
    pub owner: UncheckedAccount<'info>,
}

impl<'info> CancelWithdrawal<'info> {
    pub fn handle(&mut self) -> Result<()> {
        let stale = !self.request.is_current(self.vault.policy_version);
        require!(
            stale || self.vault.can_defend(&self.authority.key()),
            VetoError::Unauthorized
        );

        let (amount, version) = (self.request.amount, self.request.policy_version);
        self.vault.release_request(amount, version);

        emit!(WithdrawalCanceled {
            vault: self.vault.key(),
            request: self.request.key(),
            canceled_by: self.authority.key(),
            was_stale: stale,
        });
        Ok(())
    }
}
