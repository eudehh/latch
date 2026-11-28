import { Keypair } from "@solana/web3.js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CosignDialog } from "./CosignDialog";

vi.mock("@solana/wallet-adapter-react", () => ({ useWallet: () => ({ publicKey: null }) }));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ veto: { connection: {} } }) }));

beforeAll(() => {
  // jsdom has no modal <dialog>: mark it open so its content is reachable.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

function renderDialog(buildInstructions = vi.fn(async () => [])) {
  const guardian = Keypair.generate().publicKey;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CosignDialog open title="Create vault" guardian={guardian} buildInstructions={buildInstructions} onConfirmed={() => {}} onClose={() => {}} />
    </QueryClientProvider>,
  );
  return { guardian, buildInstructions };
}

describe("CosignDialog", () => {
  it("states that two signatures are needed and who the guardian is before asking for anything", () => {
    const { guardian } = renderDialog();
    expect(screen.getByRole("heading", { name: "Create vault" })).toBeInTheDocument();
    expect(screen.getByText(/two signatures/)).toBeInTheDocument();
    expect(screen.getByText(guardian.toBase58().slice(0, 4) + "…" + guardian.toBase58().slice(-4), { selector: "span" })).toBeInTheDocument();
  });

  it("builds nothing and offers a restart when no signing wallet is connected", async () => {
    const { buildInstructions } = renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "Sign with wallet" }));
    expect(await screen.findByText("Connect a wallet that can sign transactions.")).toBeInTheDocument();
    expect(buildInstructions).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Start over" })).toBeInTheDocument();
  });
});
