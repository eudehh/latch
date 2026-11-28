import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActivityItem } from "@/contracts/models";

import { ActivityPage } from "./ActivityPage";

const mocks = vi.hoisted(() => ({ vault: vi.fn(), activity: vi.fn() }));
vi.mock("@/queries/hooks", () => ({ useOwnVault: mocks.vault, useActivity: mocks.activity }));
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ config: { mint: "mint", cluster: "devnet", rpcUrl: "https://api.devnet.solana.com" } }) }));

const event: ActivityItem = { id: "sig:0", signature: "sig", slot: 1, blockTime: null, vault: "vault", kind: "vaultCreated" };

beforeEach(() => {
  mocks.vault.mockReturnValue({ data: { address: "vault" }, isError: false, isPending: false });
  mocks.activity.mockReturnValue({ data: [event], isError: false, isPending: false });
});

describe("activity page", () => {
  it("shows newest events first and links to the configured cluster without inventing missing details", () => {
    mocks.activity.mockReturnValue({ data: [event, { ...event, id: "sig2:0", signature: "sig2", slot: 2, kind: "vaultFrozen" }], isError: false, isPending: false });
    render(<ActivityPage />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Vault frozen.");
    expect(rows[1]).toHaveTextContent("Vault created.");
    expect(screen.getAllByText("Not provided by the event")).toHaveLength(2);
    expect(screen.getAllByText("Time unavailable")).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /View transaction/ })[0]).toHaveAttribute("href", "https://explorer.solana.com/tx/sig2?cluster=devnet");
  });

  it("distinguishes failed reads from an empty history", () => {
    mocks.activity.mockReturnValue({ isError: true, isPending: false, refetch: vi.fn() });
    render(<ActivityPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load activity");
    expect(screen.queryByText("No recorded events")).not.toBeInTheDocument();
  });

  it("explains empty and loading states", () => {
    mocks.activity.mockReturnValue({ data: [], isError: false, isPending: false });
    const view = render(<ActivityPage />);
    expect(screen.getByText("No recorded events")).toBeInTheDocument();
    mocks.activity.mockReturnValue({ isError: false, isPending: true });
    view.rerender(<ActivityPage />);
    expect(screen.getByRole("status", { name: "Loading activity" })).toBeInTheDocument();
  });
});
