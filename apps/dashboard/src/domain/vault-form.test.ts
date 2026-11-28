import { Keypair } from "@solana/web3.js";
import { describe, expect, it } from "vitest";

import type { ActivityItem } from "@/contracts/models";

import { formatVaultDelay, latestFreezeActor, MAX_TOKEN_AMOUNT, parsePositiveTokenAmount, validateVaultForm, VAULT_DELAYS, type VaultFormInput } from "./vault-form";

const owner = Keypair.generate().publicKey.toBase58();
const guardian = Keypair.generate().publicKey.toBase58();
const safeAddress = Keypair.generate().publicKey.toBase58();
const destination = Keypair.generate().publicKey.toBase58();
const form = (patch: Partial<VaultFormInput> = {}): VaultFormInput => ({
  guardian, safeAddress, dailyLimit: "100.000001", delaySeconds: 86_400,
  mode: "strict", trusted: [], watchtower: false, ...patch,
});

describe("vault creation validation", () => {
  it("normalizes public keys, labels and exact base units", () => {
    const result = validateVaultForm(form({ guardian: ` ${guardian} `, trusted: [{ label: " Exchange ", address: ` ${destination} ` }] }), owner, 6);
    expect(result).toMatchObject({ ok: true, value: {
      guardian, dailyLimit: 100_000_001n, trusted: [{ label: "Exchange", address: destination }],
    } });
  });

  it.each(["guardian", "safeAddress"] as const)("rejects an invalid or owner %s key", (field) => {
    for (const address of ["", "invalid", owner]) {
      const result = validateVaultForm(form({ [field]: address }), owner, 6);
      expect(result).toMatchObject({ ok: false, errors: { [field]: expect.any(String) } });
    }
  });

  it("requires a valid owner and a known security mode", () => {
    expect(validateVaultForm(form(), "invalid", 6)).toMatchObject({ ok: false, errors: { owner: expect.any(String) } });
    expect(validateVaultForm({ ...form(), mode: "unknown" } as unknown as VaultFormInput, owner, 6))
      .toMatchObject({ ok: false, errors: { mode: expect.any(String) } });
  });

  it.each(["0", "-1", "1e3", "", "0.0000001", "18446744073709.551616"])("rejects invalid or out-of-range limit %s", (dailyLimit) => {
    expect(validateVaultForm(form({ dailyLimit }), owner, 6)).toMatchObject({ ok: false, errors: { dailyLimit: expect.any(String) } });
  });

  it.each([3_599, 2_592_001, 3_600.5, NaN, Infinity])("rejects invalid delay %s", (delaySeconds) => {
    expect(validateVaultForm(form({ delaySeconds }), owner, 6)).toMatchObject({ ok: false, errors: { delaySeconds: expect.any(String) } });
  });

  it("accepts every offered timelock and both modes", () => {
    for (const { seconds } of VAULT_DELAYS) {
      expect(validateVaultForm(form({ delaySeconds: seconds }), owner, 6).ok).toBe(true);
    }
    expect(validateVaultForm(form({ mode: "standard" }), owner, 6).ok).toBe(true);
  });

  it("rejects the owner, invalid and repeated trusted addresses", () => {
    for (const address of [owner, "bad-address"]) {
      expect(validateVaultForm(form({ trusted: [{ label: "", address }] }), owner, 6))
        .toMatchObject({ ok: false, errors: { destinations: [expect.any(String)] } });
    }
    const result = validateVaultForm(form({ trusted: [{ label: "A", address: destination }, { label: "B", address: ` ${destination} ` }] }), owner, 6);
    expect(result).toMatchObject({ ok: false, errors: { destinations: [undefined, expect.any(String)] } });
  });

  it("allows ten destinations but rejects an eleventh", () => {
    const trusted = Array.from({ length: 11 }, () => ({ label: "", address: Keypair.generate().publicKey.toBase58() }));
    expect(validateVaultForm(form({ trusted: trusted.slice(0, 10) }), owner, 6).ok).toBe(true);
    expect(validateVaultForm(form({ trusted }), owner, 6)).toMatchObject({ ok: false, errors: { trusted: expect.any(String) } });
  });
});

describe("deposit amounts", () => {
  it("preserves every base unit, including values above Number.MAX_SAFE_INTEGER", () => {
    expect(parsePositiveTokenAmount("0.000001", 6)).toBe(1n);
    expect(parsePositiveTokenAmount("18446744073709.551615", 6)).toBe(MAX_TOKEN_AMOUNT);
    expect(parsePositiveTokenAmount("9007199254740993", 0)).toBe(9_007_199_254_740_993n);
  });

  it("rejects zero, excess precision, overflow and invalid precision", () => {
    for (const input of ["0", "-1", "0.0000001", "18446744073709.551616"]) expect(parsePositiveTokenAmount(input, 6)).toBeNull();
    for (const decimals of [-1, 19, 1.5, NaN]) expect(parsePositiveTokenAmount("1", decimals)).toBeNull();
  });
});

describe("overview policy details", () => {
  const event = (kind: ActivityItem["kind"], slot: number, actor?: string, index = 0): ActivityItem => ({
    id: `signature:${index}`, signature: "signature", vault: "vault", blockTime: null, slot, kind, actor,
  });

  it("uses the latest freeze event regardless of event order", () => {
    expect(latestFreezeActor([event("vaultFrozen", 2, "guardian"), event("vaultFrozen", 1, "owner")])).toBe("guardian");
    expect(latestFreezeActor([event("vaultFrozen", 1, "owner"), event("vaultFrozen", 2, "guardian")])).toBe("guardian");
  });

  it("does not attribute an old freeze after an unfreeze or invent a missing actor", () => {
    expect(latestFreezeActor([event("vaultFrozen", 1, "owner"), event("vaultUnfrozen", 2)])).toBeNull();
    expect(latestFreezeActor([event("vaultFrozen", 2)])).toBeNull();
    expect(latestFreezeActor([])).toBeNull();
    expect(latestFreezeActor([event("vaultFrozen", 2, "owner", 1), event("vaultUnfrozen", 2, undefined, 2)])).toBeNull();
  });

  it("formats offered and arbitrary on-chain delays without rounding", () => {
    expect(formatVaultDelay(86_400)).toBe("24 hours");
    expect(formatVaultDelay(3_601)).toBe("3,601 seconds");
  });
});
