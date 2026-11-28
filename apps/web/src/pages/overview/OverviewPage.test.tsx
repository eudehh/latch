import { Keypair } from "@solana/web3.js";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActivityItem, RequestModel, VaultModel } from "@/contracts/models";

import { OverviewPage } from "./OverviewPage";

const mocks = vi.hoisted(() => ({
  owner: "", config: { mint: "mint", watchtower: null as string | null },
  vault: { data: null as VaultModel | null, isPending: false, isError: false, refetch: vi.fn() },
  requests: { data: [] as RequestModel[], isPending: false, isError: false, refetch: vi.fn() },
  activity: { data: [] as ActivityItem[], isPending: false, isError: false, refetch: vi.fn() },
  window: { remaining: 60_000_000n, isPending: false, isError: false, refetch: vi.fn() },
}));

vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ config: mocks.config }) }));
vi.mock("@/queries/hooks", () => ({
  useConnectedAddress: () => mocks.owner, useOwnVault: () => mocks.vault,
  useRequests: () => mocks.requests, useActivity: () => mocks.activity,
  useWatchtowerService: () => ({ state: "unconfigured" }),
}));
vi.mock("./useVaultWindow", () => ({ useVaultWindow: () => mocks.window }));
vi.mock("@/pages/create-vault/CreateVaultDialog", () => ({ CreateVaultDialog: () => <p>Create vault form</p> }));
vi.mock("@/pages/deposit/DepositDialog", () => ({ DepositDialog: () => <p>Deposit form</p> }));
vi.mock("@/pages/withdraw/WithdrawDialog", () => ({ WithdrawDialog: () => <p>Withdraw form</p> }));

const owner = Keypair.generate().publicKey.toBase58();
const guardian = Keypair.generate().publicKey.toBase58();
const amt = (raw: bigint) => ({ raw, symbol: "USDC-dev", decimals: 6 });
const vault: VaultModel = {
  address: Keypair.generate().publicKey.toBase58(), owner, guardian,
  mint: "mint", tokenAccount: "tokens", watchtower: null, status: "active", trusted: [],
  balance: amt(1_234_567_890n), outstanding: amt(0n), windowSpent: amt(40_000_000n), policyVersion: 0n,
  policy: { safeAddress: Keypair.generate().publicKey.toBase58(), dailyLimit: amt(100_000_000n), delaySeconds: 86_400, mode: "strict" },
};
const request = (live: boolean): RequestModel => ({
  address: "request", vault: vault.address, nonce: 0n, destination: "destination", amount: amt(1n),
  requestedAt: 0, executableAt: 100, status: "approved", live,
});

beforeEach(() => {
  mocks.owner = owner;
  mocks.config.mint = "mint";
  mocks.vault.data = null;
  mocks.vault.isPending = false;
  mocks.vault.isError = false;
  mocks.requests.data = [];
  mocks.requests.isError = false;
  mocks.requests.isPending = false;
  mocks.activity.data = [];
  mocks.activity.isError = false;
  mocks.window.isError = false;
});

function renderOverview() { return render(<MemoryRouter><OverviewPage /></MemoryRouter>); }

describe("overview", () => {
  it("explains that a connected wallet is unprotected and opens vault creation", async () => {
    renderOverview();
    expect(screen.getByText(/Tokens in your wallet can still move with a single signature/)).toBeInTheDocument();
    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create vault" }));
    expect(screen.getByText("Create vault form")).toBeInTheDocument();
  });

  it("distinguishes loading, lookup failure and missing token setup from no vault", async () => {
    mocks.vault.isPending = true;
    const { rerender } = renderOverview();
    expect(screen.getByLabelText("Loading vault")).toHaveAttribute("aria-busy", "true");
    mocks.vault.isPending = false;
    mocks.vault.isError = true;
    rerender(<MemoryRouter><OverviewPage /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Your vault could not be loaded" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create vault" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(mocks.vault.refetch).toHaveBeenCalledOnce();
    mocks.config.mint = "";
    rerender(<MemoryRouter><OverviewPage /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Token setup needed" })).toBeInTheDocument();
  });

  it("shows exact token amounts, live request count and policy with deposit and withdrawal entry points", async () => {
    mocks.vault.data = vault;
    mocks.requests.data = [request(true), request(true), request(false)];
    renderOverview();
    expect(screen.getByText("Protected")).toBeInTheDocument();
    expect(screen.getByText("1,234.56789 USDC-dev")).toBeInTheDocument();
    expect(screen.getByText("60.00 USDC-dev")).toBeInTheDocument();
    const pending = screen.getByText("Pending requests").parentElement;
    if (!pending) throw new Error("Pending requests should have a metric.");
    expect(within(pending).getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review requests" })).toHaveAttribute("href", "/app/requests");
    expect(screen.getByText("Strict")).toBeInTheDocument();
    expect(screen.getByText("24 hours")).toBeInTheDocument();
    expect(screen.getByText("Auto-freeze off")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Deposit" }));
    expect(screen.getByText("Deposit form")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(screen.getByText("Withdraw form")).toBeInTheDocument();
  });

  it("keeps empty and unreadable balances from claiming protection", () => {
    mocks.vault.data = { ...vault, balance: amt(0n) };
    const { rerender } = renderOverview();
    expect(screen.getByText("Vault ready, no deposits")).toBeInTheDocument();
    mocks.vault.data = { ...vault, balance: null };
    rerender(<MemoryRouter><OverviewPage /></MemoryRouter>);
    expect(screen.getByText("Status unavailable")).toBeInTheDocument();
    expect(screen.queryByText("0.00 USDC-dev")).not.toBeInTheDocument();
  });

  it("attributes a frozen vault to an on-chain actor and explains disabled withdrawals", async () => {
    mocks.vault.data = { ...vault, status: "frozen" };
    mocks.activity.data = [{ id: "signature:0", signature: "signature", slot: 10, blockTime: 10, vault: vault.address, kind: "vaultFrozen", actor: guardian }];
    renderOverview();
    expect(screen.getByText("Frozen")).toBeInTheDocument();
    expect(screen.getByText("Frozen by")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Withdraw" })).toHaveAccessibleDescription("The vault is frozen.");
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(screen.queryByText("Withdraw form")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deposit" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("does not invent a freeze actor or a request count when reads fail", () => {
    mocks.vault.data = { ...vault, status: "frozen" };
    mocks.activity.isError = true;
    mocks.requests.isError = true;
    renderOverview();
    expect(screen.getByRole("heading", { name: "Freeze attribution unavailable" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Requests could not be loaded" })).toBeInTheDocument();
    expect(screen.queryByText("Frozen by")).not.toBeInTheDocument();
  });
});
