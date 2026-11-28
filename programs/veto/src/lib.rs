//! Latch (code name Veto) — self-custody with a freeze button.
//!
//! Funds live in a vault PDA. The owner's wallet signs, but the program enforces
//! destination, spending and timing rules that an owner signature alone cannot bypass.
//!
//! Layout:
//! - `state/`        account types + pure domain rules (unit-tested, no VM needed)
//! - `instructions/` account validation + thin orchestration, grouped by context
//! - `events`        the public interface for off-chain services (Watchtower)
//! - `token`         the single code path that moves tokens out of a vault

pub mod constants;
pub mod error;
pub mod events;
pub mod instructions;
pub mod state;
pub mod token;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1");

#[program]
pub mod veto {
    use super::*;

    // ----- vault -----

    pub fn create_vault(ctx: Context<CreateVault>, args: CreateVaultArgs) -> Result<()> {
        ctx.accounts.handle(args, &ctx.bumps)
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        ctx.accounts.handle(amount)
    }

    // ----- withdrawal -----

    pub fn withdraw_trusted(ctx: Context<WithdrawTrusted>, amount: u64) -> Result<()> {
        ctx.accounts.handle(amount)
    }

    pub fn request_withdrawal(ctx: Context<RequestWithdrawal>, amount: u64) -> Result<()> {
        ctx.accounts.handle(amount, &ctx.bumps)
    }

    pub fn approve_withdrawal(ctx: Context<ApproveWithdrawal>) -> Result<()> {
        ctx.accounts.handle()
    }

    pub fn execute_withdrawal(ctx: Context<ExecuteWithdrawal>) -> Result<()> {
        ctx.accounts.handle()
    }

    pub fn cancel_withdrawal(ctx: Context<CancelWithdrawal>) -> Result<()> {
        ctx.accounts.handle()
    }

    // ----- policy -----

    pub fn add_trusted_address(ctx: Context<AddTrustedAddress>, wallet: Pubkey) -> Result<()> {
        ctx.accounts.handle(wallet)
    }

    pub fn remove_trusted_address(
        ctx: Context<RemoveTrustedAddress>,
        wallet: Pubkey,
    ) -> Result<()> {
        ctx.accounts.handle(wallet)
    }

    pub fn update_policy(ctx: Context<UpdatePolicy>, new_policy: Policy) -> Result<()> {
        ctx.accounts.handle(new_policy)
    }

    pub fn tighten_policy(ctx: Context<TightenPolicy>, new_policy: Policy) -> Result<()> {
        ctx.accounts.handle(new_policy)
    }

    pub fn rotate_guardian(ctx: Context<RotateGuardian>) -> Result<()> {
        ctx.accounts.handle()
    }

    pub fn authorize_watchtower(
        ctx: Context<AuthorizeWatchtower>,
        watchtower: Pubkey,
    ) -> Result<()> {
        ctx.accounts.handle(watchtower)
    }

    pub fn revoke_watchtower(ctx: Context<RevokeWatchtower>) -> Result<()> {
        ctx.accounts.handle()
    }

    // ----- emergency -----

    pub fn freeze(ctx: Context<Freeze>) -> Result<()> {
        ctx.accounts.handle()
    }

    pub fn freeze_all<'info>(ctx: Context<'info, FreezeAll<'info>>) -> Result<()> {
        ctx.accounts.handle(ctx.remaining_accounts)
    }

    pub fn unfreeze(ctx: Context<Unfreeze>, revoke_watchtower: bool) -> Result<()> {
        ctx.accounts.handle(revoke_watchtower)
    }

    pub fn rescue(ctx: Context<Rescue>) -> Result<()> {
        ctx.accounts.handle()
    }
}
