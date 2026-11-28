// Regression: browsers have no global Buffer. The SDK touches Buffer at module
// load, so the polyfill must run before it. (Node always has Buffer, which is
// why this crashed in Safari while every other test passed.)

import { expect, it } from "vitest";

it("loads the SDK in a Buffer-less environment via the router's path", async () => {
  const g = globalThis as { Buffer?: unknown };
  const original = g.Buffer;
  delete g.Buffer;
  try {
    await import("./polyfills");
    expect(g.Buffer).toBeDefined();
    const sdk = await import("@veto/sdk");
    expect(sdk.SEEDS.vault.toString()).toBe("vault");
  } finally {
    g.Buffer = original;
  }
});
