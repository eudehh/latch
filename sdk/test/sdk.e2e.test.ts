// End-to-end: SDK -> RPC -> real program on a local validator.

import { Keypair } from "@solana/web3.js";
import { beforeAll, describe, expect, it } from "vitest";

import { isRequestLive, keypairSigner, VetoError, type VetoEvent } from "../src/index.js";
import { DAILY_LIMIT, DELAY, ONE, balance, vaultFixture, world, type World } from "./helpers.js";

let w: World;
beforeAll(async () => {
  w = await world();
});

/** Asserts a promise rejects with a typed VetoError of the given name. */
async function expectVetoError(p: Promise<unknown>, name: string) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err, `expected ${name}, but it succeeded`).toBeInstanceOf(VetoError);
  expect((err as VetoError).errorName).toBe(name);
}

describe("vault lifecycle", () => {
  it("creates a vault and decodes it into domain types", async () => {
    const f = await vaultFixture(w, { mode: "strict", deposit: 500n * ONE });
    const vault = await w.veto.accounts.fetchVault(f.vault.address);

    expect(vault).not.toBeNull();
    expect(vault!.owner.equals(f.owner.publicKey)).toBe(true);
    expect(vault!.guardian.equals(f.guardian.publicKey)).toBe(true);
    expect(vault!.policy).toMatchObject({ dailyLimit: DAILY_LIMIT, delaySeconds: DELAY, mode: "strict" });
    expect(vault!.status).toBe("active");
    expect(vault!.trusted.map((k) => k.toBase58())).toEqual([f.trustedWallet.toBase58()]);
    expect(vault!.watchtower).toBeNull();
    expect(await balance(w.connection, f.vault.tokenAccount)).toBe(500n * ONE);
  });

  it("finds vaults by owner and by guardian with server-side filters", async () => {
    const f = await vaultFixture(w, { deposit: 0n });
    const byOwner = await w.veto.accounts.listVaultsByOwner(f.owner.publicKey);
    const byGuardian = await w.veto.accounts.listVaultsByGuardian(f.guardian.publicKey);

    expect(byOwner.map((v) => v.address.toBase58())).toEqual([f.vault.address.toBase58()]);
    expect(byGuardian.map((v) => v.address.toBase58())).toEqual([f.vault.address.toBase58()]);
  });
});

describe("withdrawals", () => {
  it("sends instantly to a trusted wallet", async () => {
    const f = await vaultFixture(w);
    await w.veto.withdrawTrusted(f.vault, f.owner, f.trustedTokens, 40n * ONE);
    expect(await balance(w.connection, f.trustedTokens)).toBe(40n * ONE);
  });

  it("surfaces program errors as typed VetoErrors", async () => {
    const f = await vaultFixture(w);
    await expectVetoError(w.veto.withdrawTrusted(f.vault, f.owner, f.attackerTokens, ONE), "UntrustedDestination");
    await expectVetoError(
      w.veto.withdrawTrusted(f.vault, f.owner, f.trustedTokens, DAILY_LIMIT + 1n),
      "SpendingLimitExceeded",
    );
  });

  it("opens a delayed request: no funds move, event is emitted, timelock holds", async () => {
    const f = await vaultFixture(w);
    const { request, signature } = await w.veto.requestWithdrawal(
      f.vault.address,
      f.owner,
      f.attackerTokens,
      300n * ONE,
    );

    expect(await balance(w.connection, f.vault.tokenAccount)).toBe(1_000n * ONE);

    const req = await w.veto.accounts.fetchRequest(request);
    expect(req).toMatchObject({ amount: 300n * ONE, nonce: 0n, status: "pending" });
    expect(req!.executableAt - req!.requestedAt).toBe(DELAY);

    const listed = await w.veto.accounts.listRequests(f.vault.address);
    expect(listed.map((r) => r.address.toBase58())).toEqual([request.toBase58()]);

    const events = await w.veto.eventsOf(signature);
    const requested = events.find((e): e is Extract<VetoEvent, { name: "withdrawalRequested" }> =>
      e.name === "withdrawalRequested",
    );
    expect(requested).toBeDefined();
    expect(requested!.data.amount.toString()).toBe((300n * ONE).toString());
    expect(requested!.data.destinationTrusted).toBe(false);

    await expectVetoError(w.veto.executeWithdrawal(request, w.payer), "TimelockActive");
  });

  it("uses sequential nonces for consecutive requests", async () => {
    const f = await vaultFixture(w);
    await w.veto.requestWithdrawal(f.vault.address, f.owner, f.trustedTokens, ONE);
    await w.veto.requestWithdrawal(f.vault.address, f.owner, f.trustedTokens, ONE);
    const reqs = await w.veto.accounts.listRequests(f.vault.address);
    expect(reqs.map((r) => r.nonce)).toEqual([0n, 1n]);
    expect((await w.veto.accounts.fetchVault(f.vault.address))!.outstanding).toBe(2n * ONE);
  });

  it("strict mode: only the guardian can approve", async () => {
    const f = await vaultFixture(w, { mode: "strict" });
    const { request } = await w.veto.requestWithdrawal(f.vault.address, f.owner, f.trustedTokens, ONE);

    // The owner (maybe the attacker) signing as "guardian" fails the has_one check.
    await expectVetoError(w.veto.approveWithdrawal(f.vault, f.owner, request), "Unauthorized");

    await w.veto.approveWithdrawal(f.vault, f.guardian, request);
    expect((await w.veto.accounts.fetchRequest(request))!.status).toBe("approved");
  });
});

