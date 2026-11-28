import { afterEach, describe, expect, it, vi } from "vitest";

import { readConfig } from "./config";

describe("readConfig RPC", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses a full URL as is and keeps the default websocket", () => {
    const config = readConfig({ NEXT_PUBLIC_SOLANA_CLUSTER: "devnet", NEXT_PUBLIC_RPC_URL: "https://rpc.example" });
    expect(config.rpcUrl).toBe("https://rpc.example");
    expect(config.wsUrl).toBeUndefined();
  });

  it("resolves a proxy path against the page origin and subscribes on the public websocket", () => {
    const config = readConfig({ NEXT_PUBLIC_SOLANA_CLUSTER: "devnet", NEXT_PUBLIC_RPC_URL: "/api/rpc" });
    expect(config.rpcUrl).toBe(`${window.location.origin}/api/rpc`);
    expect(config.wsUrl).toBe("wss://api.devnet.solana.com");
  });
});
