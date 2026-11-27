use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::{
    error::VetoError, events::TrustedWithdrawal, state::Vault, token::transfer_from_vault,
};

/// Instant withdrawal: destination authority must be whitelisted and the amount
/// must fit the cumulative spending window. Anything else goes through a request.
#[derive(Accounts)]
pub struct WithdrawTrusted<'info> {
    pub owner: Signer<'info>,

    #[account(mut, has_one = owner @ VetoError::Unauthorized, has_one = mint)]
    pub vault: Account<'info, Vault>,

    #[account(mut, address = vault.token_account)]
    pub vault_token_account: Account<'info, TokenAccount>,

    /// Verified by its on-chain mint and authority, not by a client-supplied address.
    #[account(mut, constraint = destination.mint == vault.mint @ VetoError::MintMismatch)]
    pub destination: Account<'info, TokenAccount>,

    pub mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

impl<'info> WithdrawTrusted<'info> {
    pub fn handle(&mut self, amount: u64) -> Result<()> {
        require!(
            self.vault.is_trusted(&self.destination.owner),
            VetoError::UntrustedDestination
        );
        let now = Clock::get()?.unix_timestamp;
        self.vault
            .authorize_instant(amount, self.vault_token_account.amount, now)?;

        transfer_from_vault(
            &self.vault,
            &self.vault_token_account,
            &self.destination,
            &self.mint,
            &self.token_program,
            amount,
        )?;

        emit!(TrustedWithdrawal {
            vault: self.vault.key(),
            destination: self.destination.key(),
            amount,
            window_spent: self.vault.window.spent,
        });
        Ok(())
    }
}
