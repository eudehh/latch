use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, TransferChecked};

use crate::{error::VetoError, events::Deposited, state::Vault};

/// Anyone may deposit into any vault; deposits can only add protection.
#[derive(Accounts)]
pub struct Deposit<'info> {
    pub depositor: Signer<'info>,

    #[account(has_one = mint)]
    pub vault: Account<'info, Vault>,

    #[account(mut, address = vault.token_account)]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(mut, constraint = source.mint == vault.mint @ VetoError::MintMismatch)]
    pub source: Account<'info, TokenAccount>,

    pub mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

impl<'info> Deposit<'info> {
    pub fn handle(&mut self, amount: u64) -> Result<()> {
        require!(amount > 0, VetoError::ZeroAmount);

        token::transfer_checked(
            CpiContext::new(
                self.token_program.key(),
                TransferChecked {
                    from: self.source.to_account_info(),
                    mint: self.mint.to_account_info(),
                    to: self.vault_token_account.to_account_info(),
                    authority: self.depositor.to_account_info(),
                },
            ),
            amount,
            self.mint.decimals,
        )?;

        emit!(Deposited {
            vault: self.vault.key(),
            from: self.source.key(),
            amount,
        });
        Ok(())
    }
}
