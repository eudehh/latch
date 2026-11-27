use anchor_lang::prelude::*;

#[error_code]
pub enum VetoError {
    // --- Authorization ---
    #[msg("Signer is not authorized for this action")]
    Unauthorized,
    #[msg("Guardian must be a different key from the owner")]
    GuardianIsOwner,

    // --- Vault state ---
    #[msg("Vault is frozen")]
    VaultFrozen,
    #[msg("Vault is not frozen")]
    VaultNotFrozen,

    // --- Policy configuration ---
    #[msg("Delay is outside the allowed range")]
    InvalidDelay,
    #[msg("Safe address must be set")]
    InvalidSafeAddress,
    #[msg("Too many trusted addresses")]
    TooManyTrustedAddresses,
    #[msg("Trusted address is already registered")]
    DuplicateTrustedAddress,
    #[msg("Trusted address is not registered")]
    TrustedAddressNotFound,
    #[msg("This change relaxes the policy and requires both owner and guardian")]
    PolicyRelaxation,
    #[msg("The update does not change anything")]
    NoPolicyChange,

    // --- Withdrawals ---
    #[msg("Amount must be greater than zero")]
    ZeroAmount,
    #[msg("Destination is not a trusted address")]
    UntrustedDestination,
    #[msg("Destination token account has the wrong mint")]
    MintMismatch,
    #[msg("Withdrawal exceeds the instant spending limit")]
    SpendingLimitExceeded,
    #[msg("Amount exceeds the vault's uncommitted balance")]
    InsufficientAvailableBalance,
    #[msg("Withdrawal request is not pending")]
    RequestNotPending,
    #[msg("Withdrawal request was invalidated by a policy change or freeze")]
    RequestStale,
    #[msg("Withdrawal timelock has not elapsed")]
    TimelockActive,
    #[msg("Strict mode requires guardian approval of this request")]
    ApprovalRequired,
    #[msg("Approval is only used in strict mode")]
    ApprovalNotRequired,
    #[msg("Destination does not match the request")]
    DestinationMismatch,

    // --- Arithmetic ---
    #[msg("Arithmetic overflow")]
    Overflow,

    // Appended (never inserted) so existing error codes keep their numbers.
    #[msg("The owner's own address cannot be a trusted destination")]
    OwnerCannotBeTrusted,
}
