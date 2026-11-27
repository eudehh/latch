//! The only place in the program that moves tokens out of a vault.
//! Keeping it in one function makes the outflow surface easy to audit.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, TransferChecked};

use crate::{constants::VAULT_SEED, state::Vault};

pub fn transfer_from_vault<'info>(
    vault: &Account<'info, Vault>,
    vault_token_account: &Account<'info, TokenAccount>,
    destination: &Account<'info, TokenAccount>,
    mint: &Account<'info, Mint>,
    token_program: &Program<'info, Token>,
    amount: u64,
) -> Result<()> {
    let seeds: &[&[u8]] = &[
        VAULT_SEED,
        vault.owner.as_ref(),
        vault.mint.as_ref(),
        &[vault.bump],
    ];
    let signer_seeds = &[seeds];

    token::transfer_checked(
        CpiContext::new_with_signer(
            token_program.key(),
            TransferChecked {
                from: vault_token_account.to_account_info(),
                mint: mint.to_account_info(),
                to: destination.to_account_info(),
                authority: vault.to_account_info(),
            },
            signer_seeds,
        ),
        amount,
        mint.decimals,
    )
}
