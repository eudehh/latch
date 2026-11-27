use anchor_lang::prelude::*;

use crate::error::VetoError;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum RequestStatus {
    Pending,
    /// Guardian approved (strict mode). Still subject to the timelock.
    Approved,
}

/// A delayed withdrawal. Every field is fixed at creation — nothing can redirect it.
/// The account is closed when executed or canceled, so it can't be replayed;
/// the per-vault nonce means its PDA address is never reused either.
#[account]
#[derive(InitSpace, Debug)]
pub struct WithdrawalRequest {
    pub vault: Pubkey,
    pub nonce: u64,
    pub mint: Pubkey,
    /// Destination token account.
    pub destination: Pubkey,
    pub amount: u64,
    /// The vault's policy version at creation. If the vault's version moves
    /// (freeze, policy change), this request is dead forever.
    pub policy_version: u64,
    pub requested_at: i64,
    pub executable_at: i64,
    pub status: RequestStatus,
    pub bump: u8,
}

impl WithdrawalRequest {
    pub fn is_current(&self, vault_policy_version: u64) -> bool {
        self.policy_version == vault_policy_version
    }

    pub fn require_current(&self, vault_policy_version: u64) -> Result<()> {
        require!(
            self.is_current(vault_policy_version),
            VetoError::RequestStale
        );
        Ok(())
    }

    pub fn approve(&mut self) -> Result<()> {
        require!(
            self.status == RequestStatus::Pending,
            VetoError::RequestNotPending
        );
        self.status = RequestStatus::Approved;
        Ok(())
    }

    pub fn require_executable(&self, now: i64, approval_required: bool) -> Result<()> {
        require!(now >= self.executable_at, VetoError::TimelockActive);
        if approval_required {
            require!(
                self.status == RequestStatus::Approved,
                VetoError::ApprovalRequired
            );
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request() -> WithdrawalRequest {
        WithdrawalRequest {
            vault: Pubkey::new_unique(),
            nonce: 0,
            mint: Pubkey::new_unique(),
            destination: Pubkey::new_unique(),
            amount: 10,
            policy_version: 3,
            requested_at: 100,
            executable_at: 200,
            status: RequestStatus::Pending,
            bump: 255,
        }
    }

    #[test]
    fn stale_after_version_change() {
        let r = request();
        assert!(r.require_current(3).is_ok());
        assert!(r.require_current(4).is_err());
    }

    #[test]
    fn timelock_and_approval() {
        let mut r = request();
        assert!(r.require_executable(199, false).is_err());
        assert!(r.require_executable(200, false).is_ok());
        assert!(r.require_executable(200, true).is_err());
        r.approve().unwrap();
        assert!(r.require_executable(200, true).is_ok());
        // Approval does not bypass the timelock.
        assert!(r.require_executable(199, true).is_err());
    }

    #[test]
    fn cannot_approve_twice() {
        let mut r = request();
        r.approve().unwrap();
        assert!(r.approve().is_err());
    }
}
