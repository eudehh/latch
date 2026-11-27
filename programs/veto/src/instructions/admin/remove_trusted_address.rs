use anchor_lang::prelude::*;

use crate::{error::VetoError, events::TrustedAddressRemoved, state::Vault};

/// Tightening: owner or guardian alone.
#[derive(Accounts)]
pub struct RemoveTrustedAddress<'info> {
    pub authority: Signer<'info>,

    #[account(mut)]
    pub vault: Account<'info, Vault>,
}

impl<'info> RemoveTrustedAddress<'info> {
    pub fn handle(&mut self, wallet: Pubkey) -> Result<()> {
        let who = self.authority.key();
        require!(
            self.vault.is_owner(&who) || self.vault.is_guardian(&who),
            VetoError::Unauthorized
        );
        self.vault.remove_trusted(&wallet)?;
        emit!(TrustedAddressRemoved {
            vault: self.vault.key(),
            wallet,
            removed_by: who,
        });
        Ok(())
    }
}
