use anchor_lang::prelude::*;

use crate::{error::VetoError, events::GuardianRotated, state::Vault};

/// Owner + current guardian + new guardian all sign. The new guardian signing
/// proves the key is live. (Recovery from a LOST guardian is out of scope for
/// the MVP: there is deliberately no unilateral owner bypass.)
#[derive(Accounts)]
pub struct RotateGuardian<'info> {
    pub owner: Signer<'info>,
    pub guardian: Signer<'info>,
    pub new_guardian: Signer<'info>,

    #[account(
        mut,
        has_one = owner @ VetoError::Unauthorized,
        has_one = guardian @ VetoError::Unauthorized,
    )]
    pub vault: Account<'info, Vault>,
}

impl<'info> RotateGuardian<'info> {
    pub fn handle(&mut self) -> Result<()> {
        let new_guardian = self.new_guardian.key();
        require_keys_neq!(new_guardian, self.vault.owner, VetoError::GuardianIsOwner);
        require_keys_neq!(new_guardian, self.vault.guardian, VetoError::NoPolicyChange);

        let old_guardian = self.vault.guardian;
        self.vault.guardian = new_guardian;
        // Approvals given by the old guardian must not survive the rotation.
        self.vault.invalidate_pending_requests()?;

        emit!(GuardianRotated {
            vault: self.vault.key(),
            old_guardian,
            new_guardian,
        });
        Ok(())
    }
}
