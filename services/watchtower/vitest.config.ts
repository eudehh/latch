import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const sdkSrc = fileURLToPath(new URL("../../sdk/src/index.ts", import.meta.url));

export default defineConfig({
  // Consume the SDK from source inside the monorepo (no build step needed).
  resolve: { alias: { "@veto/sdk": sdkSrc } },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["test/**/*.test.ts"], exclude: ["test/**/*.e2e.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "e2e",
          include: ["test/**/*.e2e.test.ts"],
          // Reuses the SDK's throwaway local validator (ledger in OS tmp, deleted after).
          globalSetup: ["../../sdk/test/validator.setup.ts"],
          testTimeout: 90_000,
          hookTimeout: 120_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
