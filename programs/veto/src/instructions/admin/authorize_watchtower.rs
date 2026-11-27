use anchor_lang::prelude::*;

use crate::{error::VetoError, events::WatchtowerAuthorized, state::Vault};

/// Explicit opt-in to auto-defense: owner + guardian.
/// The watchtower key can ONLY freeze and cancel; it can never move funds,
/// approve, unfreeze or change policy.
#[derive(Accounts)]
pub struct AuthorizeWatchtower<'info> {
    pub owner: Signer<'info>,
    pub guardian: Signer<'info>,

    #[account(
        mut,
        has_one = owner @ VetoError::Unauthorized,
        has_one = guardian @ VetoError::Unauthorized,
    )]
    pub vault: Account<'info, Vault>,
}

impl<'info> AuthorizeWatchtower<'info> {
    pub fn handle(&mut self, watchtower: Pubkey) -> Result<()> {
        require!(
            self.vault.watchtower != Some(watchtower),
            VetoError::NoPolicyChange
        );
        self.vault.watchtower = Some(watchtower);
        emit!(WatchtowerAuthorized {
            vault: self.vault.key(),
            watchtower,
        });
        Ok(())
    }
}
