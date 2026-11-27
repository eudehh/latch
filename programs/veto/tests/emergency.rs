//! Freeze, unfreeze, rescue, watchtower — the "attack, then response" story.

mod common;

use common::*;
use solana_signer::Signer;
use veto::state::{SecurityMode, VaultStatus};

#[test]
fn full_attack_then_response() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let watchtower = env.funded_keypair();
    env.send(
        &[ix::authorize_watchtower(&f, watchtower.pubkey())],
        &[&f.owner, &f.guardian],
    )
    .unwrap();

    // 1-2. Attacker with the seed phrase tries an instant withdrawal: rejected.
    assert_err(
        env.send(
            &[ix::withdraw_trusted(
                &f,
                mint,
                &owner,
                f.attacker_tokens,
                ONE,
            )],
            &[&f.owner],
        ),
        "UntrustedDestination",
    );
    // 3. They request a delayed withdrawal. Funds stay in the vault.
    let req = request_pda(&f.vault, 0);
    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, 1_000 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    // 4-5. Watchtower auto-freezes.
    env.send(&[ix::freeze(&f, &watchtower.pubkey())], &[&watchtower])
        .unwrap();
    // Timelock passes, but frozen vaults reject execution.
    env.warp(DELAY);
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[]),
        "VaultFrozen",
    );
    // 6. Guardian rescues everything to the safe address.
    env.send(
        &[ix::rescue(&f, mint, &guardian, f.safe_tokens)],
        &[&f.guardian],
    )
    .unwrap();

    assert_eq!(env.balance(&f.safe_tokens), 1_000 * ONE);
    assert_eq!(env.balance(&f.attacker_tokens), 0);
    assert_eq!(env.balance(&f.vault_tokens), 0);
}

#[test]
fn unfreeze_does_not_revive_pending_requests() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, 500 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::freeze(&f, &owner)], &[&f.owner]).unwrap();
    env.send(&[ix::unfreeze(&f, &guardian, false)], &[&f.guardian])
        .unwrap();
    env.warp(DELAY);

    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[]),
        "RequestStale",
    );
    assert_eq!(
        env.vault(&f.vault).outstanding,
        0,
        "reservation released by the freeze"
    );

    // Anyone may clean up the dead request; rent returns to the owner.
    let janitor = env.funded_keypair();
    env.send(&[ix::cancel(&f, &janitor.pubkey(), req)], &[&janitor])
        .unwrap();
    assert!(env.request(&req).is_none());
}

#[test]
fn only_guardian_can_unfreeze() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let owner = f.owner.pubkey();
    env.send(&[ix::freeze(&f, &owner)], &[&f.owner]).unwrap();

    assert_err(
        env.send(&[ix::unfreeze(&f, &owner, false)], &[&f.owner]),
        "Unauthorized",
    );
    assert_eq!(env.vault(&f.vault).status, VaultStatus::Frozen);
}

#[test]
fn freeze_is_idempotent() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let (owner, guardian) = (f.owner.pubkey(), f.guardian.pubkey());
    env.send(&[ix::freeze(&f, &owner)], &[&f.owner]).unwrap();
    // A racing second freeze must not fail.
    env.send(&[ix::freeze(&f, &guardian)], &[&f.guardian])
        .unwrap();
    assert_eq!(env.vault(&f.vault).status, VaultStatus::Frozen);
}

#[test]
fn stranger_cannot_freeze() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let stranger = env.funded_keypair();
    assert_err(
        env.send(&[ix::freeze(&f, &stranger.pubkey())], &[&stranger]),
        "Unauthorized",
    );
}

#[test]
fn rescue_requires_frozen_vault_guardian_and_safe_destination() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());

    // Not frozen yet.
    assert_err(
        env.send(
            &[ix::rescue(&f, mint, &guardian, f.safe_tokens)],
            &[&f.guardian],
        ),
        "VaultNotFrozen",
    );

    env.send(&[ix::freeze(&f, &owner)], &[&f.owner]).unwrap();

    // Owner can't rescue.
    assert_err(
        env.send(&[ix::rescue(&f, mint, &owner, f.safe_tokens)], &[&f.owner]),
        "Unauthorized",
    );
    // Guardian can't rescue anywhere but the safe address.
    assert_err(
        env.send(
            &[ix::rescue(&f, mint, &guardian, f.attacker_tokens)],
            &[&f.guardian],
        ),
        "InvalidSafeAddress",
    );
    assert_eq!(env.balance(&f.vault_tokens), 1_000 * ONE);
}

