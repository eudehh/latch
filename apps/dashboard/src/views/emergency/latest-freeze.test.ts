import { describe, expect, it } from "vitest";

import type { ActivityItem, VaultModel } from "@/contracts/models";

import { latestFreeze } from "./latest-freeze";

const vault = { owner: "O", guardian: "G", watchtower: "W" } as VaultModel;
const item = (kind: ActivityItem["kind"], actor?: string, blockTime: number | null = 100): ActivityItem => ({
  id: kind + String(actor),
  signature: "s",
  slot: 1,
  blockTime,
  vault: "V",
  kind,
  actor,
});

describe("latestFreeze", () => {
  it("returns null when no freeze is in the recent activity", () => {
    expect(latestFreeze(vault, [item("deposited", "O")])).toBeNull();
  });

  it("picks the newest freeze and names the role", () => {
    const found = latestFreeze(vault, [item("vaultFrozen", "W", 300), item("vaultFrozen", "O", 100)]);
    expect(found).toEqual({ actor: "W", role: "watchtower", blockTime: 300 });
  });

  it("keeps the actor but no role for an unknown key", () => {
    expect(latestFreeze(vault, [item("vaultFrozen", "X")])?.role).toBeNull();
  });
});