describe("attack, then response", () => {
  it("watchtower freezes, execution is blocked, guardian rescues to the safe address", async () => {
    const f = await vaultFixture(w);
    const watchtower = Keypair.generate();
    await w.veto.authorizeWatchtower(f.vault, f.owner, f.guardian, watchtower.publicKey);

    // Attacker with the owner key opens a withdrawal to themselves.
    const { request } = await w.veto.requestWithdrawal(f.vault.address, f.owner, f.attackerTokens, 1_000n * ONE);

    // Watchtower (restricted key) freezes. Fees paid by someone else: it needs no SOL.
    const freezeIx = await w.veto.ix.freeze(f.vault, watchtower.publicKey);
    await w.veto.send([freezeIx], [w.payer, keypairSigner(watchtower)]);

    const frozen = (await w.veto.accounts.fetchVault(f.vault.address))!;
    expect(frozen.status).toBe("frozen");
    expect(isRequestLive((await w.veto.accounts.fetchRequest(request))!, frozen)).toBe(false);

    await expectVetoError(w.veto.executeWithdrawal(request, w.payer), "VaultFrozen");

    await w.veto.rescue(f.vault, f.guardian, f.safeTokens);
    expect(await balance(w.connection, f.safeTokens)).toBe(1_000n * ONE);
    expect(await balance(w.connection, f.attackerTokens)).toBe(0n);
  });

  it("one guardian freezes several vaults in one call", async () => {
    const a = await vaultFixture(w, { deposit: 0n });
    const b = await vaultFixture(w, { deposit: 0n });
    // Make A's guardian also guard B (owner + old guardian + new guardian sign).
    const rotate = await w.veto.ix.rotateGuardian(b.vault, b.guardian.publicKey, a.guardian.publicKey);
    await w.veto.send([rotate], [b.owner, b.guardian, a.guardian]);

    const guarded = await w.veto.accounts.listVaultsByGuardian(a.guardian.publicKey);
    const results = await w.veto.freezeAll(
      a.guardian,
      guarded.map((v) => v.address),
    );

    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    for (const v of [a, b]) {
      expect((await w.veto.accounts.fetchVault(v.vault.address))!.status).toBe("frozen");
    }
  });
});

describe("owner-key hardening", () => {
  it("only the guardian can revoke the watchtower", async () => {
    const f = await vaultFixture(w, { deposit: 0n });
    const watchtower = Keypair.generate().publicKey;
    await w.veto.authorizeWatchtower(f.vault, f.owner, f.guardian, watchtower);

    const asOwner = await w.veto.ix.revokeWatchtower(f.vault, f.owner.publicKey);
    await expectVetoError(w.veto.send([asOwner], [f.owner]), "Unauthorized");

    const asGuardian = await w.veto.ix.revokeWatchtower(f.vault, f.guardian.publicKey);
    await w.veto.send([asGuardian], [f.guardian]);
    expect((await w.veto.accounts.fetchVault(f.vault.address))!.watchtower).toBeNull();
  });

  it("rejects the owner's own address as a trusted destination", async () => {
    const f = await vaultFixture(w, { deposit: 0n });
    await expectVetoError(
      w.veto.addTrustedAddress(f.vault, f.owner, f.guardian, f.owner.publicKey),
      "OwnerCannotBeTrusted",
    );
  });
});
