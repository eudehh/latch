import { describe, expect, it } from "vitest";

import { InMemoryActivityStore } from "../src/adapters/memory/activity-store.js";
import { RiskEngine } from "../src/domain/engine.js";
import type { DomainEvent } from "../src/domain/events.js";
import {
  DEFAULT_RULE_CONFIG as CFG,
  crossVault,
  defaultRules,
  defenseTampering,
  largeAmount,
  requestBurst,
  trustedDrain,
  untrustedDestination,
} from "../src/domain/rules/index.js";
import { T0, requested, vault } from "./fakes.js";

const ctx = (over: Partial<Parameters<typeof untrustedDestination.evaluate>[1]> = {}) => ({
  vault: vault(),
  activity: new InMemoryActivityStore(),
  now: T0,
  ...over,
});

describe("rules", () => {
  it("untrusted-destination flags only non-whitelisted destinations", () => {
    expect(untrustedDestination.evaluate(requested(), ctx())?.severity).toBe("high");
    expect(untrustedDestination.evaluate(requested({ destinationTrusted: true }), ctx())).toBeNull();
  });

  it("large-amount grades by share of the vault, using exact integer math", () => {
    const rule = largeAmount(CFG);
    const sev = (amount: bigint) => rule.evaluate(requested({ amount }), ctx())?.severity ?? null;
    expect(sev(100n)).toBeNull(); // 10%
    expect(sev(200n)).toBe("medium"); // 20%
    expect(sev(500n)).toBe("high"); // 50%
    expect(sev(900n)).toBe("critical"); // 90%
    expect(rule.evaluate(requested(), ctx({ vault: vault({ balance: 0n }) }))).toBeNull();
  });

  it("request-burst counts requests on the vault within the window", () => {
    const activity = new InMemoryActivityStore();
    const rule = requestBurst(CFG);
    activity.recordRequest("VaultA", "GuardianA", T0 - CFG.burstWindowMs - 1); // too old
    activity.recordRequest("VaultA", "GuardianA", T0 - 1000);
    activity.recordRequest("VaultA", "GuardianA", T0 - 500);
    expect(rule.evaluate(requested(), ctx({ activity }))).toBeNull();
    activity.recordRequest("VaultA", "GuardianA", T0);
    expect(rule.evaluate(requested(), ctx({ activity }))?.severity).toBe("high");
  });

  it("cross-vault detects simultaneous requests on several vaults of one guardian", () => {
    const activity = new InMemoryActivityStore();
    const rule = crossVault(CFG);
    activity.recordRequest("VaultA", "GuardianA", T0);
    expect(rule.evaluate(requested(), ctx({ activity }))).toBeNull();
    activity.recordRequest("VaultB", "GuardianA", T0);
    activity.recordRequest("VaultC", "OtherGuardian", T0);
    const f = rule.evaluate(requested(), ctx({ activity }));
    expect(f?.severity).toBe("critical");
    expect(f?.reason).toContain("2 vaults");
  });

  it("defense-tampering: a guardian revocation is legitimate, anyone else trips the wire", () => {
    const base = { signature: "s", slot: 1, index: 0, blockTime: null, observedAt: T0 };
    const byGuardian: DomainEvent = { ...base, kind: "watchtowerRevoked", vault: "VaultA", watchtower: "W", revokedBy: "GuardianA" };
    const byOwner: DomainEvent = { ...byGuardian, revokedBy: "OwnerA" };
    expect(defenseTampering.evaluate(byGuardian, ctx())).toBeNull();
    expect(defenseTampering.evaluate(byOwner, ctx())?.severity).toBe("critical");
  });

  it("trusted-drain fires near the daily limit", () => {
    const base = { signature: "s", slot: 1, index: 0, blockTime: null, observedAt: T0 };
    const ev = (windowSpent: bigint): DomainEvent => ({
      ...base,
      kind: "trustedWithdrawal",
      vault: "VaultA",
      destination: "D",
      amount: 1n,
      windowSpent,
    });
    expect(trustedDrain(CFG).evaluate(ev(50n), ctx())).toBeNull();
    expect(trustedDrain(CFG).evaluate(ev(95n), ctx())?.severity).toBe("medium");
  });
});

describe("engine decisions", () => {
  const engine = new RiskEngine(defaultRules());

  it("freezes an untrusted request for most of the vault", () => {
    const a = engine.assess(requested({ amount: 600n }), ctx(), true);
    expect(a.action).toBe("freeze");
    expect(a.findings.map((f) => f.ruleId).sort()).toEqual(["large-amount", "untrusted-destination"]);
  });

  it("only alerts for a small untrusted request (a payment, not a drain)", () => {
    expect(engine.assess(requested({ amount: 10n }), ctx(), true).action).toBe("alert");
  });

  it("ignores a small trusted request", () => {
    expect(engine.assess(requested({ amount: 10n, destinationTrusted: true }), ctx(), true).action).toBe("none");
  });

  it("never auto-freezes a vault that did not opt in", () => {
    expect(engine.assess(requested({ amount: 1_000n }), ctx(), false).action).toBe("alert-freeze-recommended");
  });

  it("does not freeze an already frozen vault", () => {
    const a = engine.assess(requested({ amount: 1_000n }), ctx({ vault: vault({ status: "frozen" }) }), true);
    expect(a.action).toBe("alert");
  });

  it("is deterministic", () => {
    const e = requested({ amount: 700n });
    const c = ctx();
    expect(engine.assess(e, c, true)).toEqual(engine.assess(e, c, true));
  });
});
