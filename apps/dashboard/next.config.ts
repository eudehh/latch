import { fileURLToPath } from "node:url";

import type { NextConfig } from "next";

const sdkSource = fileURLToPath(new URL("../../sdk/src/index.ts", import.meta.url));
const watchtowerHttp = process.env.VETO_WATCHTOWER_HTTP ?? "http://127.0.0.1:9464";

const nextConfig: NextConfig = {
  // The SDK is consumed from source, like apps/web does. Its NodeNext-style `./x.js`
  // imports point at `.ts` files, which needs webpack's extensionAlias (hence `--webpack`).
  transpilePackages: ["@veto/sdk"],
  devIndicators: false,
  webpack: (config, { isServer }) => {
    // Anchor's browser build still references Node built-ins it never calls in the browser.
    if (!isServer) config.resolve.fallback = { ...config.resolve.fallback, fs: false, path: false, os: false, crypto: false };
    config.resolve.alias = { ...config.resolve.alias, "@veto/sdk": sdkSource };
    config.resolve.extensionAlias = { ...config.resolve.extensionAlias, ".js": [".ts", ".tsx", ".js"] };
    return config;
  },
  // Watchtower health/metrics without changing the service's CORS policy.
  async rewrites() {
    return [{ source: "/watchtower/:path*", destination: `${watchtowerHttp}/:path*` }];
  },
};

export default nextConfig;
