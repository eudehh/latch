use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::{error::VetoError, events::Rescued, state::Vault, token::transfer_from_vault};

/// Guardian only, vault must be frozen. Moves the entire balance to a token
/// account owned by the pre-registered safe address — nowhere else.
#[derive(Accounts)]
pub struct Rescue<'info> {
    pub guardian: Signer<'info>,

    #[account(has_one = guardian @ VetoError::Unauthorized, has_one = mint)]
    pub vault: Account<'info, Vault>,

    #[account(mut, address = vault.token_account)]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = safe_destination.mint == vault.mint @ VetoError::MintMismatch,
        constraint = safe_destination.owner == vault.policy.safe_address @ VetoError::InvalidSafeAddress,
    )]
    pub safe_destination: Account<'info, TokenAccount>,

    pub mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

impl<'info> Rescue<'info> {
    pub fn handle(&mut self) -> Result<()> {
        self.vault.require_frozen()?;
        let amount = self.vault_token_account.amount;
        require!(amount > 0, VetoError::ZeroAmount);

        transfer_from_vault(
            &self.vault,
            &self.vault_token_account,
            &self.safe_destination,
            &self.mint,
            &self.token_program,
            amount,
        )?;

        emit!(Rescued {
            vault: self.vault.key(),
            destination: self.safe_destination.key(),
            amount,
        });
        Ok(())
    }
}
