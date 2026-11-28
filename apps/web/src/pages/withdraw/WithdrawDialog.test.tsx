import { PublicKey } from "@solana/web3.js";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TransactionSigner } from "@veto/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { VaultModel } from "@/contracts/models";
import { destinationTokenAccount } from "@/domain/withdrawal";
import type { TransactionSpec } from "@/queries/use-transaction";

import { WithdrawDialog } from "./WithdrawDialog";

// Noble's byte checks require the same Uint8Array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const mocks = vi.hoisted(() => ({ connected: vi.fn(), execute: vi.fn(), instant: vi.fn(), delayed: vi.fn() }));
vi.mock("@/queries/hooks", () => ({
  useConnectedAddress: mocks.connected,
  qk: { vault: (id: string) => ["vault", id], requests: (id: string) => ["requests", id], activity: (id: string) => ["activity", id] },
}));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ veto: { withdrawTrusted: mocks.instant, requestWithdrawal: mocks.delayed } }) }));
vi.mock("@/queries/use-transaction", () => ({ useTransaction: () => ({ busy: false, execute: mocks.execute }) }));

const key = (n: number) => new PublicKey(new Uint8Array(32).fill(n)).toBase58();
const token = (raw: bigint) => ({ raw, decimals: 6, symbol: "TOKEN" });
const vault: VaultModel = {
  address: key(1), owner: key(2), guardian: key(3), mint: key(4), tokenAccount: key(5),
  watchtower: null, status: "active", trusted: [key(6)], balance: token(1_000_000n),
  outstanding: token(0n), windowSpent: token(0n), policyVersion: 0n,
  policy: { safeAddress: key(7), dailyLimit: token(100_000n), delaySeconds: 86_400, mode: "strict" },
};
const signer: TransactionSigner = { publicKey: new PublicKey(vault.owner), signTransaction: async (tx) => tx };

beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  mocks.connected.mockReturnValue(vault.owner);
  mocks.instant.mockResolvedValue({ signature: "confirmed-instant" });
  mocks.delayed.mockResolvedValue({ signature: "confirmed-delayed" });
  mocks.execute.mockImplementation(async (spec: TransactionSpec) => { await spec.run(signer); return true; });
});

async function fill(destination: string, value: string) {
  await userEvent.type(screen.getByLabelText("Destination wallet"), destination);
  await userEvent.type(screen.getByLabelText("Amount"), value);
}

describe("withdraw dialog", () => {
  it("previews instant routing and sends exact base units to the wallet's token account", async () => {
    const close = vi.fn();
    render(<WithdrawDialog open vault={vault} onClose={close} />);
    await fill(key(6), "0.1");
    expect(screen.getByText("Instant")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Withdraw now" }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(mocks.instant).toHaveBeenCalledWith(expect.any(Object), signer, new PublicKey(destinationTokenAccount(key(6), vault.mint)), 100_000n);
    expect(mocks.delayed).not.toHaveBeenCalled();
  });

  it("explains strict delayed withdrawals before sending a request instead of tokens", async () => {
    render(<WithdrawDialog open vault={vault} onClose={vi.fn()} />);
    await fill(key(6), "0.100001");
    expect(screen.getByText(/1 day timelock; guardian approval required/)).toBeInTheDocument();
    expect(screen.getByText(/No tokens move until the delayed request executes/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Request withdrawal" }));
    await waitFor(() => expect(mocks.delayed).toHaveBeenCalled());
    expect(mocks.instant).not.toHaveBeenCalled();
  });

  it("blocks withdrawals that would use reserved funds and preserves the form after failure", async () => {
    const close = vi.fn();
    mocks.execute.mockResolvedValue(false);
    render(<WithdrawDialog open vault={{ ...vault, outstanding: token(950_000n) }} onClose={close} />);
    await fill(key(6), "0.1");
    const button = screen.getByRole("button", { name: "Withdraw now" });
    expect(button).toHaveAccessibleDescription(/Only 0.05 TOKEN is available after reserved requests/);
    await userEvent.click(button);
    expect(mocks.execute).not.toHaveBeenCalled();
    await userEvent.clear(screen.getByLabelText("Amount"));
    await userEvent.type(screen.getByLabelText("Amount"), "0.01");
    await userEvent.click(button);
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Amount")).toHaveValue("0.01");
  });
});
