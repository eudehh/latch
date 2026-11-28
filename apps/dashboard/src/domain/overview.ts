//! What the Overview says about a vault, derived only from on-chain state and events.

import type { ActivityItem, ActivityKind, Address, RequestModel, VaultModel } from "@/contracts/models";
import type { ProtectionState } from "./protection";
import { remainingInstantLimit } from "./withdrawal";

export const DAY_SECONDS = 86_400;

export interface InstantWindow {
  /** What can leave instantly right now, to trusted destinations. Zero while frozen. */
  available: bigint;
  /** When the 24h spending window resets, if any of it is spent. */
  resetsAt: number | null;
}

export function instantWindow(vault: VaultModel, spentWindow: { startedAt?: number; spent: bigint }, nowUnix: number): InstantWindow {
  const live = { ...vault, windowStartedAt: spentWindow.startedAt, windowSpent: { ...vault.windowSpent, raw: spentWindow.spent } };
  const remaining = remainingInstantLimit(live, nowUnix);
  const open = spentWindow.startedAt !== undefined && nowUnix - spentWindow.startedAt < DAY_SECONDS && spentWindow.spent > 0n;
  return {
    available: vault.status === "frozen" ? 0n : remaining,
    resetsAt: open && spentWindow.startedAt !== undefined ? spentWindow.startedAt + DAY_SECONDS : null,
  };
}

/** Whole-number percentage, capped to 0..100, safe for zero denominators. */
export function percentOf(part: bigint, whole: bigint): number {
  if (whole <= 0n || part <= 0n) return 0;
  if (part >= whole) return 100;
  return Number((part * 100n) / whole);
}

const OUTFLOWS: readonly ActivityKind[] = ["trustedWithdrawal", "withdrawalExecuted", "rescued"];

/**
 * Per-day totals of events of the given kinds, oldest first, for the last `days` days.
 * Returns null when there is nothing to draw, so no empty or invented chart is shown.
 */
export function dailyTotals(events: readonly ActivityItem[], kinds: readonly ActivityKind[], nowUnix: number, days = 6): bigint[] | null {
  const today = Math.floor(nowUnix / DAY_SECONDS);
  const totals = Array.from({ length: days }, () => 0n);
  let any = false;
  for (const event of events) {
    if (!kinds.includes(event.kind) || event.blockTime === null || !event.amount) continue;
    const index = days - 1 - (today - Math.floor(event.blockTime / DAY_SECONDS));
    if (index < 0 || index >= days) continue;
    totals[index] = (totals[index] ?? 0n) + event.amount.raw;
    any = true;
  }
  return any ? totals : null;
}

export const dailyDeposits = (events: readonly ActivityItem[], nowUnix: number) => dailyTotals(events, ["deposited"], nowUnix);
export const dailyOutflows = (events: readonly ActivityItem[], nowUnix: number) => dailyTotals(events, OUTFLOWS, nowUnix);

export interface WatchtowerDecision {
  kind: "froze" | "cancelled";
  blockTime: number | null;
}

/** The newest action the vault's own watchtower key took, from recent events. */
export function lastWatchtowerDecision(vault: Pick<VaultModel, "watchtower">, events: readonly ActivityItem[]): WatchtowerDecision | null {
  if (!vault.watchtower) return null;
  const hit = [...events]
    .sort((a, b) => b.slot - a.slot)
    .find((e) => e.actor === vault.watchtower && (e.kind === "vaultFrozen" || e.kind === "withdrawalCanceled"));
  return hit ? { kind: hit.kind === "vaultFrozen" ? "froze" : "cancelled", blockTime: hit.blockTime } : null;
}

export function openRequests(requests: readonly RequestModel[]): RequestModel[] {
  return requests.filter((r) => r.live).sort((a, b) => b.requestedAt - a.requestedAt);
}

export type RoleName = "owner" | "guardian" | "watchtower";

export function roleOf(vault: Pick<VaultModel, "owner" | "guardian" | "watchtower">, actor: Address | null | undefined): RoleName | null {
  if (!actor) return null;
  if (actor === vault.owner) return "owner";
  if (actor === vault.guardian) return "guardian";
  if (actor === vault.watchtower) return "watchtower";
  return null;
}

export const HEADLINE: Record<ProtectionState, string> = {
  unprotected: "This wallet has no vault yet",
  "configured-empty": "Your vault is ready. Deposit to protect assets",
  protected: "Your vault is protected",
  pending: "Your vault is protected. A withdrawal is waiting",
  frozen: "Your vault is frozen",
  unknown: "Your vault's status is unavailable",
};

export const ROLE_TITLE: Record<RoleName, string> = { owner: "the owner", guardian: "the guardian", watchtower: "the watchtower" };
