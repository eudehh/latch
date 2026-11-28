import { Keypair, PublicKey, TransactionInstruction } from "@solana/web3.js";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CosignDialogProps } from "@/cosign/CosignDialog";
import { setLabel } from "@/state/app-state";

import { CreateVaultDialog } from "./CreateVaultDialog";

// web3's hashing dependencies must see the same byte-array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const mocks = vi.hoisted(() => ({
  config: { mint: "", mintDecimals: 6, mintSymbol: "USDC-dev", watchtower: null as string | null },
  createVault: vi.fn(), authorizeWatchtower: vi.fn(), cosign: null as CosignDialogProps | null,
}));

vi.mock("@solana/wallet-adapter-react", () => ({ useWallet: () => ({ signTransaction: vi.fn() }) }));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({
  config: mocks.config, veto: { ix: { createVault: mocks.createVault, authorizeWatchtower: mocks.authorizeWatchtower } },
  reads: { vaultAddressFor: () => "vault" },
}) }));
vi.mock("@/queries/hooks", () => ({ qk: {
  vault: (address: string) => ["vault", address], vaultsByOwner: (owner: string) => ["owner", owner],
  vaultsByGuardian: (guardian: string) => ["guardian", guardian], activity: (address: string) => ["activity", address],
} }));
vi.mock("@/cosign/CosignDialog", () => ({ CosignDialog: (props: CosignDialogProps) => {
  mocks.cosign = props;
  return <p>Guardian co-sign handoff</p>;
} }));
vi.mock("@/state/app-state", () => ({ setLabel: vi.fn() }));

const owner = Keypair.generate().publicKey;
const guardian = Keypair.generate().publicKey;
const safe = Keypair.generate().publicKey;
const mint = Keypair.generate().publicKey;
const watchtower = Keypair.generate().publicKey;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.config.mint = mint.toBase58();
  mocks.config.watchtower = null;
  mocks.cosign = null;
  mocks.createVault.mockReset().mockResolvedValue(new TransactionInstruction({ programId: mint, keys: [], data: Buffer.from([1]) }));
  mocks.authorizeWatchtower.mockReset().mockResolvedValue(new TransactionInstruction({ programId: mint, keys: [], data: Buffer.from([2]) }));
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});

function fillKeys() {
  fireEvent.change(screen.getByLabelText("Guardian address"), { target: { value: guardian.toBase58() } });
  fireEvent.change(screen.getByLabelText("Safe address"), { target: { value: safe.toBase58() } });
}

describe("create vault flow", () => {
  it("explains modes, links the guardian app and validates before handoff", async () => {
    render(<CreateVaultDialog owner={owner.toBase58()} onClose={vi.fn()} onCreated={vi.fn()} />);
    expect(screen.getByRole("radio", { name: /Strict · recommended/ })).toBeChecked();
    expect(screen.getByRole("link", { name: "Open the guardian app" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Open the guardian app" })).toHaveAttribute("href", "/guardian");
    expect(screen.getByLabelText("Authorize watchtower auto-freeze")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /Create vault · guardian/ }));
    expect(screen.getByText("Enter a valid Solana guardian address.")).toBeInTheDocument();
    expect(mocks.cosign).toBeNull();
    expect(mocks.createVault).not.toHaveBeenCalled();
  });

  it("builds create plus watchtower authorization atomically and saves labels only after confirmation", async () => {
    mocks.config.watchtower = watchtower.toBase58();
    const onCreated = vi.fn();
    render(<CreateVaultDialog owner={owner.toBase58()} onClose={vi.fn()} onCreated={onCreated} />);
    fillKeys();
    await userEvent.click(screen.getByRole("button", { name: "Add destination" }));
    fireEvent.change(screen.getByLabelText("Destination 1 label (optional)"), { target: { value: "Cold wallet" } });
    fireEvent.change(screen.getByLabelText("Destination 1 address"), { target: { value: safe.toBase58() } });
    await userEvent.click(screen.getByLabelText("Authorize watchtower auto-freeze"));
    await userEvent.click(screen.getByRole("button", { name: /Create vault · guardian/ }));
    const handoff = mocks.cosign;
    if (!handoff) throw new Error("The co-sign dialog should be open.");
    const instructions = await handoff.buildInstructions(owner);
    expect(instructions).toHaveLength(2);
    expect(mocks.createVault).toHaveBeenCalledWith({
      owner, guardian, mint, safeAddress: safe, dailyLimit: 100_000_000n,
      delaySeconds: 86_400, mode: "strict", trustedAddresses: [safe],
    });
    expect(mocks.authorizeWatchtower).toHaveBeenCalledWith(expect.objectContaining({ owner, mint }), guardian, watchtower);
    expect(setLabel).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
    handoff.onConfirmed("confirmed-signature");
    expect(setLabel).toHaveBeenCalledWith(safe.toBase58(), "Cold wallet");
    expect(onCreated).toHaveBeenCalledOnce();
  });

  it("can remove destinations and returns from handoff without losing the form", async () => {
    render(<CreateVaultDialog owner={owner.toBase58()} onClose={vi.fn()} onCreated={vi.fn()} />);
    fillKeys();
    await userEvent.click(screen.getByRole("button", { name: "Add destination" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove destination 1" }));
    expect(screen.queryByLabelText("Destination 1 address")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Create vault · guardian/ }));
    const handoff = mocks.cosign;
    if (!handoff) throw new Error("The co-sign dialog should be open.");
    await expect(handoff.buildInstructions(new PublicKey(safe))).rejects.toThrow("Reconnect the owner wallet");
    act(() => handoff.onClose());
    expect(screen.getByLabelText("Guardian address")).toHaveValue(guardian.toBase58());
  });
});
