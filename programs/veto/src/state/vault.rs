use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::VetoError,
    state::{Policy, SecurityMode, SpendingWindow},
};

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum VaultStatus {
    Active,
    Frozen,
}

/// A protected vault for a single mint. Seeds: `[VAULT_SEED, owner, mint]`.
///
/// Scalability: every vault is an independent account with no shared global state,
/// so the Solana runtime can process instructions on different vaults in parallel.
#[account]
#[derive(InitSpace, Debug)]
pub struct Vault {
    pub owner: Pubkey,
    pub guardian: Pubkey,
    /// Optional restricted key that may only freeze and cancel (opt-in by owner + guardian).
    pub watchtower: Option<Pubkey>,
    pub mint: Pubkey,
    /// PDA token account holding the funds; its authority is this vault PDA.
    pub token_account: Pubkey,
    pub policy: Policy,
    /// Wallets (token-account authorities) eligible for instant withdrawals.
    #[max_len(MAX_TRUSTED_ADDRESSES)]
    pub trusted: Vec<Pubkey>,
    pub status: VaultStatus,
    /// Bumped by every freeze, unfreeze, and security-relevant change. Pending
    /// requests carry the version they were created under; a mismatch kills them.
    pub policy_version: u64,
    pub window: SpendingWindow,
    /// Sum of amounts in live (current-version) pending requests. Prevents
    /// requesting more than the vault holds across concurrent requests.
    pub outstanding: u64,
    pub next_request_nonce: u64,
    pub bump: u8,
    pub token_account_bump: u8,
}

impl Vault {
    // ---------- Roles ----------

    pub fn is_owner(&self, key: &Pubkey) -> bool {
        self.owner == *key
    }

    pub fn is_guardian(&self, key: &Pubkey) -> bool {
        self.guardian == *key
    }

    pub fn is_watchtower(&self, key: &Pubkey) -> bool {
        self.watchtower.as_ref() == Some(key)
    }

    /// Who may freeze or cancel: any of the three roles.
    pub fn can_defend(&self, key: &Pubkey) -> bool {
        self.is_owner(key) || self.is_guardian(key) || self.is_watchtower(key)
    }

    // ---------- State ----------

    pub fn require_active(&self) -> Result<()> {
        require!(self.status == VaultStatus::Active, VetoError::VaultFrozen);
        Ok(())
    }

    pub fn require_frozen(&self) -> Result<()> {
        require!(
            self.status == VaultStatus::Frozen,
            VetoError::VaultNotFrozen
        );
        Ok(())
    }

    /// Kills every pending request. Called on freeze, unfreeze and policy changes.
    pub fn invalidate_pending_requests(&mut self) -> Result<()> {
        self.policy_version = self
            .policy_version
            .checked_add(1)
            .ok_or(VetoError::Overflow)?;
        self.outstanding = 0;
        Ok(())
    }

    /// Idempotent: freezing a frozen vault is a no-op (returns false), so batch
    /// freezes and racing watchtower/guardian freezes never fail each other.
    pub fn freeze(&mut self) -> Result<bool> {
        if self.status == VaultStatus::Frozen {
            return Ok(false);
        }
        self.status = VaultStatus::Frozen;
        self.invalidate_pending_requests()?;
        Ok(true)
    }

    pub fn unfreeze(&mut self) -> Result<()> {
        self.require_frozen()?;
        self.status = VaultStatus::Active;
        // Requests killed by the freeze stay dead: bump again so nothing that
        // might have been created at the frozen version could come back.
        self.invalidate_pending_requests()
    }

    pub fn approval_required(&self) -> bool {
        self.policy.mode == SecurityMode::Strict
    }

    // ---------- Trusted destinations ----------

    pub fn is_trusted(&self, wallet: &Pubkey) -> bool {
        self.trusted.contains(wallet)
    }

    pub fn add_trusted(&mut self, wallet: Pubkey) -> Result<()> {
        // A stolen owner key controls the owner address, so trusting it would let
        // the attacker drain the daily limit to themselves.
        require_keys_neq!(wallet, self.owner, VetoError::OwnerCannotBeTrusted);
        require!(
            !self.is_trusted(&wallet),
            VetoError::DuplicateTrustedAddress
        );
        require!(
            self.trusted.len() < MAX_TRUSTED_ADDRESSES as usize,
            VetoError::TooManyTrustedAddresses
        );
        self.trusted.push(wallet);
        self.invalidate_pending_requests()
    }

    pub fn remove_trusted(&mut self, wallet: &Pubkey) -> Result<()> {
        let idx = self
            .trusted
            .iter()
            .position(|w| w == wallet)
            .ok_or(VetoError::TrustedAddressNotFound)?;
        self.trusted.swap_remove(idx);
        self.invalidate_pending_requests()
    }

    pub fn validate_trusted_list(list: &[Pubkey], owner: &Pubkey) -> Result<()> {
        require!(!list.contains(owner), VetoError::OwnerCannotBeTrusted);
        require!(
            list.len() <= MAX_TRUSTED_ADDRESSES as usize,
            VetoError::TooManyTrustedAddresses
        );
        for (i, a) in list.iter().enumerate() {
            require!(!list[..i].contains(a), VetoError::DuplicateTrustedAddress);
        }
        Ok(())
    }

    // ---------- Balances ----------

    /// Balance not already committed to pending requests.
    pub fn available(&self, balance: u64) -> u64 {
        balance.saturating_sub(self.outstanding)
    }

    pub fn require_available(&self, amount: u64, balance: u64) -> Result<()> {
        require!(amount > 0, VetoError::ZeroAmount);
        require!(
            amount <= self.available(balance),
            VetoError::InsufficientAvailableBalance
        );
        Ok(())
    }

