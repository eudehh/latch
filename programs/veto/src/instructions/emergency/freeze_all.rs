use anchor_lang::prelude::*;

use crate::{error::VetoError, events::VaultFrozen, state::Vault};

/// "One guardian, many wallets": freezes every vault passed as a writable
/// remaining account, atomically. All-or-nothing: if the signer isn't a
/// defender of ANY listed vault, the whole transaction fails — the caller
/// learns about the bad input instead of getting a silent partial freeze.
///
/// Batch size is bounded by Solana's transaction limits (account count / size);
/// larger sets are split across transactions by the client.
#[derive(Accounts)]
pub struct FreezeAll<'info> {
    pub authority: Signer<'info>,
}

impl<'info> FreezeAll<'info> {
    pub fn handle(&self, vaults: &'info [AccountInfo<'info>]) -> Result<()> {
        require!(!vaults.is_empty(), VetoError::NoPolicyChange);
        let who = self.authority.key();

        for info in vaults {
            require!(info.is_writable, VetoError::Unauthorized);
            // `try_from` checks the owner program and the account discriminator.
            let mut vault = Account::<Vault>::try_from(info)?;
            require!(vault.can_defend(&who), VetoError::Unauthorized);

            if vault.freeze()? {
                emit!(VaultFrozen {
                    vault: info.key(),
                    frozen_by: who,
                });
            }
            vault.exit(&crate::ID)?;
        }
        Ok(())
    }
}
