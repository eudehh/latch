//! Withdrawal policy, attacked as if the owner key were stolen.

mod common;

use common::*;
use solana_signer::Signer;
use veto::state::{RequestStatus, SecurityMode};

#[test]
fn trusted_withdrawal_within_limit_is_instant() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            f.trusted_tokens,
            60 * ONE,
        )],
        &[&f.owner],
    )
    .unwrap();
    env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            f.trusted_tokens,
            40 * ONE,
        )],
        &[&f.owner],
    )
    .unwrap();

    assert_eq!(env.balance(&f.trusted_tokens), 100 * ONE);
    assert_eq!(env.balance(&f.vault_tokens), 900 * ONE);
}

#[test]
fn stolen_key_cannot_withdraw_instantly_to_attacker() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    let res = env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            f.attacker_tokens,
            ONE,
        )],
        &[&f.owner],
    );
    assert_err(res, "UntrustedDestination");
    assert_eq!(env.balance(&f.vault_tokens), 1_000 * ONE);
}

#[test]
fn split_withdrawals_cannot_exceed_cumulative_limit() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    for _ in 0..10 {
        env.send(
            &[ix::withdraw_trusted(
                &f,
                mint,
                &owner,
                f.trusted_tokens,
                10 * ONE,
            )],
            &[&f.owner],
        )
        .unwrap();
    }
    let res = env.send(
        &[ix::withdraw_trusted(&f, mint, &owner, f.trusted_tokens, 1)],
        &[&f.owner],
    );
    assert_err(res, "SpendingLimitExceeded");

    // A new window restores capacity.
    env.warp(24 * 60 * 60);
    env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            f.trusted_tokens,
            10 * ONE,
        )],
        &[&f.owner],
    )
    .unwrap();
}

#[test]
fn destination_substitution_with_wrong_mint_is_rejected() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    // Token account OWNED by the trusted wallet, but for a different mint.
    let other_mint = env.create_mint();
    let wrong_mint_tokens = env.token_account(&other_mint, &f.trusted_wallet, 0);

    let res = env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            wrong_mint_tokens,
            ONE,
        )],
        &[&f.owner],
    );
    assert_err(res, "MintMismatch");
}

#[test]
fn non_owner_cannot_withdraw() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let mint = env.mint;
    let stranger = env.funded_keypair();

    let res = env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &stranger.pubkey(),
            f.trusted_tokens,
            ONE,
        )],
        &[&stranger],
    );
    assert_err(res, "Unauthorized");
}

#[test]
fn standard_mode_delayed_withdrawal_respects_timelock() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, 500 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    assert_eq!(
        env.balance(&f.vault_tokens),
        1_000 * ONE,
        "no tokens move on request"
    );
    assert_eq!(env.vault(&f.vault).outstanding, 500 * ONE);

    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[]),
        "TimelockActive",
    );

    env.warp(DELAY);
    // Permissionless: the fee payer (not the owner) cranks it.
    env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[])
        .unwrap();

    assert_eq!(env.balance(&f.attacker_tokens), 500 * ONE);
    assert_eq!(env.vault(&f.vault).outstanding, 0);
    assert!(env.request(&req).is_none(), "request account closed");
}

#[test]
fn executed_request_cannot_be_replayed() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, 100 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.warp(DELAY);
    env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[])
        .unwrap();

    let res = env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[]);
    assert!(res.is_err(), "second execute must fail");
    assert_eq!(env.balance(&f.trusted_tokens), 100 * ONE);
}

#[test]
fn execute_cannot_redirect_to_another_destination() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, 100 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.warp(DELAY);
    let res = env.send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[]);
    assert_err(res, "DestinationMismatch");
}

#[test]
fn concurrent_requests_cannot_overcommit() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner) = (env.mint, f.owner.pubkey());

    env.send(
        &[ix::request(
            &f,
            &owner,
            request_pda(&f.vault, 0),
            f.attacker_tokens,
            700 * ONE,
        )],
        &[&f.owner],
    )
    .unwrap();
    let res = env.send(
        &[ix::request(
            &f,
            &owner,
            request_pda(&f.vault, 1),
            f.attacker_tokens,
            301 * ONE,
        )],
        &[&f.owner],
    );
    assert_err(res, "InsufficientAvailableBalance");

    // Reserved funds are not available for instant withdrawals either.
    let res = env.send(
        &[ix::withdraw_trusted(
            &f,
            mint,
            &owner,
            f.trusted_tokens,
            301 * ONE,
        )],
        &[&f.owner],
    );
    assert_err(res, "InsufficientAvailableBalance");
}

