//! Derived protection state. The single place that decides what the UI may
//! call "protected". Connecting a wallet is never enough: only assets that
//! are deposited in a vault are protected.

import type { Address, RequestModel, VaultModel, WatchtowerService } from "@/contracts/models";

export type ProtectionState =
  /** Wallet connected, but no vault exists for it. Nothing is protected. */
  | "unprotected"
  /** Vault exists but holds nothing. Policies are set, no assets covered yet. */
  | "configured-empty"
  /** Assets are in an active vault. */
  | "protected"
  /** Protected, with at least one live withdrawal waiting in its timelock. */
  | "pending"
  /** Vault frozen: nothing can leave except guardian rescue to the safe address. */
  | "frozen"
  /** Vault exists but its balance could not be read. Don't guess. */
  | "unknown";

export function protectionState(vault: VaultModel | null, requests: readonly RequestModel[] = []): ProtectionState {
  if (!vault) return "unprotected";
  if (vault.status === "frozen") return "frozen";
  if (vault.balance === null) return "unknown";
  if (vault.balance.raw === 0n) return "configured-empty";
  return requests.some((r) => r.live) ? "pending" : "protected";
}

export const PROTECTION_COPY: Record<ProtectionState, { label: string; tone: Tone; detail: string }> = {
  unprotected: {
    label: "Unprotected",
    tone: "neutral",
    detail: "This wallet has no vault. Its assets can move with a single signature.",
  },
  "configured-empty": {
    label: "Vault ready, no deposits",
    tone: "neutral",
    detail: "Policies are set, but nothing is deposited yet. Only assets inside the vault are protected.",
  },
  protected: { label: "Protected", tone: "protected", detail: "Assets in this vault move only under its policy." },
  pending: {
    label: "Withdrawal pending",
    tone: "pending",
    detail: "A withdrawal is waiting out its timelock. Review it before it becomes executable.",
  },
  frozen: {
    label: "Frozen",
    tone: "emergency",
    detail: "Nothing can leave this vault except a guardian rescue to the safe address.",
  },
  unknown: { label: "Status unavailable", tone: "neutral", detail: "The vault balance could not be read from the network." },
};

export type Tone = "neutral" | "protected" | "pending" | "emergency";

// ---------------------------------------------------------------------------

export type WatchtowerCoverage =
  /** Vault authorized OUR watchtower key, and the service answers. */
  | "monitored"
  /** Opted in, but the service is not reachable right now. Auto-freeze may not happen. */
  | "opted-in-offline"
  /** Vault authorized a different watchtower key than the one this app knows. */
  | "other-watchtower"
  /** Vault never authorized a watchtower: alerts possible, auto-freeze impossible. */
  | "not-opted-in"
  /** This app has no watchtower configured, so coverage cannot be determined. */
  | "unknown";

export function watchtowerCoverage(
  vault: Pick<VaultModel, "watchtower">,
  service: WatchtowerService,
  knownWatchtower: Address | null,
): WatchtowerCoverage {
  if (!vault.watchtower) return "not-opted-in";
  if (!knownWatchtower) return "unknown";
  if (vault.watchtower !== knownWatchtower) return "other-watchtower";
  return service.state === "online" ? "monitored" : "opted-in-offline";
}

export const COVERAGE_COPY: Record<WatchtowerCoverage, { label: string; tone: Tone }> = {
  monitored: { label: "Monitored · auto-freeze on", tone: "protected" },
  "opted-in-offline": { label: "Watchtower unreachable", tone: "pending" },
  "other-watchtower": { label: "External watchtower", tone: "neutral" },
  "not-opted-in": { label: "Auto-freeze off", tone: "neutral" },
  unknown: { label: "Watchtower not configured", tone: "neutral" },
};
