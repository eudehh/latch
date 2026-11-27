//! Test harness: an in-process SVM (LiteSVM) with the real compiled program,
//! the real SPL Token program, and a controllable clock. No validator needed.

#![allow(dead_code)]

use anchor_lang::{
    prelude::{AccountMeta, Pubkey},
    solana_program::instruction::Instruction,
    system_program, AccountDeserialize, InstructionData, ToAccountMetas,
};
use litesvm::LiteSVM;
use solana_account::Account;
use solana_clock::Clock;
use solana_keypair::Keypair;
use solana_message::{Message, VersionedMessage};
use solana_signer::Signer;
use solana_transaction::versioned::VersionedTransaction;
use veto::{
    constants::{MIN_DELAY_SECONDS, REQUEST_SEED, VAULT_SEED, VAULT_TOKENS_SEED},
    state::{Policy, SecurityMode, Vault, WithdrawalRequest},
    CreateVaultArgs,
};

pub const TOKEN_PROGRAM: Pubkey = anchor_spl::token::ID;
pub const DECIMALS: u8 = 6;
pub const ONE: u64 = 1_000_000; // 1 token
pub const DAILY_LIMIT: u64 = 100 * ONE;
pub const DELAY: i64 = MIN_DELAY_SECONDS;
pub const START_TIME: i64 = 1_800_000_000;

pub struct Env {
    pub svm: LiteSVM,
    pub payer: Keypair,
    pub mint: Pubkey,
}

impl Env {
    pub fn new() -> Self {
        let mut svm = LiteSVM::new();
        let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/veto.so"));
        svm.add_program(veto::ID, bytes).unwrap();

        let payer = Keypair::new();
        svm.airdrop(&payer.pubkey(), 100_000_000_000).unwrap();

        let mut env = Self {
            svm,
            payer,
            mint: Pubkey::default(),
        };
        env.mint = env.create_mint();
        env.set_time(START_TIME);
        env
    }

    // ---------- clock ----------

    pub fn now(&self) -> i64 {
        self.svm.get_sysvar::<Clock>().unix_timestamp
    }

    pub fn set_time(&mut self, unix_timestamp: i64) {
        let mut clock = self.svm.get_sysvar::<Clock>();
        clock.unix_timestamp = unix_timestamp;
        self.svm.set_sysvar(&clock);
    }

    pub fn warp(&mut self, seconds: i64) {
        let t = self.now() + seconds;
        self.set_time(t);
    }

    // ---------- accounts ----------

    pub fn funded_keypair(&mut self) -> Keypair {
        let kp = Keypair::new();
        self.svm.airdrop(&kp.pubkey(), 10_000_000_000).unwrap();
        kp
    }

    /// Writes an initialized SPL mint directly (82-byte layout).
    pub fn create_mint(&mut self) -> Pubkey {
        let mut data = vec![0u8; 82];
        // mint_authority: COption::None (all zero), supply at [36..44]
        data[36..44].copy_from_slice(&u64::MAX.to_le_bytes());
        data[44] = DECIMALS;
        data[45] = 1; // is_initialized
        self.put_token_program_account(data)
    }

    /// Writes an initialized SPL token account directly (165-byte layout).
    pub fn token_account(&mut self, mint: &Pubkey, owner: &Pubkey, amount: u64) -> Pubkey {
        let mut data = vec![0u8; 165];
        data[0..32].copy_from_slice(mint.as_ref());
        data[32..64].copy_from_slice(owner.as_ref());
        data[64..72].copy_from_slice(&amount.to_le_bytes());
        data[108] = 1; // AccountState::Initialized
        self.put_token_program_account(data)
    }

    fn put_token_program_account(&mut self, data: Vec<u8>) -> Pubkey {
        let address = Pubkey::new_unique();
        let lamports = self.svm.minimum_balance_for_rent_exemption(data.len());
        self.svm
            .set_account(
                address,
                Account {
                    lamports,
                    data,
                    owner: TOKEN_PROGRAM,
                    executable: false,
                    rent_epoch: 0,
                },
            )
            .unwrap();
        address
    }

