use anchor_lang::prelude::*;

use crate::{error::VetoError, events::WatchtowerRevoked, state::Vault};

/// Guardian only.
///
/// The owner used to be able to revoke too, but a stolen owner key could then
/// switch off auto-freeze before requesting a withdrawal. Removing the
/// watchtower now needs the guardian: either here, or atomically with
/// `unfreeze(revoke_watchtower = true)` after a watchtower-caused freeze.
#[derive(Accounts)]
pub struct RevokeWatchtower<'info> {
    pub guardian: Signer<'info>,

    #[account(mut, has_one = guardian @ VetoError::Unauthorized)]
    pub vault: Account<'info, Vault>,
}

impl<'info> RevokeWatchtower<'info> {
    pub fn handle(&mut self) -> Result<()> {
        let watchtower = self
            .vault
            .watchtower
            .take()
            .ok_or(VetoError::NoPolicyChange)?;
        emit!(WatchtowerRevoked {
            vault: self.vault.key(),
            watchtower,
            revoked_by: self.guardian.key(),
        });
        Ok(())
    }
}
