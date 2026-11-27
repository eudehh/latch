import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./test/validator.setup.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // One local validator is shared; run files serially to keep it simple.
    fileParallelism: false,
  },
});
