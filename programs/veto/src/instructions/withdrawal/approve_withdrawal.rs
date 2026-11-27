use anchor_lang::prelude::*;

use crate::{
    error::VetoError,
    events::WithdrawalApproved,
    state::{Vault, WithdrawalRequest},
};

/// Strict mode only: guardian approval bound to one exact request account.
#[derive(Accounts)]
pub struct ApproveWithdrawal<'info> {
    pub guardian: Signer<'info>,

    #[account(has_one = guardian @ VetoError::Unauthorized)]
    pub vault: Account<'info, Vault>,

    #[account(mut, has_one = vault)]
    pub request: Account<'info, WithdrawalRequest>,
}

impl<'info> ApproveWithdrawal<'info> {
    pub fn handle(&mut self) -> Result<()> {
        self.vault.require_active()?;
        require!(
            self.vault.approval_required(),
            VetoError::ApprovalNotRequired
        );
        self.request.require_current(self.vault.policy_version)?;
        self.request.approve()?;

        emit!(WithdrawalApproved {
            vault: self.vault.key(),
            request: self.request.key(),
        });
        Ok(())
    }
}
