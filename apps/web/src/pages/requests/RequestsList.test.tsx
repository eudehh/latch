import { PublicKey } from "@solana/web3.js";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TransactionSigner } from "@veto/sdk";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RequestModel, VaultModel } from "@/contracts/models";
import { destinationTokenAccount } from "@/domain/withdrawal";
import type { TransactionSpec } from "@/queries/use-transaction";
import { setLabel } from "@/state/app-state";

import { RequestsList } from "./RequestsList";

// Noble's byte checks require the same Uint8Array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const mocks = vi.hoisted(() => ({ wallet: vi.fn(), execute: vi.fn(), send: vi.fn(), cancel: vi.fn() }));
vi.mock("@/queries/hooks", () => ({ useConnectedAddress: mocks.wallet,
  qk: { vault: (id: string) => ["vault", id], requests: (id: string) => ["requests", id], activity: (id: string) => ["activity", id] },
}));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ veto: { executeWithdrawal: mocks.send, cancelWithdrawal: mocks.cancel } }) }));
vi.mock("@/queries/use-transaction", () => ({ useTransaction: () => ({ busy: false, execute: mocks.execute }) }));

const key = (n: number) => new PublicKey(new Uint8Array(32).fill(n)).toBase58();
const token = (raw: bigint) => ({ raw, decimals: 6, symbol: "TOKEN" });
const vault: VaultModel = {
  address: key(1), owner: key(2), guardian: key(3), mint: key(4), tokenAccount: key(5),
  watchtower: null, status: "active", trusted: [key(6)], balance: token(1_000_000n),
  outstanding: token(0n), windowSpent: token(0n), policyVersion: 0n,
  policy: { safeAddress: key(7), dailyLimit: token(100_000n), delaySeconds: 86_400, mode: "strict" },
};
const request: RequestModel = {
  address: key(8), vault: vault.address, nonce: 1n, destination: destinationTokenAccount(key(6), vault.mint),
  amount: token(100_000n), requestedAt: 1_000, executableAt: 2_000, status: "pending", live: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.wallet.mockReturnValue(vault.owner);
  mocks.send.mockResolvedValue({ signature: "executed" });
  mocks.cancel.mockResolvedValue({ signature: "cancelled" });
  mocks.execute.mockImplementation(async (spec: TransactionSpec) => {
    const signer: TransactionSigner = { publicKey: new PublicKey(mocks.wallet()), signTransaction: async (tx) => tx };
    await spec.run(signer);
    return true;
  });
});

afterEach(() => vi.useRealTimers());

function show(item = request, model = vault) {
  return render(<MemoryRouter><RequestsList vault={model} requests={[item]} /></MemoryRouter>);
}

describe("request actions", () => {
  it("updates the countdown and execution permission when the timelock expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_999_000);
    show({ ...request, status: "approved" });
    expect(screen.getByText("Unlocks in 1m")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Execute" })).toHaveAccessibleDescription("The timelock has not elapsed.");
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByText("Executable")).toBeInTheDocument();
    expect(screen.getByText("Unlocked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Execute" })).not.toHaveAttribute("aria-disabled");
  });

  it("shows the trusted label, leaves approval to the guardian device, and blocks unapproved execution", async () => {
    setLabel(key(6), "Cold wallet");
    show();
    expect(screen.getByText("Cold wallet")).toBeInTheDocument();
    expect(screen.getByText(/Approve on your guardian device/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Approve/ })).not.toBeInTheDocument();
    const execute = screen.getByRole("button", { name: "Execute" });
    expect(execute).toHaveAccessibleDescription("Waiting for guardian approval.");
    await userEvent.click(execute);
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("lets an unrelated wallet execute an approved unlocked request and shows confirmed execution", async () => {
    mocks.wallet.mockReturnValue(key(9));
    show({ ...request, status: "approved" });
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAccessibleDescription(/Only the owner can cancel here/);
    await userEvent.click(screen.getByRole("button", { name: "Execute" }));
    await waitFor(() => expect(screen.getByText("Executed")).toBeInTheDocument());
    expect(mocks.send).toHaveBeenCalledWith(new PublicKey(request.address), expect.any(Object));
    expect(screen.getByRole("button", { name: "Execute" })).toHaveAttribute("aria-disabled", "true");
  });

  it("allows owner cancellation of stale requests without allowing execution", async () => {
    show({ ...request, live: false });
    expect(screen.getByText("Stale")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Execute" })).toHaveAccessibleDescription("This request was invalidated.");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.getByText("Cancelled")).toBeInTheDocument());
    expect(mocks.cancel).toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("keeps the request actionable after a failed transaction instead of inventing a terminal state", async () => {
    mocks.execute.mockResolvedValue(false);
    show();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
  });
});
