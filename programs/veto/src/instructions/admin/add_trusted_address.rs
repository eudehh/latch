use anchor_lang::prelude::*;

use crate::{error::VetoError, events::TrustedAddressAdded, state::Vault};

/// Relaxation: owner + guardian.
#[derive(Accounts)]
pub struct AddTrustedAddress<'info> {
    pub owner: Signer<'info>,
    pub guardian: Signer<'info>,

    #[account(
        mut,
        has_one = owner @ VetoError::Unauthorized,
        has_one = guardian @ VetoError::Unauthorized,
    )]
    pub vault: Account<'info, Vault>,
}

impl<'info> AddTrustedAddress<'info> {
    pub fn handle(&mut self, wallet: Pubkey) -> Result<()> {
        self.vault.add_trusted(wallet)?;
        emit!(TrustedAddressAdded {
            vault: self.vault.key(),
            wallet,
        });
        Ok(())
    }
}
