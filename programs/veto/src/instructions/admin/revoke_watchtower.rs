use anchor_lang::prelude::*;

use crate::{error::VetoError, events::WatchtowerRevoked, state::Vault};

/// Owner or guardian alone — a misbehaving watchtower (DoS by freezing)
/// must be removable quickly.
#[derive(Accounts)]
pub struct RevokeWatchtower<'info> {
    pub authority: Signer<'info>,

    #[account(mut)]
    pub vault: Account<'info, Vault>,
}

impl<'info> RevokeWatchtower<'info> {
    pub fn handle(&mut self) -> Result<()> {
        let who = self.authority.key();
        require!(
            self.vault.is_owner(&who) || self.vault.is_guardian(&who),
            VetoError::Unauthorized
        );
        let watchtower = self
            .vault
            .watchtower
            .take()
            .ok_or(VetoError::NoPolicyChange)?;
        emit!(WatchtowerRevoked {
            vault: self.vault.key(),
            watchtower,
            revoked_by: who,
        });
        Ok(())
    }
}
