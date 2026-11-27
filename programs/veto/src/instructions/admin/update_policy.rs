use anchor_lang::prelude::*;

use crate::{
    error::VetoError,
    events::PolicyUpdated,
    state::{Policy, Vault},
};

/// Any policy change, including relaxations: owner + guardian.
#[derive(Accounts)]
pub struct UpdatePolicy<'info> {
    pub owner: Signer<'info>,
    pub guardian: Signer<'info>,

    #[account(
        mut,
        has_one = owner @ VetoError::Unauthorized,
        has_one = guardian @ VetoError::Unauthorized,
    )]
    pub vault: Account<'info, Vault>,
}

impl<'info> UpdatePolicy<'info> {
    pub fn handle(&mut self, new_policy: Policy) -> Result<()> {
        let updated_by = self.owner.key();
        apply_policy(&mut self.vault, new_policy, updated_by)
    }
}

/// Shared by `update_policy` and `tighten_policy`; callers enforce who may sign.
pub(crate) fn apply_policy(
    vault: &mut Account<Vault>,
    new_policy: Policy,
    updated_by: Pubkey,
) -> Result<()> {
    new_policy.validate()?;
    require!(new_policy != vault.policy, VetoError::NoPolicyChange);

    let old = vault.policy;
    vault.policy = new_policy;
    vault.invalidate_pending_requests()?;

    emit!(PolicyUpdated {
        vault: vault.key(),
        old,
        new: new_policy,
        updated_by,
        policy_version: vault.policy_version,
    });
    Ok(())
}
