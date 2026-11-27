use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::{constants::*, error::VetoError, events::VaultCreated, state::*};

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CreateVaultArgs {
    pub policy: Policy,
    pub trusted: Vec<Pubkey>,
}

#[derive(Accounts)]
pub struct CreateVault<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    /// The guardian co-signs creation, proving the key exists and is controlled.
    /// A typo'd guardian in strict mode would otherwise lock funds forever.
    pub guardian: Signer<'info>,

    /// Only the classic SPL Token program is accepted (see `token_program`), which
    /// rules out Token-2022 extensions (transfer hooks, permanent delegate, ...) in the MVP.
    pub mint: Account<'info, Mint>,

    #[account(
        init,
        payer = owner,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, owner.key().as_ref(), mint.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        init,
        payer = owner,
        seeds = [VAULT_TOKENS_SEED, vault.key().as_ref()],
        bump,
        token::mint = mint,
        token::authority = vault,
        token::token_program = token_program,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

impl<'info> CreateVault<'info> {
    pub fn handle(&mut self, args: CreateVaultArgs, bumps: &CreateVaultBumps) -> Result<()> {
        require_keys_neq!(
            self.owner.key(),
            self.guardian.key(),
            VetoError::GuardianIsOwner
        );
        args.policy.validate()?;
        Vault::validate_trusted_list(&args.trusted, &self.owner.key())?;

        self.vault.set_inner(Vault {
            owner: self.owner.key(),
            guardian: self.guardian.key(),
            watchtower: None,
            mint: self.mint.key(),
            token_account: self.vault_token_account.key(),
            policy: args.policy,
            trusted: args.trusted.clone(),
            status: VaultStatus::Active,
            policy_version: 0,
            window: SpendingWindow::default(),
            outstanding: 0,
            next_request_nonce: 0,
            bump: bumps.vault,
            token_account_bump: bumps.vault_token_account,
        });

        emit!(VaultCreated {
            vault: self.vault.key(),
            owner: self.owner.key(),
            guardian: self.guardian.key(),
            mint: self.mint.key(),
            policy: args.policy,
            trusted: args.trusted,
        });
        Ok(())
    }
}
