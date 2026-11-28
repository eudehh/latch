import type { ActivityItem, Address, VaultModel } from "@/contracts/models";

export interface FreezeInfo {
  actor: Address | null;
  /** Who the actor is for this vault; null when the key holds no role (or is unknown). */
  role: "owner" | "guardian" | "watchtower" | null;
  blockTime: number | null;
}

/** Activity arrives newest first, so the first `vaultFrozen` is the freeze that is still in force. */
export function latestFreeze(vault: VaultModel, activity: readonly ActivityItem[]): FreezeInfo | null {
  const hit = activity.find((a) => a.kind === "vaultFrozen");
  if (!hit) return null;
  const actor = hit.actor ?? null;
  const role =
    actor === null ? null : actor === vault.owner ? "owner" : actor === vault.guardian ? "guardian" : actor === vault.watchtower ? "watchtower" : null;
  return { actor, role, blockTime: hit.blockTime };
}
