import { describe, expect, it } from "vitest";

import type { VaultModel } from "@/contracts/models";

import { parseWatchTarget, READ_ONLY_REASON, readOnlyReason, watchQuery } from "./viewer";

const OWNER = "2THXxYqatgkWwcS1LvcjKweJSrawgCxJgyD4pbrTvUE8";
const VAULT = "H5piAPsAt6bzLmvpKJAuEJQAPBMnHFRqjQDZmgjRTFtz";
const params = (entries: Record<string, string>) => new URLSearchParams(entries);
const vault = { owner: OWNER, guardian: VAULT, watchtower: null } as unknown as VaultModel;

describe("parseWatchTarget", () => {
  it("prefers a vault address over an owner address", () => {
    expect(parseWatchTarget(params({ vault: VAULT, owner: OWNER }))).toEqual({ kind: "vault", address: VAULT });
  });

  it("falls back to the owner address", () => {
    expect(parseWatchTarget(params({ owner: ` ${OWNER} ` }))).toEqual({ kind: "owner", address: OWNER });
  });

  it("ignores values that are not public keys", () => {
    expect(parseWatchTarget(params({ vault: "not-a-key" }))).toBeNull();
    expect(parseWatchTarget(params({}))).toBeNull();
  });
});

describe("watchQuery", () => {
  it("keeps the watch target across navigation", () => {
    expect(watchQuery({ kind: "owner", address: OWNER })).toBe(`?owner=${OWNER}`);
    expect(watchQuery(null)).toBe("");
  });
});

describe("readOnlyReason", () => {
  it("blocks wallets without a role while watching", () => {
    expect(readOnlyReason(true, null, vault)).toBe(READ_ONLY_REASON);
    expect(readOnlyReason(true, VAULT.replace("H", "J"), vault)).toBe(READ_ONLY_REASON);
  });

  it("lets the vault's own roles act, and never applies outside watch mode", () => {
    expect(readOnlyReason(true, OWNER, vault)).toBeUndefined();
    expect(readOnlyReason(false, null, vault)).toBeUndefined();
  });
});
