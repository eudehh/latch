use anchor_lang::prelude::*;

use crate::{error::VetoError, events::VaultFrozen, state::Vault};

/// Owner, guardian or watchtower. Idempotent. Kills all pending requests.
#[derive(Accounts)]
pub struct Freeze<'info> {
    pub authority: Signer<'info>,

    #[account(mut)]
    pub vault: Account<'info, Vault>,
}

impl<'info> Freeze<'info> {
    pub fn handle(&mut self) -> Result<()> {
        require!(
            self.vault.can_defend(&self.authority.key()),
            VetoError::Unauthorized
        );
        if self.vault.freeze()? {
            emit!(VaultFrozen {
                vault: self.vault.key(),
                frozen_by: self.authority.key(),
            });
        }
        Ok(())
    }
}
