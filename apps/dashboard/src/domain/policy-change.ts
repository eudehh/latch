//! Classifies a proposed policy against the live one. Mirrors `Policy::is_relaxation_of`
//! in the program: anything weaker (or a moved safe address) needs owner AND guardian.

import type { PolicyModel, SecurityMode } from "@/contracts/models";

export const MIN_DELAY_SECONDS = 3_600;
export const MAX_DELAY_SECONDS = 30 * 86_400;

export type PolicyField = "dailyLimit" | "delaySeconds" | "mode" | "safeAddress";

export type PolicyChange =
  | { kind: "none" }
  | { kind: "tighten"; tightened: PolicyField[] }
  | { kind: "relax"; relaxed: PolicyField[]; tightened: PolicyField[] };

const STRICTNESS: Record<SecurityMode, number> = { standard: 0, strict: 1 };

export function classifyPolicyChange(current: PolicyModel, next: Omit<PolicyModel, "dailyLimit"> & { dailyLimit: bigint }): PolicyChange {
  const relaxed: PolicyField[] = [];
  const tightened: PolicyField[] = [];

  if (next.dailyLimit > current.dailyLimit.raw) relaxed.push("dailyLimit");
  else if (next.dailyLimit < current.dailyLimit.raw) tightened.push("dailyLimit");

  if (next.delaySeconds < current.delaySeconds) relaxed.push("delaySeconds");
  else if (next.delaySeconds > current.delaySeconds) tightened.push("delaySeconds");

  if (STRICTNESS[next.mode] < STRICTNESS[current.mode]) relaxed.push("mode");
  else if (STRICTNESS[next.mode] > STRICTNESS[current.mode]) tightened.push("mode");

  if (next.safeAddress !== current.safeAddress) relaxed.push("safeAddress");

  if (relaxed.length > 0) return { kind: "relax", relaxed, tightened };
  if (tightened.length > 0) return { kind: "tighten", tightened };
  return { kind: "none" };
}

export const FIELD_LABEL: Record<PolicyField, string> = {
  dailyLimit: "Daily limit",
  delaySeconds: "Timelock",
  mode: "Security mode",
  safeAddress: "Safe address",
};

export type SignerRequirement = "owner-or-guardian" | "owner-and-guardian";

export function requiredSigners(change: PolicyChange): SignerRequirement | null {
  if (change.kind === "none") return null;
  return change.kind === "relax" ? "owner-and-guardian" : "owner-or-guardian";
}

export const SIGNER_COPY: Record<SignerRequirement, string> = {
  "owner-or-guardian": "Tightening: the owner or the guardian can sign alone.",
  "owner-and-guardian": "Relaxing: the owner and the guardian must both sign.",
};

/** Returns an error message, or null when the delay is acceptable to the program. */
export function validateDelay(seconds: number): string | null {
  if (!Number.isInteger(seconds)) return "Enter a whole number of hours.";
  if (seconds < MIN_DELAY_SECONDS) return "The timelock must be at least 1 hour.";
  if (seconds > MAX_DELAY_SECONDS) return "The timelock can be at most 30 days.";
  return null;
}

export function hoursToSeconds(input: string): number | null {
  const s = input.trim();
  if (!/^\d+$/.test(s)) return null;
  return Number(s) * 3_600;
}
