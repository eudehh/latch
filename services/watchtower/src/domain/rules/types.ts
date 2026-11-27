import type { DomainEvent } from "../events.js";
import type { ActivityView, VaultSnapshot } from "../vault.js";

export type Severity = "low" | "medium" | "high" | "critical";

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  low: 1,
  medium: 3,
  high: 6,
  critical: 10,
};

export interface Finding {
  ruleId: string;
  severity: Severity;
  reason: string;
}

export interface RuleContext {
  vault: VaultSnapshot;
  activity: ActivityView;
  /** Evaluation time (ms). Rules never read the wall clock themselves. */
  now: number;
}

/**
 * A deterministic risk rule: same event + same context => same finding.
 * Pure: no I/O, no clock, no randomness. That makes every rule unit-testable
 * and every decision explainable after the fact.
 */
export interface Rule {
  readonly id: string;
  evaluate(event: DomainEvent, ctx: RuleContext): Finding | null;
}
