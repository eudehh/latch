import { describe, expect, it } from "vitest";

import type { ActivityItem, VaultModel } from "@/contracts/models";

import { dailyDeposits, dailyOutflows, DAY_SECONDS, instantWindow, lastWatchtowerDecision, openRequests, percentOf, roleOf } from "./overview";

const USDC = { decimals: 6, symbol: "USDC" };
const amt = (raw: bigint) => ({ raw, ...USDC });
const NOW = 100 * DAY_SECONDS + 3_600;

const vault = (over: Partial<VaultModel> = {}): VaultModel => ({
  address: "Vault",
  owner: "Owner",
  guardian: "Guardian",
  watchtower: "Tower",
  mint: "Mint",
  tokenAccount: "Tokens",
  status: "active",
  policy: { safeAddress: "Safe", dailyLimit: amt(100n), delaySeconds: 86_400, mode: "strict" },
  trusted: [],
  balance: amt(1_000n),
  outstanding: amt(0n),
  windowSpent: amt(0n),
  policyVersion: 0n,
  ...over,
});

const event = (over: Partial<ActivityItem>): ActivityItem => ({
  id: "sig:0",
  signature: "sig",
  slot: 1,
  blockTime: NOW,
  vault: "Vault",
  kind: "deposited",
  ...over,
});

describe("instantWindow", () => {
  it("subtracts what was spent and says when the window resets", () => {
    expect(instantWindow(vault(), { startedAt: NOW - 600, spent: 30n }, NOW)).toEqual({ available: 70n, resetsAt: NOW - 600 + DAY_SECONDS });
  });

  it("restores the full limit once the window has passed", () => {
    expect(instantWindow(vault(), { startedAt: NOW - DAY_SECONDS, spent: 30n }, NOW)).toEqual({ available: 100n, resetsAt: null });
  });

  it("offers nothing instantly while frozen", () => {
    expect(instantWindow(vault({ status: "frozen" }), { spent: 0n }, NOW).available).toBe(0n);
  });
});

describe("percentOf", () => {
  it("caps and survives zero", () => {
    expect(percentOf(25n, 100n)).toBe(25);
    expect(percentOf(300n, 100n)).toBe(100);
    expect(percentOf(5n, 0n)).toBe(0);
  });
});

describe("daily totals", () => {
  it("buckets events by day, oldest first", () => {
    const events = [
      event({ amount: amt(5n) }),
      event({ amount: amt(7n), blockTime: NOW - DAY_SECONDS }),
      event({ amount: amt(9n), blockTime: NOW - 30 * DAY_SECONDS }),
      event({ kind: "trustedWithdrawal", amount: amt(3n) }),
    ];
    expect(dailyDeposits(events, NOW)).toEqual([0n, 0n, 0n, 0n, 7n, 5n]);
    expect(dailyOutflows(events, NOW)).toEqual([0n, 0n, 0n, 0n, 0n, 3n]);
  });

  it("returns nothing to draw when no matching event is dated", () => {
    expect(dailyOutflows([event({ amount: amt(5n) }), event({ kind: "rescued", blockTime: null, amount: amt(1n) })], NOW)).toBeNull();
  });
});

describe("lastWatchtowerDecision", () => {
  it("finds the newest freeze or cancel signed by the vault's watchtower", () => {
    const events = [
      event({ kind: "vaultFrozen", actor: "Tower", slot: 5, blockTime: 50 }),
      event({ kind: "withdrawalCanceled", actor: "Tower", slot: 9, blockTime: 90 }),
      event({ kind: "vaultFrozen", actor: "Owner", slot: 12 }),
    ];
    expect(lastWatchtowerDecision(vault(), events)).toEqual({ kind: "cancelled", blockTime: 90 });
  });

  it("has nothing to report without an authorized watchtower", () => {
    expect(lastWatchtowerDecision(vault({ watchtower: null }), [event({ kind: "vaultFrozen", actor: "Tower" })])).toBeNull();
  });
});

describe("roles and requests", () => {
  it("names the role behind an actor", () => {
    expect(roleOf(vault(), "Tower")).toBe("watchtower");
    expect(roleOf(vault(), "Stranger")).toBeNull();
  });

  it("keeps only live requests, newest first", () => {
    const base = { vault: "Vault", nonce: 0n, destination: "D", amount: amt(1n), executableAt: 0, status: "pending" as const };
    const list = openRequests([
      { ...base, address: "a", requestedAt: 1, live: true },
      { ...base, address: "b", requestedAt: 3, live: false },
      { ...base, address: "c", requestedAt: 2, live: true },
    ]);
    expect(list.map((r) => r.address)).toEqual(["c", "a"]);
  });
});
