use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::{
    error::VetoError,
    events::WithdrawalExecuted,
    state::{Vault, WithdrawalRequest},
    token::transfer_from_vault,
};

/// Permissionless crank: anyone may execute a request once it is executable,
/// because funds can only go to the destination fixed at request time.
/// The request account is closed (rent back to the owner), so it cannot be replayed.
#[derive(Accounts)]
pub struct ExecuteWithdrawal<'info> {
    #[account(mut, has_one = owner, has_one = mint)]
    pub vault: Account<'info, Vault>,

    #[account(mut, address = vault.token_account)]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        close = owner,
        has_one = vault,
        has_one = destination @ VetoError::DestinationMismatch,
    )]
    pub request: Account<'info, WithdrawalRequest>,

    #[account(mut)]
    pub destination: Account<'info, TokenAccount>,

    /// CHECK: rent refund target only; pinned to `vault.owner` by `has_one`.
    #[account(mut)]
    pub owner: UncheckedAccount<'info>,

    pub mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

impl<'info> ExecuteWithdrawal<'info> {
    pub fn handle(&mut self) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let vault = &self.vault;
        let request = &self.request;

        vault.require_active()?;
        request.require_current(vault.policy_version)?;
        request.require_executable(now, vault.approval_required())?;

        let (amount, version) = (request.amount, request.policy_version);
        self.vault.settle_request(amount, version, now);

        transfer_from_vault(
            &self.vault,
            &self.vault_token_account,
            &self.destination,
            &self.mint,
            &self.token_program,
            amount,
        )?;

        emit!(WithdrawalExecuted {
            vault: self.vault.key(),
            request: self.request.key(),
            destination: self.destination.key(),
            amount,
        });
        Ok(())
    }
}
