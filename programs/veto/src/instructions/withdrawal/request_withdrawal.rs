use anchor_lang::prelude::*;
use anchor_spl::token::TokenAccount;

use crate::{
    constants::REQUEST_SEED,
    error::VetoError,
    events::WithdrawalRequested,
    state::{RequestStatus, Vault, WithdrawalRequest},
};

/// Opens a delayed withdrawal. No tokens move. Funds are reserved so concurrent
/// requests can't over-commit the vault.
#[derive(Accounts)]
pub struct RequestWithdrawal<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(mut, has_one = owner @ VetoError::Unauthorized)]
    pub vault: Account<'info, Vault>,

    #[account(address = vault.token_account)]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(constraint = destination.mint == vault.mint @ VetoError::MintMismatch)]
    pub destination: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = owner,
        space = 8 + WithdrawalRequest::INIT_SPACE,
        seeds = [REQUEST_SEED, vault.key().as_ref(), &vault.next_request_nonce.to_le_bytes()],
        bump,
    )]
    pub request: Account<'info, WithdrawalRequest>,

    pub system_program: Program<'info, System>,
}

impl<'info> RequestWithdrawal<'info> {
    pub fn handle(&mut self, amount: u64, bumps: &RequestWithdrawalBumps) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let (nonce, executable_at) =
            self.vault
                .open_request(amount, self.vault_token_account.amount, now)?;

        self.request.set_inner(WithdrawalRequest {
            vault: self.vault.key(),
            nonce,
            mint: self.vault.mint,
            destination: self.destination.key(),
            amount,
            policy_version: self.vault.policy_version,
            requested_at: now,
            executable_at,
            status: RequestStatus::Pending,
            bump: bumps.request,
        });

        emit!(WithdrawalRequested {
            vault: self.vault.key(),
            request: self.request.key(),
            nonce,
            destination: self.destination.key(),
            destination_owner: self.destination.owner,
            destination_trusted: self.vault.is_trusted(&self.destination.owner),
            amount,
            executable_at,
            policy_version: self.vault.policy_version,
        });
        Ok(())
    }
}
