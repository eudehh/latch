import { describe, expect, it } from "vitest";

import type { RequestModel, VaultModel } from "@/contracts/models";

import { formatAmount, formatCountdown, parseAmount, shortAddress } from "./amount";
import { requestCapabilities, rolesOf, vaultCapabilities } from "./capabilities";
import { protectionState, watchtowerCoverage } from "./protection";
import { checkTrustedCandidate, SAME_SEED_WARNING } from "./trusted";

const USDC = { decimals: 6, symbol: "USDC" };
const amt = (raw: bigint) => ({ raw, ...USDC });

const vault = (over: Partial<VaultModel> = {}): VaultModel => ({
  address: "Vault",
  owner: "Owner",
  guardian: "Guardian",
  watchtower: null,
  mint: "Mint",
  tokenAccount: "Tokens",
  status: "active",
  policy: { safeAddress: "Safe", dailyLimit: amt(100_000_000n), delaySeconds: 86_400, mode: "standard" },
  trusted: [],
  balance: amt(1_000_000_000n),
  outstanding: amt(0n),
  windowSpent: amt(0n),
  policyVersion: 0n,
  ...over,
});

const request = (over: Partial<RequestModel> = {}): RequestModel => ({
  address: "Req",
  vault: "Vault",
  nonce: 0n,
  destination: "Dest",
  amount: amt(1n),
  requestedAt: 1_000,
  executableAt: 2_000,
  status: "pending",
  live: true,
  ...over,
});

describe("amounts", () => {
  it("formats exactly, with grouping and no float error", () => {
    expect(formatAmount(amt(1_234_567_890_000n))).toBe("1,234,567.89 USDC");
    expect(formatAmount(amt(100_000n))).toBe("0.10 USDC");
    expect(formatAmount(amt(1n))).toBe("0.000001 USDC");
    expect(formatAmount(amt(18_446_744_073_709_551_615n), { withSymbol: false })).toBe("18,446,744,073,709.551615");
  });

  it("parses user input to base units, rejecting anything ambiguous", () => {
    expect(parseAmount("1,000.5", 6)).toBe(1_000_500_000n);
    expect(parseAmount("0.000001", 6)).toBe(1n);
    expect(parseAmount("0.0000001", 6)).toBeNull(); // more precision than the token has
    expect(parseAmount("-1", 6)).toBeNull();
    expect(parseAmount("1e6", 6)).toBeNull();
    expect(parseAmount("", 6)).toBeNull();
  });

  it("shortens addresses and counts down", () => {
    expect(shortAddress("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU")).toBe("7xKX…gAsU");
    expect(formatCountdown(100, 100)).toBe("now");
    expect(formatCountdown(100 + 3_660, 100)).toBe("in 1h 1m");
    expect(formatCountdown(71_999, 0)).toBe("in 20h 0m");
    expect(formatCountdown(3_599, 0)).toBe("in 1h 0m");
    expect(formatCountdown(86_399, 0)).toBe("in 1d 0h");
  });
});

describe("protection state: connecting a wallet never implies protection", () => {
  it("no vault -> unprotected", () => expect(protectionState(null)).toBe("unprotected"));
  it("empty vault -> configured, not protected", () =>
    expect(protectionState(vault({ balance: amt(0n) }))).toBe("configured-empty"));
  it("unreadable balance -> unknown, never assumed", () =>
    expect(protectionState(vault({ balance: null }))).toBe("unknown"));
  it("funded -> protected; live request -> pending; stale request ignored", () => {
    expect(protectionState(vault())).toBe("protected");
    expect(protectionState(vault(), [request()])).toBe("pending");
    expect(protectionState(vault(), [request({ live: false })])).toBe("protected");
  });
  it("frozen wins over everything", () =>
    expect(protectionState(vault({ status: "frozen", balance: null }), [request()])).toBe("frozen"));
});

describe("watchtower coverage needs both opt-in and a reachable service", () => {
  const online = { state: "online", checkpointSlot: 1 } as const;
  it("distinguishes every case", () => {
    expect(watchtowerCoverage(vault(), online, "W")).toBe("not-opted-in");
    expect(watchtowerCoverage(vault({ watchtower: "W" }), online, "W")).toBe("monitored");
    expect(watchtowerCoverage(vault({ watchtower: "W" }), { state: "offline" }, "W")).toBe("opted-in-offline");
    expect(watchtowerCoverage(vault({ watchtower: "X" }), online, "W")).toBe("other-watchtower");
    expect(watchtowerCoverage(vault({ watchtower: "W" }), online, null)).toBe("unknown");
  });
});

