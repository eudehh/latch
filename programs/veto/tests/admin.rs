//! Policy administration: weakening needs both keys; strengthening needs one.

mod common;

use common::*;
use solana_signer::Signer;
use veto::state::SecurityMode;

#[test]
fn stolen_owner_key_cannot_whitelist_attacker() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let owner = f.owner.pubkey();
    let attacker_wallet = solana_keypair::Keypair::new().pubkey();

    // Owner passes itself as "guardian": has_one guardian rejects it.
    let res = env.send(
        &[ix::add_trusted(&f, &owner, &owner, attacker_wallet)],
        &[&f.owner],
    );
    assert_err(res, "Unauthorized");
    assert!(!env.vault(&f.vault).is_trusted(&attacker_wallet));
}

#[test]
fn owner_and_guardian_together_can_add_trusted() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let new_wallet = solana_keypair::Keypair::new().pubkey();
    let new_tokens = env.token_account(&mint, &new_wallet, 0);

    env.send(
        &[ix::add_trusted(&f, &owner, &guardian, new_wallet)],
        &[&f.owner, &f.guardian],
    )
    .unwrap();
    env.send(
        &[ix::withdraw_trusted(&f, mint, &owner, new_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
}

#[test]
fn owner_alone_can_remove_trusted() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    env.send(
        &[ix::remove_trusted(&f, &owner, f.trusted_wallet)],
        &[&f.owner],
    )
    .unwrap();
    assert_err(
        env.send(
            &[ix::withdraw_trusted(
                &f,
                mint,
                &owner,
                f.trusted_tokens,
                ONE,
            )],
            &[&f.owner],
        ),
        "UntrustedDestination",
    );
}

#[test]
fn owner_alone_cannot_relax_policy() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Strict, 0);
    let owner = f.owner.pubkey();
    let current = env.vault(&f.vault).policy;

    let mut higher_limit = current;
    higher_limit.daily_limit *= 10;
    assert_err(
        env.send(&[ix::tighten_policy(&f, &owner, higher_limit)], &[&f.owner]),
        "PolicyRelaxation",
    );

    let mut weaker_mode = current;
    weaker_mode.mode = SecurityMode::Standard;
    assert_err(
        env.send(&[ix::tighten_policy(&f, &owner, weaker_mode)], &[&f.owner]),
        "PolicyRelaxation",
    );

    let mut new_safe = current;
    new_safe.safe_address = f.trusted_wallet;
    assert_err(
        env.send(&[ix::tighten_policy(&f, &owner, new_safe)], &[&f.owner]),
        "PolicyRelaxation",
    );
}

#[test]
fn either_role_can_tighten_policy() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let (owner, guardian) = (f.owner.pubkey(), f.guardian.pubkey());

    let mut p = env.vault(&f.vault).policy;
    p.mode = SecurityMode::Strict;
    env.send(&[ix::tighten_policy(&f, &owner, p)], &[&f.owner])
        .unwrap();

    p.delay_seconds *= 2;
    env.send(&[ix::tighten_policy(&f, &guardian, p)], &[&f.guardian])
        .unwrap();
    assert_eq!(env.vault(&f.vault).policy, p);
}

#[test]
fn policy_bounds_are_enforced_even_with_both_signatures() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let (owner, guardian) = (f.owner.pubkey(), f.guardian.pubkey());
    let mut p = env.vault(&f.vault).policy;
    p.delay_seconds = 1; // below the on-chain floor

    assert_err(
        env.send(
            &[ix::update_policy(&f, &owner, &guardian, p)],
            &[&f.owner, &f.guardian],
        ),
        "InvalidDelay",
    );
}

#[test]
fn policy_change_invalidates_pending_requests() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, 100 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    let mut p = env.vault(&f.vault).policy;
    p.daily_limit /= 2;
    env.send(&[ix::tighten_policy(&f, &owner, p)], &[&f.owner])
        .unwrap();

    env.warp(DELAY);
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[]),
        "RequestStale",
    );
}

#[test]
fn guardian_rotation_requires_new_guardian_signature_and_kills_old_approvals() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Strict, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let new_guardian = env.funded_keypair();

    let req = request_pda(&f.vault, 0);
    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::approve(&f, &guardian, req)], &[&f.guardian])
        .unwrap();

    env.send(
        &[ix::rotate_guardian(&f, &new_guardian.pubkey())],
        &[&f.owner, &f.guardian, &new_guardian],
    )
    .unwrap();
    assert_eq!(env.vault(&f.vault).guardian, new_guardian.pubkey());

    env.warp(DELAY);
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[]),
        "RequestStale",
    );
}