    pub fn balance(&self, token_account: &Pubkey) -> u64 {
        let acc = self.svm.get_account(token_account).unwrap();
        u64::from_le_bytes(acc.data[64..72].try_into().unwrap())
    }

    pub fn vault(&self, vault: &Pubkey) -> Vault {
        let acc = self.svm.get_account(vault).expect("vault exists");
        Vault::try_deserialize(&mut acc.data.as_slice()).unwrap()
    }

    pub fn request(&self, request: &Pubkey) -> Option<WithdrawalRequest> {
        let acc = self.svm.get_account(request)?;
        if acc.data.is_empty() {
            return None; // closed
        }
        WithdrawalRequest::try_deserialize(&mut acc.data.as_slice()).ok()
    }

    // ---------- transactions ----------

    /// Sends a transaction paid by `self.payer`. On failure returns the program logs.
    pub fn send(&mut self, ixs: &[Instruction], signers: &[&Keypair]) -> Result<(), String> {
        let mut all: Vec<&Keypair> = vec![&self.payer];
        all.extend_from_slice(signers);
        let msg = Message::new_with_blockhash(
            ixs,
            Some(&self.payer.pubkey()),
            &self.svm.latest_blockhash(),
        );
        let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &all).unwrap();
        let res = self.svm.send_transaction(tx);
        // Fresh blockhash so an identical retry is a genuinely new transaction.
        self.svm.expire_blockhash();
        res.map(|_| ())
            .map_err(|e| format!("{:?}\n{}", e.err, e.meta.logs.join("\n")))
    }
}

/// Asserts the transaction failed with the given Anchor error name (e.g. "VaultFrozen").
#[track_caller]
pub fn assert_err(res: Result<(), String>, expected: &str) {
    match res {
        Ok(()) => panic!("expected failure `{expected}`, but transaction succeeded"),
        Err(logs) => assert!(
            logs.contains(expected),
            "expected `{expected}` in failure, got:\n{logs}"
        ),
    }
}

// ======================= fixtures =======================

pub struct Fixture {
    pub owner: Keypair,
    pub guardian: Keypair,
    pub vault: Pubkey,
    pub vault_tokens: Pubkey,
    pub owner_tokens: Pubkey,
    pub safe_wallet: Pubkey,
    pub safe_tokens: Pubkey,
    pub trusted_wallet: Pubkey,
    pub trusted_tokens: Pubkey,
    pub attacker_tokens: Pubkey,
}

pub fn vault_pda(owner: &Pubkey, mint: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[VAULT_SEED, owner.as_ref(), mint.as_ref()], &veto::ID).0
}

pub fn vault_tokens_pda(vault: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[VAULT_TOKENS_SEED, vault.as_ref()], &veto::ID).0
}

pub fn request_pda(vault: &Pubkey, nonce: u64) -> Pubkey {
    Pubkey::find_program_address(
        &[REQUEST_SEED, vault.as_ref(), &nonce.to_le_bytes()],
        &veto::ID,
    )
    .0
}

pub fn policy(safe: Pubkey, mode: SecurityMode) -> Policy {
    Policy {
        safe_address: safe,
        daily_limit: DAILY_LIMIT,
        delay_seconds: DELAY,
        mode,
    }
}

