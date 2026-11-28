import { PublicKey } from "@solana/web3.js";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { VaultWizard } from "./VaultWizard";

// Noble's byte checks require the same Uint8Array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const key = (n: number) => new PublicKey(new Uint8Array(32).fill(n)).toBase58();
const continueButton = () => screen.getByRole("button", { name: "Continue" });

describe("create vault wizard", () => {
  it("walks guardian, rules and safety nets before handing a validated form to co-signing", () => {
    const onReady = vi.fn();
    render(<VaultWizard owner={key(1)} decimals={6} symbol="USDC-dev" watchtowerConfigured onCancel={vi.fn()} onReady={onReady} />);

    fireEvent.click(continueButton());
    expect(screen.getByText("Enter a valid Solana guardian address.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Guardian address"), { target: { value: key(1) } });
    fireEvent.click(continueButton());
    expect(screen.getByText("The guardian must use a different key from the owner.")).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Guardian address"), { target: { value: key(2) } });
    fireEvent.click(continueButton());

    expect(screen.getByRole("heading", { name: "Set your rules" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "250" }));
    fireEvent.click(screen.getByRole("radio", { name: "3 days" }));
    fireEvent.click(continueButton());

    expect(screen.getByRole("heading", { name: "Add your safety nets" })).toBeInTheDocument();
    expect(screen.queryByText("Enter a valid Solana safe address.")).not.toBeInTheDocument();
    fireEvent.click(continueButton());
    expect(screen.getByText("Enter a valid Solana safe address.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Safe address"), { target: { value: key(3) } });
    fireEvent.click(continueButton());

    expect(screen.getByText("Waits 3 days and needs your guardian")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create and send to guardian" }));
    expect(onReady).toHaveBeenCalledWith(expect.objectContaining({ guardian: key(2), safeAddress: key(3), dailyLimit: 250_000_000n, delaySeconds: 259_200, watchtower: true }));
  });

  it("goes back without losing answers", () => {
    render(<VaultWizard owner={key(1)} decimals={6} symbol="USDC-dev" watchtowerConfigured={false} onCancel={vi.fn()} onReady={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Guardian address"), { target: { value: key(2) } });
    fireEvent.click(continueButton());
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Guardian address")).toHaveValue(key(2));
  });
});