#[test]
fn strict_mode_requires_guardian_approval() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Strict, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, 200 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.warp(DELAY);

    // Silence is not approval.
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[]),
        "ApprovalRequired",
    );
    // The owner (possibly an attacker) can't approve their own request.
    assert_err(
        env.send(&[ix::approve(&f, &owner, req)], &[&f.owner]),
        "Unauthorized",
    );

    env.send(&[ix::approve(&f, &guardian, req)], &[&f.guardian])
        .unwrap();
    assert_eq!(env.request(&req).unwrap().status, RequestStatus::Approved);
    env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[])
        .unwrap();
    assert_eq!(env.balance(&f.trusted_tokens), 200 * ONE);
}

#[test]
fn strict_mode_approval_does_not_bypass_timelock() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Strict, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::approve(&f, &guardian, req)], &[&f.guardian])
        .unwrap();
    assert_err(
        env.send(&[ix::execute(&f, mint, req, f.trusted_tokens)], &[]),
        "TimelockActive",
    );
}

#[test]
fn guardian_cancels_malicious_request_and_reservation_is_released() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let (mint, owner, guardian) = (env.mint, f.owner.pubkey(), f.guardian.pubkey());
    let req = request_pda(&f.vault, 0);

    env.send(
        &[ix::request(&f, &owner, req, f.attacker_tokens, 1_000 * ONE)],
        &[&f.owner],
    )
    .unwrap();
    env.send(&[ix::cancel(&f, &guardian, req)], &[&f.guardian])
        .unwrap();

    assert!(env.request(&req).is_none());
    assert_eq!(env.vault(&f.vault).outstanding, 0);
    env.warp(DELAY);
    assert!(env
        .send(&[ix::execute(&f, mint, req, f.attacker_tokens)], &[])
        .is_err());
    assert_eq!(env.balance(&f.vault_tokens), 1_000 * ONE);
}

#[test]
fn stranger_cannot_cancel_a_live_request() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 1_000 * ONE);
    let owner = f.owner.pubkey();
    let req = request_pda(&f.vault, 0);
    let stranger = env.funded_keypair();

    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
    assert_err(
        env.send(&[ix::cancel(&f, &stranger.pubkey(), req)], &[&stranger]),
        "Unauthorized",
    );
}

#[test]
fn anyone_can_deposit_into_a_vault() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 0);
    let mint = env.mint;
    let friend = env.funded_keypair();
    let friend_tokens = env.token_account(&mint, &friend.pubkey(), 50 * ONE);

    env.send(
        &[ix::deposit(
            &f,
            mint,
            &friend.pubkey(),
            friend_tokens,
            50 * ONE,
        )],
        &[&friend],
    )
    .unwrap();
    assert_eq!(env.balance(&f.vault_tokens), 50 * ONE);
}

#[test]
fn zero_amount_request_is_rejected() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 10 * ONE);
    let owner = f.owner.pubkey();
    let res = env.send(
        &[ix::request(
            &f,
            &owner,
            request_pda(&f.vault, 0),
            f.trusted_tokens,
            0,
        )],
        &[&f.owner],
    );
    assert_err(res, "ZeroAmount");
}

#[test]
fn approval_is_rejected_in_standard_mode() {
    let mut env = Env::new();
    let f = setup(&mut env, SecurityMode::Standard, 10 * ONE);
    let (owner, guardian) = (f.owner.pubkey(), f.guardian.pubkey());
    let req = request_pda(&f.vault, 0);
    env.send(
        &[ix::request(&f, &owner, req, f.trusted_tokens, ONE)],
        &[&f.owner],
    )
    .unwrap();
    assert_err(
        env.send(&[ix::approve(&f, &guardian, req)], &[&f.guardian]),
        "ApprovalNotRequired",
    );
}