/// Creates a vault with one trusted wallet and deposits `deposit` tokens.
pub fn setup(env: &mut Env, mode: SecurityMode, deposit: u64) -> Fixture {
    let owner = env.funded_keypair();
    let guardian = env.funded_keypair();
    let mint = env.mint;
    let safe_wallet = Pubkey::new_unique();
    let trusted_wallet = Pubkey::new_unique();

    let f = Fixture {
        vault: vault_pda(&owner.pubkey(), &mint),
        vault_tokens: Pubkey::default(),
        owner_tokens: env.token_account(&mint, &owner.pubkey(), deposit),
        safe_tokens: env.token_account(&mint, &safe_wallet, 0),
        trusted_tokens: env.token_account(&mint, &trusted_wallet, 0),
        attacker_tokens: env.token_account(&mint, &Pubkey::new_unique(), 0),
        safe_wallet,
        trusted_wallet,
        owner,
        guardian,
    };
    let f = Fixture {
        vault_tokens: vault_tokens_pda(&f.vault),
        ..f
    };

    env.send(
        &[ix::create_vault(
            &f,
            mint,
            policy(safe_wallet, mode),
            vec![trusted_wallet],
        )],
        &[&f.owner, &f.guardian],
    )
    .expect("create_vault");
    if deposit > 0 {
        env.send(
            &[ix::deposit(
                &f,
                mint,
                &f.owner.pubkey(),
                f.owner_tokens,
                deposit,
            )],
            &[&f.owner],
        )
        .expect("deposit");
    }
    f
}

// ======================= instruction builders =======================

pub mod ix {
    use super::*;

    fn build(data: impl InstructionData, accounts: impl ToAccountMetas) -> Instruction {
        Instruction::new_with_bytes(veto::ID, &data.data(), accounts.to_account_metas(None))
    }

    pub fn create_vault(
        f: &Fixture,
        mint: Pubkey,
        policy: Policy,
        trusted: Vec<Pubkey>,
    ) -> Instruction {
        build(
            veto::instruction::CreateVault {
                args: CreateVaultArgs { policy, trusted },
            },
            veto::accounts::CreateVault {
                owner: f.owner.pubkey(),
                guardian: f.guardian.pubkey(),
                mint,
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                token_program: TOKEN_PROGRAM,
                system_program: system_program::ID,
            },
        )
    }

    pub fn deposit(
        f: &Fixture,
        mint: Pubkey,
        depositor: &Pubkey,
        source: Pubkey,
        amount: u64,
    ) -> Instruction {
        build(
            veto::instruction::Deposit { amount },
            veto::accounts::Deposit {
                depositor: *depositor,
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                source,
                mint,
                token_program: TOKEN_PROGRAM,
            },
        )
    }

    pub fn withdraw_trusted(
        f: &Fixture,
        mint: Pubkey,
        signer: &Pubkey,
        destination: Pubkey,
        amount: u64,
    ) -> Instruction {
        build(
            veto::instruction::WithdrawTrusted { amount },
            veto::accounts::WithdrawTrusted {
                owner: *signer,
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                destination,
                mint,
                token_program: TOKEN_PROGRAM,
            },
        )
    }

    pub fn request(
        f: &Fixture,
        signer: &Pubkey,
        request: Pubkey,
        destination: Pubkey,
        amount: u64,
    ) -> Instruction {
        build(
            veto::instruction::RequestWithdrawal { amount },
            veto::accounts::RequestWithdrawal {
                owner: *signer,
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                destination,
                request,
                system_program: system_program::ID,
            },
        )
    }

    pub fn approve(f: &Fixture, signer: &Pubkey, request: Pubkey) -> Instruction {
        build(
            veto::instruction::ApproveWithdrawal {},
            veto::accounts::ApproveWithdrawal {
                guardian: *signer,
                vault: f.vault,
                request,
            },
        )
    }

    pub fn execute(f: &Fixture, mint: Pubkey, request: Pubkey, destination: Pubkey) -> Instruction {
        build(
            veto::instruction::ExecuteWithdrawal {},
            veto::accounts::ExecuteWithdrawal {
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                request,
                destination,
                owner: f.owner.pubkey(),
                mint,
                token_program: TOKEN_PROGRAM,
            },
        )
    }

    pub fn cancel(f: &Fixture, signer: &Pubkey, request: Pubkey) -> Instruction {
        build(
            veto::instruction::CancelWithdrawal {},
            veto::accounts::CancelWithdrawal {
                authority: *signer,
                vault: f.vault,
                request,
                owner: f.owner.pubkey(),
            },
        )
    }

