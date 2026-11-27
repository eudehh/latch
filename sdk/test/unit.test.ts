// Pure units: no network calls.

import { Keypair } from "@solana/web3.js";
import { describe, expect, it } from "vitest";

import { decodePolicy, encodePolicy } from "../src/codec.js";
import { chunk, parseVetoError, VetoError, type Policy } from "../src/index.js";

describe("codec", () => {
  it("round-trips a policy without losing u64 precision", () => {
    const p: Policy = {
      safeAddress: Keypair.generate().publicKey,
      dailyLimit: 18_446_744_073_709_551_615n, // u64::MAX
      delaySeconds: 86_400,
      mode: "strict",
    };
    expect(decodePolicy(encodePolicy(p))).toEqual(p);
  });
});

describe("errors", () => {
  it("decodes Anchor error logs", () => {
    const err = { logs: ["Program log: AnchorError ... Error Code: VaultFrozen. Error Number: 6002."] };
    const parsed = parseVetoError(err);
    expect(parsed).toBeInstanceOf(VetoError);
    expect(parsed!.errorName).toBe("VaultFrozen");
  });

  it("decodes hex custom program errors", () => {
    const parsed = parseVetoError(new Error("failed: custom program error: 0x1772")); // 6002
    expect(parsed!.errorName).toBe("VaultFrozen");
  });

  it("returns null for non-program errors", () => {
    expect(parseVetoError(new Error("Blockhash not found"))).toBeNull();
    expect(parseVetoError(new Error("custom program error: 0x1"))).toBeNull(); // token program, not ours
  });
});

describe("chunk", () => {
  it("splits into fixed-size batches", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 3)).toEqual([]);
    expect(() => chunk([1], 0)).toThrow();
  });
});
