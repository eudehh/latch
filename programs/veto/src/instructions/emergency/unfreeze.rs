use anchor_lang::prelude::*;

use crate::{error::VetoError, events::VaultUnfrozen, state::Vault};

/// Guardian only. Requests killed by the freeze stay dead. Optionally revokes
/// the watchtower in the same step (e.g. the freeze was a compromised-watchtower DoS).
#[derive(Accounts)]
pub struct Unfreeze<'info> {
    pub guardian: Signer<'info>,

    #[account(mut, has_one = guardian @ VetoError::Unauthorized)]
    pub vault: Account<'info, Vault>,
}

impl<'info> Unfreeze<'info> {
    pub fn handle(&mut self, revoke_watchtower: bool) -> Result<()> {
        self.vault.unfreeze()?;
        let watchtower_revoked = revoke_watchtower && self.vault.watchtower.take().is_some();

        emit!(VaultUnfrozen {
            vault: self.vault.key(),
            watchtower_revoked,
        });
        Ok(())
    }
}
