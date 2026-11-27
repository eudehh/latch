//! Turns findings into one explainable decision. Deterministic: the off-chain
//! score can only trigger defensive actions (freeze); it can never shorten an
//! on-chain delay or approve anything.

import type { DomainEvent } from "./events.js";
import { SEVERITY_WEIGHT, type Finding, type Rule, type RuleContext, type Severity } from "./rules/types.js";

export type Action =
  | "none"
  /** Notify the guardian. */
  | "alert"
  /** Freeze recommended, but this vault hasn't opted in to auto-freeze: alert loudly instead. */
  | "alert-freeze-recommended"
  | "freeze";

export interface Assessment {
  findings: Finding[];
  score: number;
  severity: Severity | null;
  action: Action;
}

export interface EngineConfig {
  alertThreshold: number;
  freezeThreshold: number;
}

/** untrusted (6) + >=50% (6) = 12 => freeze; untrusted alone (6) => alert; any critical (10) => freeze. */
export const DEFAULT_ENGINE_CONFIG: EngineConfig = { alertThreshold: 3, freezeThreshold: 10 };

const ORDER: Severity[] = ["low", "medium", "high", "critical"];

export class RiskEngine {
  constructor(
    private readonly rules: readonly Rule[],
    private readonly cfg: EngineConfig = DEFAULT_ENGINE_CONFIG,
  ) {}

  /** `autoFreezeEnabled`: this vault authorized OUR watchtower key. */
  assess(event: DomainEvent, ctx: RuleContext, autoFreezeEnabled: boolean): Assessment {
    const findings = this.rules.map((r) => r.evaluate(event, ctx)).filter((f): f is Finding => f !== null);
    const score = findings.reduce((s, f) => s + SEVERITY_WEIGHT[f.severity], 0);
    const severity = findings.reduce<Severity | null>(
      (max, f) => (max === null || ORDER.indexOf(f.severity) > ORDER.indexOf(max) ? f.severity : max),
      null,
    );
    return { findings, score, severity, action: this.decide(score, ctx, autoFreezeEnabled) };
  }

  private decide(score: number, ctx: RuleContext, autoFreezeEnabled: boolean): Action {
    if (score >= this.cfg.freezeThreshold) {
      if (ctx.vault.status === "frozen") return "alert"; // already safe; still tell the guardian
      return autoFreezeEnabled ? "freeze" : "alert-freeze-recommended";
    }
    return score >= this.cfg.alertThreshold ? "alert" : "none";
  }
}
