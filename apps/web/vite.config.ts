/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Consume the SDK from source inside the monorepo.
      "@veto/sdk": r("../../sdk/src/index.ts"),
      "@": r("./src"),
    },
  },
  // web3.js v1 expects Node's Buffer/global in the browser.
  define: { global: "globalThis" },
  server: {
    port: 5173,
    // Tunnels (ngrok) need their host allowed explicitly.
    allowedHosts: [".ngrok-free.app", ".ngrok.app", ".ngrok.io"],
    fs: {
      // The dev server can read the whole monorepo (to serve the SDK source).
      // Never let it serve key material, wherever it sits.
      deny: [".env", ".env.*", "*.{crt,pem,key}", "**/.git/**", "**/*keypair*.json", "**/id.json", "**/wallet*.json", "**/target/**"],
    },
    proxy: {
      // Watchtower health/metrics without changing the service's CORS policy.
      "/watchtower": {
        target: process.env.VETO_WATCHTOWER_HTTP ?? "http://127.0.0.1:9464",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/watchtower/, ""),
      },
    },
  },
  preview: {
    port: 4173,
    allowedHosts: [".ngrok-free.app", ".ngrok.app", ".ngrok.io"],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
