import { describe, expect, it } from "vitest";

import type { PolicyModel } from "@/contracts/models";

import { classifyPolicyChange, hoursToSeconds, requiredSigners, validateDelay } from "./policy-change";

const current: PolicyModel = {
  safeAddress: "Safe111",
  dailyLimit: { raw: 1_000n, decimals: 6, symbol: "USDC-dev" },
  delaySeconds: 3_600,
  mode: "standard",
};
const same = { safeAddress: "Safe111", dailyLimit: 1_000n, delaySeconds: 3_600, mode: "standard" as const };

describe("classifyPolicyChange", () => {
  it("reports no change for an identical policy", () => {
    expect(classifyPolicyChange(current, same)).toEqual({ kind: "none" });
  });

  it("treats a lower limit, longer delay and strict mode as tightening", () => {
    expect(classifyPolicyChange(current, { ...same, dailyLimit: 10n, delaySeconds: 7_200, mode: "strict" })).toEqual({
      kind: "tighten",
      tightened: ["dailyLimit", "delaySeconds", "mode"],
    });
  });

  it("treats each weakening as a relaxation", () => {
    expect(classifyPolicyChange(current, { ...same, dailyLimit: 1_001n }).kind).toBe("relax");
    expect(classifyPolicyChange({ ...current, delaySeconds: 7_200 }, same).kind).toBe("relax");
    expect(classifyPolicyChange({ ...current, mode: "strict" }, same).kind).toBe("relax");
    expect(classifyPolicyChange(current, { ...same, safeAddress: "Other" }).kind).toBe("relax");
  });

  it("a mixed change is a relaxation, because the weakest part decides", () => {
    expect(classifyPolicyChange(current, { ...same, dailyLimit: 5_000n, mode: "strict" })).toEqual({
      kind: "relax",
      relaxed: ["dailyLimit"],
      tightened: ["mode"],
    });
  });
});

describe("signers and validation", () => {
  it("maps the change kind to who must sign", () => {
    expect(requiredSigners({ kind: "none" })).toBeNull();
    expect(requiredSigners({ kind: "tighten", tightened: ["mode"] })).toBe("owner-or-guardian");
    expect(requiredSigners({ kind: "relax", relaxed: ["mode"], tightened: [] })).toBe("owner-and-guardian");
  });

  it("enforces the program's delay bounds", () => {
    expect(validateDelay(3_599)).toMatch(/at least 1 hour/);
    expect(validateDelay(30 * 86_400 + 1)).toMatch(/at most 30 days/);
    expect(validateDelay(86_400)).toBeNull();
  });

  it("parses whole hours only", () => {
    expect(hoursToSeconds("24")).toBe(86_400);
    expect(hoursToSeconds("1.5")).toBeNull();
    expect(hoursToSeconds("")).toBeNull();
  });
});