#[test]
fn watchtower_powers_are_restricted() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let wt = env.funded_keypair();
    let wt_key = wt.pubkey();

    // Not authorized yet.
    assert_err(env.send(&[ix::freeze(&f, &wt_key)], &[&wt]), "Unauthorized");

    env.send(
        &[ix::authorize_watchtower(&f, wt_key)],
        &[&f.owner, &f.guardian],
    )
    .unwrap();

    // Can cancel...
    let req = request_pda(&f.vault, 0);
    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::cancel(&f, &wt_key, req)], &[&wt]).unwrap();
    // ...and freeze...
    env.send(&[ix::freeze(&f, &wt_key)], &[&wt]).unwrap();
    // ...but never unfreeze, rescue, withdraw, or change policy.
    assert_err(
        env.send(&[ix::unfreeze(&f, &wt_key, false)], &[&wt]),
        "Unauthorized",
    );
    assert_err(
        env.send(&[ix::rescue(&f, mint, &wt_key, f.safe_tokens)], &[&wt]),
        "Unauthorized",
    );
    assert_err(
        env.send(
            &[ix::withdraw_trusted(
                &f,
                mint,
                &wt_key,
                f.trusted_tokens,
                ONE,
            )],
            &[&wt],
        ),
        "Unauthorized",
    );
    assert_err(
        env.send(&[ix::remove_trusted(&f, &wt_key, f.trusted_wallet)], &[&wt]),
        "Unauthorized",
    );
}

#[test]
fn guardian_can_revoke_compromised_watchtower_on_unfreeze() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let guardian = f.guardian.pubkey();
    let wt = env.funded_keypair();
    env.send(
        &[ix::authorize_watchtower(&f, wt.pubkey())],
        &[&f.owner, &f.guardian],
    )
    .unwrap();

    // Compromised watchtower DoS-freezes the vault.
    env.send(&[ix::freeze(&f, &wt.pubkey())], &[&wt]).unwrap();
    env.send(&[ix::unfreeze(&f, &guardian, true)], &[&f.guardian])
        .unwrap();

    assert_eq!(env.vault(&f.vault).watchtower, None);
    assert_err(
        env.send(&[ix::freeze(&f, &wt.pubkey())], &[&wt]),
        "Unauthorized",
    );
}

#[test]
fn owner_alone_cannot_authorize_watchtower() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let mut ix = ix::authorize_watchtower(&f, f.owner.pubkey());
    // Replace the guardian signer with the owner: has_one guardian must fail.
    ix.accounts[1].pubkey = f.owner.pubkey();
    assert_err(env.send(&[ix], &[&f.owner]), "Unauthorized");
}

#[test]
fn one_guardian_freezes_many_wallets_atomically() {
    let mut env = Env::new();
    let a = setup(&mut env, SecurityMode::Standard, 10 * ONE);
    let b = setup(&mut env, SecurityMode::Standard, 10 * ONE);
    // Give vault B the same guardian as A (rotation: owner + old + new guardian sign).
    env.send(
        &[ix::rotate_guardian(&b, &a.guardian.pubkey())],
        &[&b.owner, &b.guardian, &a.guardian],
    )
    .unwrap();

    env.send(
        &[ix::freeze_all(&a.guardian.pubkey(), &[a.vault, b.vault])],
        &[&a.guardian],
    )
    .unwrap();
    assert_eq!(env.vault(&a.vault).status, VaultStatus::Frozen);
    assert_eq!(env.vault(&b.vault).status, VaultStatus::Frozen);
}

#[test]
fn freeze_all_is_all_or_nothing() {
    let mut env = Env::new();
    let a = setup(&mut env, SecurityMode::Standard, 0);
    let foreign = setup(&mut env, SecurityMode::Standard, 0);

    let res = env.send(
        &[ix::freeze_all(
            &a.guardian.pubkey(),
            &[a.vault, foreign.vault],
        )],
        &[&a.guardian],
    );
    assert_err(res, "Unauthorized");
    assert_eq!(
        env.vault(&a.vault).status,
        VaultStatus::Active,
        "no partial freeze"
    );
    assert_eq!(env.vault(&foreign.vault).status, VaultStatus::Active);
}
