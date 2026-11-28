import { describe, expect, it } from "vitest";

import { errorsForStep, stepHasErrors, WIZARD_STEPS } from "./vault-wizard";

const errors = { guardian: "bad guardian", safeAddress: "bad safe", dailyLimit: "bad limit", destinations: [undefined, "bad destination"] };

describe("vault wizard steps", () => {
  it("scopes errors to the fields of each step", () => {
    expect(errorsForStep(errors, 0)).toEqual({ destinations: [], guardian: "bad guardian" });
    expect(errorsForStep(errors, 1)).toMatchObject({ dailyLimit: "bad limit", destinations: [] });
    expect(errorsForStep(errors, 2)).toMatchObject({ safeAddress: "bad safe", destinations: [undefined, "bad destination"] });
  });

  it("blocks a step only on its own errors", () => {
    expect(stepHasErrors({ destinations: [], safeAddress: "bad safe" }, 0)).toBe(false);
    expect(stepHasErrors({ destinations: [], safeAddress: "bad safe" }, 2)).toBe(true);
    expect(stepHasErrors({ destinations: [undefined, "bad"] }, 2)).toBe(true);
    expect(stepHasErrors({ destinations: [] }, WIZARD_STEPS.length - 1)).toBe(false);
  });
});