#[test]
fn create_vault_rejects_guardian_equal_to_owner() {
    let mut env = Env::new();
    let owner = env.funded_keypair();
    let mint = env.mint;
    let vault = vault_pda(&owner.pubkey(), &mint);
    let f = Fixture {
        guardian: solana_keypair::Keypair::from_base58_string(&owner.to_base58_string()),
        vault,
        vault_tokens: vault_tokens_pda(&vault),
        owner_tokens: Default::default(),
        safe_wallet: Default::default(),
        safe_tokens: Default::default(),
        trusted_wallet: Default::default(),
        trusted_tokens: Default::default(),
        attacker_tokens: Default::default(),
        owner,
    };
    let p = policy(
        solana_keypair::Keypair::new().pubkey(),
        SecurityMode::Strict,
    );
    assert_err(
        env.send(&[ix::create_vault(&f, mint, p, vec![])], &[&f.owner]),
        "GuardianIsOwner",
    );
}

#[test]
fn stolen_owner_key_cannot_disable_the_watchtower() {
    // Attack: switch off auto-freeze first, then request a withdrawal.
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let wt = env.funded_keypair();
    env.send(
        &[ix::authorize_watchtower(&f, wt.pubkey())],
        &[&f.owner, &f.guardian],
    )
    .unwrap();

    assert_err(
        env.send(&[ix::revoke_watchtower(&f, &owner)], &[&f.owner]),
        "Unauthorized",
    );
    assert_eq!(env.vault(&f.vault).watchtower, Some(wt.pubkey()));

    // ...so the watchtower can still stop the drain.
    let req = request_pda(&f.vault, 0);
    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, 1_000 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::freeze(&f, &wt.pubkey())], &[&wt]).unwrap();
    env.warp(DELAY);
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[]),
        "VaultFrozen",
    );
}

#[test]
fn guardian_can_revoke_the_watchtower() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let wt = env.funded_keypair();
    env.send(
        &[ix::authorize_watchtower(&f, wt.pubkey())],
        &[&f.owner, &f.guardian],
    )
    .unwrap();
    env.send(
        &[ix::revoke_watchtower(&f, &f.guardian.pubkey())],
        &[&f.guardian],
    )
    .unwrap();
    assert_eq!(env.vault(&f.vault).watchtower, None);
    assert_err(
        env.send(&[ix::freeze(&f, &wt.pubkey())], &[&wt]),
        "Unauthorized",
    );
}

#[test]
fn owner_address_cannot_be_trusted_even_with_both_signatures() {
    // Attack setup: with the owner address trusted, a stolen owner key could
    // drain the daily limit to itself every day.
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (owner, guardian) = (f.owner.pubkey(), f.guardian.pubkey());
    assert_err(
        env.send(
            &[ix::add_trusted(&f, &owner, &guardian, owner)],
            &[&f.owner, &f.guardian],
        ),
        "OwnerCannotBeTrusted",
    );
    assert!(!env.vault(&f.vault).is_trusted(&owner));
}

#[test]
fn owner_address_cannot_be_trusted_at_creation() {
    let mut env = Env::new();
    let owner = env.funded_keypair();
    let guardian = env.funded_keypair();
    let mint = env.mint;
    let vault = vault_pda(&owner.pubkey(), &mint);
    let owner_key = owner.pubkey();
    let f = Fixture {
        vault,
        vault_tokens: vault_tokens_pda(&vault),
        owner_tokens: Default::default(),
        safe_wallet: Default::default(),
        safe_tokens: Default::default(),
        trusted_wallet: Default::default(),
        trusted_tokens: Default::default(),
        attacker_tokens: Default::default(),
        owner,
        guardian,
    };
    let p = policy(
        solana_keypair::Keypair::new().pubkey(),
        SecurityMode::Strict,
    );
    let res = env.send(
        &[ix::create_vault(&f, mint, p, vec![owner_key])],
        &[&f.owner, &f.guardian],
    );
    assert_err(res, "OwnerCannotBeTrusted");
}

#[test]
fn trusted_list_is_capped_at_creation() {
    let mut env = Env::new();
    let owner = env.funded_keypair();
    let guardian = env.funded_keypair();
    let mint = env.mint;
    let vault = vault_pda(&owner.pubkey(), &mint);
    let f = Fixture {
        vault,
        vault_tokens: vault_tokens_pda(&vault),
        owner_tokens: Default::default(),
        safe_wallet: Default::default(),
        safe_tokens: Default::default(),
        trusted_wallet: Default::default(),
        trusted_tokens: Default::default(),
        attacker_tokens: Default::default(),
        owner,
        guardian,
    };
    let too_many: Vec<_> = (0..=veto::constants::MAX_TRUSTED_ADDRESSES)
        .map(|_| solana_keypair::Keypair::new().pubkey())
        .collect();
    let p = policy(
        solana_keypair::Keypair::new().pubkey(),
        SecurityMode::Strict,
    );
    let res = env.send(
        &[ix::create_vault(&f, mint, p, too_many)],
        &[&f.owner, &f.guardian],
    );
    assert_err(res, "TooManyTrustedAddresses");
}