    pub fn add_trusted(
        f: &Fixture,
        owner: &Pubkey,
        guardian: &Pubkey,
        wallet: Pubkey,
    ) -> Instruction {
        build(
            veto::instruction::AddTrustedAddress { wallet },
            veto::accounts::AddTrustedAddress {
                owner: *owner,
                guardian: *guardian,
                vault: f.vault,
            },
        )
    }

    pub fn remove_trusted(f: &Fixture, signer: &Pubkey, wallet: Pubkey) -> Instruction {
        build(
            veto::instruction::RemoveTrustedAddress { wallet },
            veto::accounts::RemoveTrustedAddress {
                authority: *signer,
                vault: f.vault,
            },
        )
    }

    pub fn update_policy(
        f: &Fixture,
        owner: &Pubkey,
        guardian: &Pubkey,
        new_policy: Policy,
    ) -> Instruction {
        build(
            veto::instruction::UpdatePolicy { new_policy },
            veto::accounts::UpdatePolicy {
                owner: *owner,
                guardian: *guardian,
                vault: f.vault,
            },
        )
    }

    pub fn tighten_policy(f: &Fixture, signer: &Pubkey, new_policy: Policy) -> Instruction {
        build(
            veto::instruction::TightenPolicy { new_policy },
            veto::accounts::TightenPolicy {
                authority: *signer,
                vault: f.vault,
            },
        )
    }

    pub fn rotate_guardian(f: &Fixture, new_guardian: &Pubkey) -> Instruction {
        build(
            veto::instruction::RotateGuardian {},
            veto::accounts::RotateGuardian {
                owner: f.owner.pubkey(),
                guardian: f.guardian.pubkey(),
                new_guardian: *new_guardian,
                vault: f.vault,
            },
        )
    }

    pub fn authorize_watchtower(f: &Fixture, watchtower: Pubkey) -> Instruction {
        build(
            veto::instruction::AuthorizeWatchtower { watchtower },
            veto::accounts::AuthorizeWatchtower {
                owner: f.owner.pubkey(),
                guardian: f.guardian.pubkey(),
                vault: f.vault,
            },
        )
    }

    pub fn revoke_watchtower(f: &Fixture, signer: &Pubkey) -> Instruction {
        build(
            veto::instruction::RevokeWatchtower {},
            veto::accounts::RevokeWatchtower {
                authority: *signer,
                vault: f.vault,
            },
        )
    }

    pub fn freeze(f: &Fixture, signer: &Pubkey) -> Instruction {
        build(
            veto::instruction::Freeze {},
            veto::accounts::Freeze {
                authority: *signer,
                vault: f.vault,
            },
        )
    }

    pub fn freeze_all(signer: &Pubkey, vaults: &[Pubkey]) -> Instruction {
        let mut ix = build(
            veto::instruction::FreezeAll {},
            veto::accounts::FreezeAll { authority: *signer },
        );
        ix.accounts
            .extend(vaults.iter().map(|v| AccountMeta::new(*v, false)));
        ix
    }

    pub fn unfreeze(f: &Fixture, signer: &Pubkey, revoke_watchtower: bool) -> Instruction {
        build(
            veto::instruction::Unfreeze { revoke_watchtower },
            veto::accounts::Unfreeze {
                guardian: *signer,
                vault: f.vault,
            },
        )
    }

    pub fn rescue(
        f: &Fixture,
        mint: Pubkey,
        signer: &Pubkey,
        safe_destination: Pubkey,
    ) -> Instruction {
        build(
            veto::instruction::Rescue {},
            veto::accounts::Rescue {
                guardian: *signer,
                vault: f.vault,
                vault_token_account: f.vault_tokens,
                safe_destination,
                mint,
                token_program: TOKEN_PROGRAM,
            },
        )
    }
}