    // ---------- Withdrawal flows ----------

    /// Instant path: trusted destination, within the cumulative limit, uncommitted funds only.
    pub fn authorize_instant(&mut self, amount: u64, balance: u64, now: i64) -> Result<()> {
        self.require_active()?;
        self.require_available(amount, balance)?;
        self.window
            .spend_within(amount, self.policy.daily_limit, now)
    }

    /// Delayed path: reserves funds and returns (nonce, executable_at).
    pub fn open_request(&mut self, amount: u64, balance: u64, now: i64) -> Result<(u64, i64)> {
        self.require_active()?;
        self.require_available(amount, balance)?;
        self.outstanding = self
            .outstanding
            .checked_add(amount)
            .ok_or(VetoError::Overflow)?;
        let nonce = self.next_request_nonce;
        self.next_request_nonce = nonce.checked_add(1).ok_or(VetoError::Overflow)?;
        let executable_at = now
            .checked_add(self.policy.delay_seconds)
            .ok_or(VetoError::Overflow)?;
        Ok((nonce, executable_at))
    }

    /// Releases the reservation of a live request (cancel or execute).
    /// Stale requests were already released when the version moved.
    pub fn release_request(&mut self, amount: u64, request_version: u64) {
        if request_version == self.policy_version {
            self.outstanding = self.outstanding.saturating_sub(amount);
        }
    }

    pub fn settle_request(&mut self, amount: u64, request_version: u64, now: i64) {
        self.release_request(amount, request_version);
        self.window.record(amount, now);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn vault() -> Vault {
        Vault {
            owner: Pubkey::new_unique(),
            guardian: Pubkey::new_unique(),
            watchtower: None,
            mint: Pubkey::new_unique(),
            token_account: Pubkey::new_unique(),
            policy: Policy {
                safe_address: Pubkey::new_unique(),
                daily_limit: 100,
                delay_seconds: MIN_DELAY_SECONDS,
                mode: SecurityMode::Standard,
            },
            trusted: vec![],
            status: VaultStatus::Active,
            policy_version: 0,
            window: SpendingWindow::default(),
            outstanding: 0,
            next_request_nonce: 0,
            bump: 255,
            token_account_bump: 255,
        }
    }

    #[test]
    fn requests_cannot_overcommit_balance() {
        let mut v = vault();
        v.open_request(600, 1_000, 0).unwrap();
        v.open_request(400, 1_000, 0).unwrap();
        assert!(v.open_request(1, 1_000, 0).is_err());
        // Instant withdrawals also can't dip into reserved funds.
        assert!(v.authorize_instant(1, 1_000, 0).is_err());
    }

    #[test]
    fn nonces_are_unique_and_monotonic() {
        let mut v = vault();
        let (a, _) = v.open_request(1, 10, 0).unwrap();
        let (b, _) = v.open_request(1, 10, 0).unwrap();
        assert_eq!((a, b), (0, 1));
    }

    #[test]
    fn freeze_releases_reservations_and_unfreeze_does_not_revive() {
        let mut v = vault();
        v.open_request(500, 1_000, 0).unwrap();
        let version_at_request = v.policy_version;

        assert!(v.freeze().unwrap());
        assert_eq!(v.outstanding, 0);
        assert!(!v.freeze().unwrap(), "second freeze is a no-op");
        assert!(
            v.open_request(1, 1_000, 0).is_err(),
            "frozen vault rejects requests"
        );

        v.unfreeze().unwrap();
        assert_ne!(v.policy_version, version_at_request);

        // Releasing the dead request must not corrupt fresh accounting.
        v.open_request(300, 1_000, 0).unwrap();
        v.release_request(500, version_at_request);
        assert_eq!(v.outstanding, 300);
    }

    #[test]
    fn trusted_list_changes_bump_version() {
        let mut v = vault();
        let w = Pubkey::new_unique();
        v.add_trusted(w).unwrap();
        assert_eq!(v.policy_version, 1);
        assert!(v.add_trusted(w).is_err());
        v.remove_trusted(&w).unwrap();
        assert_eq!(v.policy_version, 2);
        assert!(v.remove_trusted(&w).is_err());
    }

    #[test]
    fn trusted_list_is_bounded() {
        let list: Vec<Pubkey> = (0..=MAX_TRUSTED_ADDRESSES)
            .map(|_| Pubkey::new_unique())
            .collect();
        let owner = Pubkey::new_unique();
        assert!(Vault::validate_trusted_list(&list, &owner).is_err());
        assert!(
            Vault::validate_trusted_list(&list[..MAX_TRUSTED_ADDRESSES as usize], &owner).is_ok()
        );
        let dup = vec![list[0], list[0]];
        assert!(Vault::validate_trusted_list(&dup, &owner).is_err());
    }

    #[test]
    fn owner_can_never_be_trusted() {
        let mut v = vault();
        let owner = v.owner;
        assert!(Vault::validate_trusted_list(&[owner], &owner).is_err());
        assert!(v.add_trusted(owner).is_err());
        assert_eq!(
            v.policy_version, 0,
            "rejected change must not bump the version"
        );
    }

    #[test]
    fn defender_roles() {
        let mut v = vault();
        let wt = Pubkey::new_unique();
        assert!(!v.can_defend(&wt));
        v.watchtower = Some(wt);
        assert!(v.can_defend(&wt));
        assert!(v.can_defend(&v.owner.clone()));
        assert!(v.can_defend(&v.guardian.clone()));
        assert!(!v.can_defend(&Pubkey::new_unique()));
    }
}
