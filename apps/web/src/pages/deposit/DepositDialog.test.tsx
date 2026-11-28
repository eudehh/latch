import { Keypair } from "@solana/web3.js";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { VaultModel } from "@/contracts/models";
import { destinationTokenAccount } from "@/domain/withdrawal";
import type { TransactionSpec } from "@/queries/use-transaction";

import { DepositDialog } from "./DepositDialog";

// web3's hashing dependencies must see the same byte-array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const mocks = vi.hoisted(() => ({
  owner: "", mint: "", execute: vi.fn(), deposit: vi.fn(),
}));
vi.mock("@solana/wallet-adapter-react", () => ({ useWallet: () => ({ signTransaction: vi.fn() }) }));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({
  config: { mint: mocks.mint, mintDecimals: 6, mintSymbol: "USDC-dev" }, veto: { deposit: mocks.deposit },
}) }));
vi.mock("@/queries/hooks", () => ({ useConnectedAddress: () => mocks.owner || null, qk: {
  vault: (address: string) => ["vault", address], activity: (address: string) => ["activity", address],
  vaultsByOwner: (address: string) => ["owner", address], vaultsByGuardian: (address: string) => ["guardian", address],
} }));
vi.mock("@/queries/use-transaction", () => ({ useTransaction: () => ({ execute: mocks.execute, busy: false }) }));

const owner = Keypair.generate().publicKey;
const mint = Keypair.generate().publicKey;
const amt = (raw: bigint) => ({ raw, symbol: "USDC-dev", decimals: 6 });
const vault: VaultModel = {
  address: Keypair.generate().publicKey.toBase58(), owner: owner.toBase58(),
  guardian: Keypair.generate().publicKey.toBase58(), mint: mint.toBase58(),
  tokenAccount: Keypair.generate().publicKey.toBase58(), watchtower: null, status: "active", trusted: [],
  balance: amt(0n), outstanding: amt(0n), windowSpent: amt(0n), policyVersion: 0n,
  policy: { safeAddress: Keypair.generate().publicKey.toBase58(), dailyLimit: amt(100_000_000n), delaySeconds: 86_400, mode: "strict" },
};

beforeEach(() => {
  mocks.owner = owner.toBase58();
  mocks.mint = mint.toBase58();
  mocks.execute.mockReset().mockResolvedValue(true);
  mocks.deposit.mockReset().mockResolvedValue({ signature: "confirmed" });
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});

describe("deposit dialog", () => {
  it("uses the owner's configured-mint ATA and passes exact base units to the SDK through useTransaction", async () => {
    const onClose = vi.fn();
    render(<DepositDialog open vault={vault} onClose={onClose} />);
    expect(screen.getByLabelText("Source token account")).toHaveValue(destinationTokenAccount(owner.toBase58(), mint.toBase58()));
    fireEvent.change(screen.getByLabelText("Amount (USDC-dev)"), { target: { value: "9007199254.740993" } });
    await userEvent.click(screen.getByRole("button", { name: "Deposit into vault" }));
    const spec: TransactionSpec | undefined = mocks.execute.mock.calls[0]?.[0];
    if (!spec) throw new Error("A deposit transaction should be submitted.");
    const signer = { publicKey: owner, signTransaction: vi.fn() };
    await spec.run(signer);
    expect(mocks.deposit).toHaveBeenCalledWith(expect.objectContaining({ owner, mint }), signer,
      expect.objectContaining({ toBase58: expect.any(Function) }), 9_007_199_254_740_993n);
    expect(mocks.deposit.mock.calls[0]?.[2].toBase58()).toBe(destinationTokenAccount(owner.toBase58(), mint.toBase58()));
    expect(spec.invalidate).toContainEqual(["vault", vault.address]);
    expect(spec.invalidate).toContainEqual(["activity", vault.address]);
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it.each(["0", "-2", "0.0000001", "18446744073709.551616"])("does not send invalid amount %s", async (value) => {
    render(<DepositDialog open vault={vault} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Amount (USDC-dev)"), { target: { value } });
    await userEvent.click(screen.getByRole("button", { name: "Deposit into vault" }));
    expect(screen.getByText(/Enter a positive amount/)).toBeInTheDocument();
    expect(mocks.execute).not.toHaveBeenCalled();
  });

  it("allows deposits while frozen and keeps the dialog open after a failed transaction", async () => {
    mocks.execute.mockResolvedValue(false);
    const onClose = vi.fn();
    render(<DepositDialog open vault={{ ...vault, status: "frozen" }} onClose={onClose} />);
    expect(screen.getByText(/Deposits can still enter/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount (USDC-dev)"), { target: { value: "1" } });
    await userEvent.click(screen.getByRole("button", { name: "Deposit into vault" }));
    expect(mocks.execute).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("blocks a different connected owner and a different configured mint", async () => {
    mocks.owner = Keypair.generate().publicKey.toBase58();
    const { unmount } = render(<DepositDialog open vault={vault} onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Deposit into vault" })).toHaveAttribute("aria-disabled", "true");
    unmount();
    mocks.owner = owner.toBase58();
    mocks.mint = Keypair.generate().publicKey.toBase58();
    render(<DepositDialog open vault={vault} onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Deposit into vault" })).toHaveAccessibleDescription("The vault must use the configured token mint.");
    fireEvent.change(screen.getByLabelText("Amount (USDC-dev)"), { target: { value: "1" } });
    await userEvent.click(screen.getByRole("button", { name: "Deposit into vault" }));
    expect(mocks.execute).not.toHaveBeenCalled();
  });
});