describe("capabilities mirror the program", () => {
  it("assigns roles", () => {
    expect(rolesOf("Owner", vault())).toEqual(["owner"]);
    expect(rolesOf("Nobody", vault())).toEqual([]);
    expect(rolesOf(null, vault())).toEqual([]);
  });

  it("owner: withdraw and request, but cannot unfreeze or rescue", () => {
    const c = vaultCapabilities("Owner", vault());
    expect(c.withdrawTrusted.allowed).toBe(true);
    expect(c.requestWithdrawal.allowed).toBe(true);
    expect(c.unfreeze).toEqual({ allowed: false, reason: "Only the guardian can unfreeze." });
    expect(c.rescue.allowed).toBe(false);
  });

  it("relaxing needs the other role as co-signer", () => {
    expect(vaultCapabilities("Owner", vault()).relaxPolicy).toEqual({ allowed: true, coSigner: "guardian" });
    expect(vaultCapabilities("Guardian", vault()).addTrusted).toEqual({ allowed: true, coSigner: "owner" });
    expect(vaultCapabilities("Nobody", vault()).relaxPolicy.allowed).toBe(false);
  });

  it("frozen vault: guardian can rescue/unfreeze; owner cannot withdraw", () => {
    const frozen = vault({ status: "frozen" });
    expect(vaultCapabilities("Guardian", frozen).rescue.allowed).toBe(true);
    expect(vaultCapabilities("Guardian", frozen).unfreeze.allowed).toBe(true);
    expect(vaultCapabilities("Owner", frozen).withdrawTrusted.allowed).toBe(false);
    expect(vaultCapabilities("Owner", frozen).freeze.allowed).toBe(false);
  });

  it("watchtower can freeze but nothing else", () => {
    const c = vaultCapabilities("W", vault({ watchtower: "W" }));
    expect(c.freeze.allowed).toBe(true);
    expect(c.withdrawTrusted.allowed || c.rescue.allowed || c.tightenPolicy.allowed).toBe(false);
  });

  it("anyone can deposit; disconnected can do nothing else", () => {
    expect(vaultCapabilities("Nobody", vault()).deposit.allowed).toBe(true);
    expect(vaultCapabilities(null, vault()).deposit.allowed).toBe(false);
  });

  it("request: strict approval, timelock, permissionless execute, stale cleanup", () => {
    const strict = vault({ policy: { ...vault().policy, mode: "strict" } });
    expect(requestCapabilities("Owner", strict, request(), 1_500).approve.allowed).toBe(false);
    expect(requestCapabilities("Guardian", strict, request(), 1_500).approve.allowed).toBe(true);
    expect(requestCapabilities("Nobody", vault(), request(), 1_999).execute).toEqual({
      allowed: false,
      reason: "The timelock has not elapsed.",
    });
    expect(requestCapabilities("Nobody", vault(), request(), 2_000).execute.allowed).toBe(true);
    expect(requestCapabilities("Nobody", strict, request(), 2_000).execute.allowed).toBe(false);
    expect(requestCapabilities("Nobody", vault(), request(), 0).cancel.allowed).toBe(false);
    expect(requestCapabilities("Nobody", vault(), request({ live: false }), 0).cancel.allowed).toBe(true);
  });
});

describe("owner-key hardening (program 651d071)", () => {
  it("only the guardian can revoke the watchtower", () => {
    const v = vault({ watchtower: "W" });
    expect(vaultCapabilities("Owner", v).revokeWatchtower).toEqual({
      allowed: false,
      reason: "Only the guardian can revoke the watchtower.",
    });
    expect(vaultCapabilities("Guardian", v).revokeWatchtower.allowed).toBe(true);
    expect(vaultCapabilities("W", v).revokeWatchtower.allowed).toBe(false);
  });

  const OWNER = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
  const OTHER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
  const v = { owner: OWNER, guardian: "G", trusted: [] as string[] };

  it("rejects the owner's own address, like the program", () => {
    const r = checkTrustedCandidate(OWNER, v);
    expect(r.ok).toBe(false);
  });

  it("accepts another wallet but always warns about a shared seed phrase", () => {
    expect(checkTrustedCandidate(` ${OTHER} `, v)).toEqual({ ok: true, warning: SAME_SEED_WARNING });
  });

  it("rejects invalid, duplicate and over-limit addresses", () => {
    expect(checkTrustedCandidate("not-an-address", v).ok).toBe(false);
    expect(checkTrustedCandidate(OTHER, { ...v, trusted: [OTHER] }).ok).toBe(false);
    expect(checkTrustedCandidate(OTHER, { ...v, trusted: Array(10).fill("x") }).ok).toBe(false);
  });
});
