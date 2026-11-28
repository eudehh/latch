import { PublicKey } from "@solana/web3.js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { VaultModel } from "@/contracts/models";
import { qk } from "@/queries/hooks";

import { useVaultWindow } from "./useVaultWindow";

const mocks = vi.hoisted(() => ({ fetchVault: vi.fn() }));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ veto: { accounts: { fetchVault: mocks.fetchVault } } }) }));

const address = new PublicKey(new Uint8Array(32).fill(1)).toBase58();
const amount = (raw: bigint) => ({ raw, symbol: "USDC-dev", decimals: 6 });
const vault: VaultModel = {
  address, owner: address, guardian: address, mint: address, tokenAccount: address,
  watchtower: null, status: "active", trusted: [], balance: amount(1n), outstanding: amount(0n),
  windowSpent: amount(100_000_000n), policyVersion: 0n,
  policy: { safeAddress: address, dailyLimit: amount(100_000_000n), delaySeconds: 86_400, mode: "strict" },
};

beforeEach(() => {
  mocks.fetchVault.mockReset();
  vi.spyOn(Date, "now").mockReturnValue(100_000_000);
});

function renderWindow() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { ...renderHook(() => useVaultWindow(vault), { wrapper }), client };
}

describe("current spending window", () => {
  it("uses the SDK's timestamp to roll an expired window instead of showing stale gateway spending", async () => {
    mocks.fetchVault.mockResolvedValue({ policy: { dailyLimit: 100_000_000n }, window: { startedAt: 13_600, spent: 100_000_000n } });
    const { result } = renderWindow();
    await waitFor(() => expect(result.current.remaining).toBe(100_000_000n));
    expect(mocks.fetchVault).toHaveBeenCalledWith(new PublicKey(address));
  });

  it("refreshes the current allowance when ordinary vault queries are invalidated", async () => {
    mocks.fetchVault.mockResolvedValue({ policy: { dailyLimit: 100_000_000n }, window: { startedAt: 99_000, spent: 40_000_000n } });
    const { result, client } = renderWindow();
    await waitFor(() => expect(result.current.remaining).toBe(60_000_000n));
    mocks.fetchVault.mockResolvedValue({ policy: { dailyLimit: 100_000_000n }, window: { startedAt: 99_000, spent: 120_000_000n } });
    await act(async () => { await client.invalidateQueries({ queryKey: qk.vault(address) }); });
    await waitFor(() => expect(result.current.remaining).toBe(0n));
  });

  it("reports a missing vault as an error rather than inventing an allowance", async () => {
    mocks.fetchVault.mockResolvedValue(null);
    const { result } = renderWindow();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.remaining).toBeNull();
  });
});
