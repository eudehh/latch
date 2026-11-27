//! The MVP rule set. Each rule targets one attacker behaviour from the threat model.

import type { Finding, Rule, RuleContext, Severity } from "./types.js";
import type { DomainEvent } from "../events.js";

export * from "./types.js";

export interface RuleConfig {
  /** amount/balance ratios. */
  largeAmountMedium: number;
  largeAmountHigh: number;
  largeAmountCritical: number;
  burstWindowMs: number;
  burstCount: number;
  crossVaultWindowMs: number;
  crossVaultCount: number;
  /** Fraction of the daily limit used that counts as "draining via trusted". */
  trustedDrainRatio: number;
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  largeAmountMedium: 0.2,
  largeAmountHigh: 0.5,
  largeAmountCritical: 0.9,
  burstWindowMs: 10 * 60_000,
  burstCount: 3,
  crossVaultWindowMs: 10 * 60_000,
  crossVaultCount: 2,
  trustedDrainRatio: 0.9,
};

const finding = (ruleId: string, severity: Severity, reason: string): Finding => ({ ruleId, severity, reason });

/** Funds headed to a wallet the owner never whitelisted: the classic drainer move. */
export const untrustedDestination: Rule = {
  id: "untrusted-destination",
  evaluate(e) {
    if (e.kind !== "withdrawalRequested" || e.destinationTrusted) return null;
    return finding(this.id, "high", `destination owner ${e.destinationOwner} is not whitelisted`);
  },
};

/** Requests for most of the vault. Ratios use integer math (bigint), no float rounding. */
export function largeAmount(cfg: RuleConfig): Rule {
  return {
    id: "large-amount",
    evaluate(e, { vault }) {
      if (e.kind !== "withdrawalRequested" || vault.balance === 0n) return null;
      const bps = Number((e.amount * 10_000n) / vault.balance); // basis points
      const pct = bps / 100;
      if (bps >= cfg.largeAmountCritical * 10_000) return finding(this.id, "critical", `requests ${pct}% of vault balance`);
      if (bps >= cfg.largeAmountHigh * 10_000) return finding(this.id, "high", `requests ${pct}% of vault balance`);
      if (bps >= cfg.largeAmountMedium * 10_000) return finding(this.id, "medium", `requests ${pct}% of vault balance`);
      return null;
    },
  };
}

/** Many requests in a short time: probing or splitting to stay under radar. */
export function requestBurst(cfg: RuleConfig): Rule {
  return {
    id: "request-burst",
    evaluate(e, { activity, now }) {
      if (e.kind !== "withdrawalRequested") return null;
      const n = activity.recentRequestsOnVault(e.vault, now - cfg.burstWindowMs);
      return n >= cfg.burstCount
        ? finding(this.id, "high", `${n} requests on this vault within ${cfg.burstWindowMs / 60_000} min`)
        : null;
    },
  };
}

/** Simultaneous requests across vaults of one guardian: a seed phrase reused across wallets was stolen. */
export function crossVault(cfg: RuleConfig): Rule {
  return {
    id: "cross-vault",
    evaluate(e, { vault, activity, now }) {
      if (e.kind !== "withdrawalRequested") return null;
      const n = activity.vaultsWithRecentRequests(vault.guardian, now - cfg.crossVaultWindowMs);
      return n >= cfg.crossVaultCount
        ? finding(this.id, "critical", `requests on ${n} vaults of the same guardian within ${cfg.crossVaultWindowMs / 60_000} min`)
        : null;
    },
  };
}

/**
 * Tripwire: the program only lets the GUARDIAN revoke the watchtower (a stolen
 * owner key must not switch off auto-freeze). A revocation by anyone else means
 * the program no longer behaves as audited (e.g. an upgrade): alert at the
 * highest level. Alert only, since we just lost freeze rights.
 */
export const defenseTampering: Rule = {
  id: "defense-tampering",
  evaluate(e, { vault }) {
    if (e.kind !== "watchtowerRevoked" || e.revokedBy === vault.guardian) return null;
    return finding(this.id, "critical", `watchtower revoked by ${e.revokedBy}, which is not the guardian`);
  },
};

/** Trusted withdrawals that max out the daily limit. Can't be frozen retroactively, but the guardian should know. */
export function trustedDrain(cfg: RuleConfig): Rule {
  return {
    id: "trusted-drain",
    evaluate(e, { vault }) {
      if (e.kind !== "trustedWithdrawal" || vault.dailyLimit === 0n) return null;
      const used = Number((e.windowSpent * 10_000n) / vault.dailyLimit) / 10_000;
      return used >= cfg.trustedDrainRatio
        ? finding(this.id, "medium", `${Math.round(used * 100)}% of the daily instant limit used`)
        : null;
    },
  };
}

export function defaultRules(cfg: RuleConfig = DEFAULT_RULE_CONFIG): Rule[] {
  return [
    untrustedDestination,
    largeAmount(cfg),
    requestBurst(cfg),
    crossVault(cfg),
    defenseTampering,
    trustedDrain(cfg),
  ];
}

export type { DomainEvent, RuleContext };
