use anchor_lang::prelude::*;

use crate::{
    error::VetoError,
    instructions::admin::update_policy::apply_policy,
    state::{Policy, Vault},
};

/// Strictly-tightening change (lower limit, longer delay, strict mode): owner or guardian alone.
#[derive(Accounts)]
pub struct TightenPolicy<'info> {
    pub authority: Signer<'info>,

    #[account(mut)]
    pub vault: Account<'info, Vault>,
}

impl<'info> TightenPolicy<'info> {
    pub fn handle(&mut self, new_policy: Policy) -> Result<()> {
        let who = self.authority.key();
        require!(
            self.vault.is_owner(&who) || self.vault.is_guardian(&who),
            VetoError::Unauthorized
        );
        require!(
            !new_policy.is_relaxation_of(&self.vault.policy),
            VetoError::PolicyRelaxation
        );
        apply_policy(&mut self.vault, new_policy, who)
    }
}
