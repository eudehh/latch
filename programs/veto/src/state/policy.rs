//! Pure policy rules. No account access, no CPI — just data and decisions,
//! so every rule here is unit-testable without a validator.

use anchor_lang::prelude::*;

use crate::{constants::*, error::VetoError};

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum SecurityMode {
    /// After the timelock, a pending withdrawal executes unless canceled or frozen.
    Standard,
    /// Delayed withdrawals also need explicit guardian approval. Silence is not approval.
    Strict,
}

impl SecurityMode {
    /// Higher = stricter. Used to detect relaxations.
    fn strictness(self) -> u8 {
        match self {
            SecurityMode::Standard => 0,
            SecurityMode::Strict => 1,
        }
    }
}

/// The withdrawal policy of a vault.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub struct Policy {
    /// Wallet that owns the token account rescued funds go to. Only the guardian can rescue, and only here.
    pub safe_address: Pubkey,
    /// Max cumulative amount (base units) of instant trusted withdrawals per spending window.
    pub daily_limit: u64,
    /// Minimum time between `request_withdrawal` and `execute_withdrawal`.
    pub delay_seconds: i64,
    pub mode: SecurityMode,
}

impl Policy {
    pub fn validate(&self) -> Result<()> {
        require!(
            (MIN_DELAY_SECONDS..=MAX_DELAY_SECONDS).contains(&self.delay_seconds),
            VetoError::InvalidDelay
        );
        require!(
            self.safe_address != Pubkey::default(),
            VetoError::InvalidSafeAddress
        );
        Ok(())
    }

    /// True if `self` weakens any protection compared to `current`.
    /// Relaxations need both owner and guardian signatures.
    pub fn is_relaxation_of(&self, current: &Policy) -> bool {
        self.daily_limit > current.daily_limit
            || self.delay_seconds < current.delay_seconds
            || self.mode.strictness() < current.mode.strictness()
            // Moving the recovery destination is always treated as sensitive.
            || self.safe_address != current.safe_address
    }
}

/// Fixed spending window for cumulative instant-withdrawal limits.
#[derive(
    AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, Default, InitSpace,
)]
pub struct SpendingWindow {
    pub started_at: i64,
    pub spent: u64,
}

impl SpendingWindow {
    /// Starts a new window if the current one has elapsed.
    pub fn roll(&mut self, now: i64) {
        if now.saturating_sub(self.started_at) >= SPENDING_WINDOW_SECONDS {
            self.started_at = now;
            self.spent = 0;
        }
    }

    pub fn remaining(&self, limit: u64) -> u64 {
        limit.saturating_sub(self.spent)
    }

    /// Records an instant withdrawal, enforcing the limit.
    pub fn spend_within(&mut self, amount: u64, limit: u64, now: i64) -> Result<()> {
        self.roll(now);
        require!(
            amount <= self.remaining(limit),
            VetoError::SpendingLimitExceeded
        );
        self.spent = self.spent.checked_add(amount).ok_or(VetoError::Overflow)?;
        Ok(())
    }

    /// Records a delayed withdrawal. Never fails: it already passed the timelock,
    /// but it still eats into instant capacity so delayed + instant can't be combined
    /// to exceed the limit within one window.
    pub fn record(&mut self, amount: u64, now: i64) {
        self.roll(now);
        self.spent = self.spent.saturating_add(amount);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn policy() -> Policy {
        Policy {
            safe_address: Pubkey::new_unique(),
            daily_limit: 100,
            delay_seconds: MIN_DELAY_SECONDS,
            mode: SecurityMode::Strict,
        }
    }

    #[test]
    fn validate_rejects_short_and_long_delays() {
        let mut p = policy();
        p.delay_seconds = MIN_DELAY_SECONDS - 1;
        assert!(p.validate().is_err());
        p.delay_seconds = MAX_DELAY_SECONDS + 1;
        assert!(p.validate().is_err());
        p.delay_seconds = MAX_DELAY_SECONDS;
        assert!(p.validate().is_ok());
    }

    #[test]
    fn validate_rejects_default_safe_address() {
        let mut p = policy();
        p.safe_address = Pubkey::default();
        assert!(p.validate().is_err());
    }

    #[test]
    fn detects_each_kind_of_relaxation() {
        let base = policy();

        let mut higher_limit = base;
        higher_limit.daily_limit += 1;
        assert!(higher_limit.is_relaxation_of(&base));

        let mut shorter_delay = base;
        shorter_delay.delay_seconds = base.delay_seconds + 10;
        let mut back = shorter_delay;
        back.delay_seconds = base.delay_seconds;
        assert!(back.is_relaxation_of(&shorter_delay));

        let mut weaker_mode = base;
        weaker_mode.mode = SecurityMode::Standard;
        assert!(weaker_mode.is_relaxation_of(&base));

        let mut new_safe = base;
        new_safe.safe_address = Pubkey::new_unique();
        assert!(new_safe.is_relaxation_of(&base));
    }

    #[test]
    fn tightening_is_not_relaxation() {
        let base = policy();
        let mut tighter = base;
        tighter.daily_limit = 10;
        tighter.delay_seconds = base.delay_seconds * 2;
        assert!(!tighter.is_relaxation_of(&base));
    }

    #[test]
    fn window_enforces_cumulative_limit() {
        let mut w = SpendingWindow::default();
        w.spend_within(60, 100, 1_000).unwrap();
        w.spend_within(40, 100, 1_001).unwrap();
        // Splitting into small pieces doesn't help: the limit is cumulative.
        assert!(w.spend_within(1, 100, 1_002).is_err());
    }

    #[test]
    fn window_resets_after_elapsed() {
        let mut w = SpendingWindow::default();
        w.spend_within(100, 100, 1_000).unwrap();
        w.spend_within(100, 100, 1_000 + SPENDING_WINDOW_SECONDS)
            .unwrap();
    }

    #[test]
    fn delayed_withdrawals_consume_instant_capacity() {
        let mut w = SpendingWindow::default();
        w.record(90, 1_000);
        assert!(w.spend_within(20, 100, 1_001).is_err());
        w.spend_within(10, 100, 1_001).unwrap();
    }
}
