// @vitest-environment node

import { PublicKey } from "@solana/web3.js";
import { describe, expect, it } from "vitest";

import type { ActivityItem, RequestModel, VaultModel } from "@/contracts/models";

import { activityLine, destinationTokenAccount, newestActivity, relativeEventTime, remainingInstantLimit, trustedDestinationOwner, validateWithdrawal, withdrawalPath, withdrawalRequestActions, withdrawalRequestStatus } from "./withdrawal";

const key = (value: number) => new PublicKey(new Uint8Array(32).fill(value)).toBase58();
const token = (raw: bigint) => ({ raw, decimals: 6, symbol: "TOKEN" });
const vault: VaultModel = {
  address: key(1), owner: key(2), guardian: key(3), mint: key(4), tokenAccount: key(5),
  watchtower: null, status: "active", trusted: [key(6)], balance: token(1_000_000n),
  outstanding: token(200_000n), windowSpent: token(40_000n), policyVersion: 0n,
  policy: { safeAddress: key(7), dailyLimit: token(100_000n), delaySeconds: 86_400, mode: "strict" },
};
const request: RequestModel = {
  address: key(8), vault: vault.address, nonce: 1n, destination: destinationTokenAccount(key(6), vault.mint),
  amount: token(100_000n), requestedAt: 1_000, executableAt: 2_000, status: "pending", live: true,
};

describe("withdrawal routing and token precision", () => {
  it("uses the instant path exactly at the remaining limit; one base unit more waits", () => {
    expect(withdrawalPath(vault, key(6), 60_000n, 1_000).kind).toBe("instant");
    expect(withdrawalPath(vault, key(6), 60_001n, 1_000)).toMatchObject({ kind: "delayed", approvalRequired: true, delaySeconds: 86_400 });
    expect(withdrawalPath(vault, key(9), 1n, 1_000).kind).toBe("delayed");
  });

  it("saturates exhausted limits and honors an exposed window reset at its boundary", () => {
    expect(remainingInstantLimit({ ...vault, windowSpent: token(200_000n) }, 1_000)).toBe(0n);
    expect(remainingInstantLimit({ ...vault, windowStartedAt: 1_000 }, 87_399)).toBe(60_000n);
    expect(remainingInstantLimit({ ...vault, windowStartedAt: 1_000 }, 87_400)).toBe(100_000n);
  });

  it("never offers reserved tokens, unknown balances, invalid precision or u64 overflow", () => {
    expect(validateWithdrawal(vault, vault.owner, key(6), "0.8")).toEqual({ address: key(6), raw: 800_000n });
    expect(validateWithdrawal(vault, vault.owner, key(6), "0.800001").error).toMatch(/reserved requests/);
    expect(validateWithdrawal({ ...vault, balance: null }, vault.owner, key(6), "1").error).toMatch(/unavailable/);
    for (const input of ["0", "-1", "0.0000001", "18446744073709.551616"]) {
      expect(validateWithdrawal(vault, vault.owner, key(6), input).error).toBeTruthy();
    }
  });

  it("blocks disconnected, non-owner, frozen and invalid-address submissions", () => {
    expect(validateWithdrawal(vault, null, key(6), "0.01").error).toMatch(/Connect/);
    expect(validateWithdrawal(vault, vault.guardian, key(6), "0.01").error).toMatch(/Only the owner/);
    expect(validateWithdrawal({ ...vault, status: "frozen" }, vault.owner, key(6), "0.01").error).toMatch(/frozen/);
    expect(validateWithdrawal(vault, vault.owner, "invalid", "0.01").error).toMatch(/valid Solana/);
  });

  it("matches trusted wallets to their mint-specific token accounts, not raw wallet keys", () => {
    expect(destinationTokenAccount(key(6), key(4))).toBe("BHENzoGZvpGcCxxwy93HKoryNUmxK133FNGizcqJzUkZ");
    expect(trustedDestinationOwner(request.destination, vault)).toBe(key(6));
    expect(trustedDestinationOwner(key(6), vault)).toBeNull();
    expect(trustedDestinationOwner(destinationTokenAccount(key(6), key(9)), vault)).toBeNull();
  });
});

describe("request lifecycle and permissions", () => {
  it("requires both elapsed time and strict approval; anyone connected can then execute", () => {
    expect(withdrawalRequestStatus(request, vault, 2_000)).toBe("pending");
    expect(withdrawalRequestStatus({ ...request, status: "approved" }, vault, 1_999)).toBe("approved");
    const approved = { ...request, status: "approved" as const };
    expect(withdrawalRequestStatus(approved, vault, 2_000)).toBe("executable");
    expect(withdrawalRequestActions(key(9), vault, approved, 2_000).execute.allowed).toBe(true);
    expect(withdrawalRequestActions(null, vault, approved, 2_000).execute.allowed).toBe(false);
    expect(withdrawalRequestActions(vault.owner, vault, request, 2_000).execute.allowed).toBe(false);
  });

  it("allows standard execution without approval and blocks stale or frozen requests", () => {
    expect(withdrawalRequestStatus(request, { ...vault, policy: { ...vault.policy, mode: "standard" } }, 2_000)).toBe("executable");
    const stale = { ...request, status: "approved" as const, live: false };
    expect(withdrawalRequestStatus(stale, vault, 2_000)).toBe("stale");
    expect(withdrawalRequestActions(vault.owner, vault, stale, 2_000).execute.allowed).toBe(false);
    expect(withdrawalRequestActions(vault.owner, { ...vault, status: "frozen" }, { ...request, status: "approved" }, 2_000).execute.allowed).toBe(false);
  });

  it("limits cancellation on this owner page while permitting owner cleanup of stale requests", () => {
    expect(withdrawalRequestActions(vault.owner, vault, request, 0).cancel.allowed).toBe(true);
    expect(withdrawalRequestActions(vault.guardian, vault, request, 0).cancel.allowed).toBe(false);
    expect(withdrawalRequestActions(key(9), vault, { ...request, live: false }, 0).cancel.allowed).toBe(false);
    expect(withdrawalRequestActions(vault.owner, vault, { ...request, live: false }, 0).cancel.allowed).toBe(true);
  });
});

describe("activity truthfulness", () => {
  const event: ActivityItem = { id: "sig:0", signature: "sig", slot: 10, blockTime: null, vault: vault.address, kind: "withdrawalRequested", amount: token(1n) };
  it("distinguishes requests from transfers and does not invent missing timestamps", () => {
    expect(activityLine(event)).toContain("0.000001 TOKEN. No tokens moved.");
    expect(relativeEventTime(null, 1_000)).toBe("Time unavailable");
    expect(relativeEventTime(0, 3_600)).toBe("1h ago");
    expect(relativeEventTime(2_000, 1_000)).toBe("just now");
  });
  it("orders by chain slot and log index, including events without timestamps", () => {
    const older = { ...event, id: "older:0", slot: 9 };
    const later = { ...event, id: "sig:1" };
    const input = [older, event, later];
    expect(newestActivity(input).map((item) => item.id)).toEqual(["sig:1", "sig:0", "older:0"]);
    expect(input[0]).toBe(older);
  });
});
