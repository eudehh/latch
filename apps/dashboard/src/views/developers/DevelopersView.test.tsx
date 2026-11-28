import { fireEvent, render, screen } from "@testing-library/react";
import { VETO_PROGRAM_ID } from "@veto/sdk";
import { describe, expect, it, vi } from "vitest";

import type { AppConfig } from "@/integrations/config";

import { DevelopersView } from "./DevelopersView";

const RPC = "https://rpc.example.com/?api-key=do-not-leak";

const config: AppConfig = {
  cluster: "devnet",
  rpcUrl: RPC,
  mint: null,
  mintSymbol: "USDC-dev",
  mintDecimals: 6,
  watchtower: null,
  watchtowerHttp: "/watchtower",
  issues: [],
};

vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ config }) }));

describe("developers page", () => {
  it("shows the real program ID and never renders the RPC URL", () => {
    render(<DevelopersView />);
    expect(screen.getAllByText(VETO_PROGRAM_ID.toBase58()).length).toBeGreaterThan(0);
    for (const tab of ["SDK", "Stolen key", "Watchtower"]) {
      fireEvent.click(screen.getByRole("radio", { name: tab }));
      expect(document.body.textContent).not.toContain("do-not-leak");
    }
  });

  it("explains what is missing instead of showing an empty value", () => {
    render(<DevelopersView />);
    expect(screen.getByText(/No mint is configured/)).toBeInTheDocument();
    expect(screen.getByText(/No watchtower is configured/)).toBeInTheDocument();
  });

  it("names the real program errors in the stolen-key example", () => {
    render(<DevelopersView />);
    fireEvent.click(screen.getByRole("radio", { name: "Stolen key" }));
    expect(document.body.textContent).toContain('"UntrustedDestination"');
    expect(document.body.textContent).toContain('"VaultFrozen"');
  });
});
