import { Keypair } from "@solana/web3.js";
import { describe, expect, it } from "vitest";

import { GUARDIAN_KEY_STORAGE, loadOrCreateGuardianKey } from "./guardian-key";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe("guardian key", () => {
  it("creates a key once and loads the same one afterwards", () => {
    const storage = memoryStorage();
    const first = loadOrCreateGuardianKey(storage);
    const second = loadOrCreateGuardianKey(storage);
    expect(first.persisted).toBe(true);
    expect(second.keypair.publicKey.equals(first.keypair.publicKey)).toBe(true);
  });

  it("replaces a corrupt entry instead of crashing", () => {
    const storage = memoryStorage({ [GUARDIAN_KEY_STORAGE]: "not json" });
    const key = loadOrCreateGuardianKey(storage);
    expect(key.persisted).toBe(true);
    expect(JSON.parse(storage.data[GUARDIAN_KEY_STORAGE] ?? "[]")).toHaveLength(64);
  });

  it("still works, flagged as not persisted, when storage is unavailable", () => {
    expect(loadOrCreateGuardianKey(null).persisted).toBe(false);
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const key = loadOrCreateGuardianKey(broken);
    expect(key.persisted).toBe(false);
    expect(key.keypair).toBeInstanceOf(Keypair);
  });
});
