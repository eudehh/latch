import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ActivityItem, VaultModel } from "@/contracts/models";

import { ActivityRow } from "./ActivityRow";

vi.mock("@/integrations/providers", () => ({ useIntegrations: () => ({ config: { cluster: "devnet" } }) }));
vi.mock("@/state/app-state", () => ({ useLabel: () => null }));

const token = { raw: 1_000_000n, decimals: 6, symbol: "USDC-dev" };
const vault: VaultModel = {
  address: "vault", owner: "owner", guardian: "guardian", watchtower: null,
  mint: "mint", tokenAccount: "account", status: "active", trusted: [],
  balance: token, outstanding: token, windowSpent: token, policyVersion: 0n,
  policy: { safeAddress: "safe", dailyLimit: token, delaySeconds: 3_600, mode: "strict" },
};
const event: ActivityItem = {
  id: "signature:0", signature: "signature", slot: 1, blockTime: 1_000,
  vault: vault.address, kind: "deposited", amount: token, actor: vault.owner, counterparty: vault.guardian,
};

function renderRow(item: ActivityItem) {
  render(<table><tbody><ActivityRow event={item} vault={vault} now={1_120} /></tbody></table>);
  return screen.getByRole("row");
}

describe("stacked activity row", () => {
  it("keeps the event, time, labelled participants and transaction together in one row", () => {
    const row = within(renderRow(event));
    expect(row.getByText("1.00 USDC-dev deposited into the vault.")).toBeInTheDocument();
    expect(row.getByText("2m ago")).toHaveAttribute("datetime", new Date(1_000_000).toISOString());
    expect(row.getByText("Actor")).toBeInTheDocument();
    expect(row.getByText("Owner")).toBeInTheDocument();
    expect(row.getByText("Counterparty")).toBeInTheDocument();
    expect(row.getByText("Guardian")).toBeInTheDocument();
    expect(row.getAllByRole("link", { name: /Transaction/ })).toHaveLength(1);
    expect(row.getByRole("link")).toHaveAttribute("href", "https://explorer.solana.com/tx/signature?cluster=devnet");
  });

  it("keeps missing event facts explicit without inventing a participant or timestamp", () => {
    const row = within(renderRow({ ...event, actor: undefined, counterparty: undefined, blockTime: null }));
    expect(row.getByText("Actor")).toBeInTheDocument();
    expect(row.getByText("Not in event")).toBeInTheDocument();
    expect(row.getByText("Counterparty")).toBeInTheDocument();
    expect(row.getByText("None")).toBeInTheDocument();
    expect(row.getByText("Time unavailable")).not.toHaveAttribute("datetime");
    expect(row.getByRole("link", { name: /Transaction/ })).toBeInTheDocument();
  });
});
