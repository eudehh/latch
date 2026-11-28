import type { Transaction } from "@solana/web3.js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SummaryResult } from "@/domain/cosign";

import { getGuardianKey } from "../guardian-key";
import { GuardianSignPage } from "./GuardianSignPage";

// Transaction parsing and summarizing are covered in domain/cosign.test.ts (node environment:
// web3.js cannot build transactions under jsdom). Here only what the page does with the result.
let decoded: Transaction | null = null;
let result: SummaryResult = { ok: false, reason: "empty" };
vi.mock("@/domain/cosign", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/domain/cosign")>()),
  decodeTransaction: () => decoded,
  summarizeTransaction: () => result,
}));

const integrations = {
  config: { mint: null, mintDecimals: 6, mintSymbol: "USDC-dev", cluster: "devnet", rpcUrl: "http://localhost" },
  veto: { connection: { isBlockhashValid: async () => ({ value: true }) } },
  reads: {
    getVault: async (address: string) => ({
      address,
      policy: { safeAddress: "Safe1111111111111111111111111111111111111111", dailyLimit: { raw: 1_000_000n }, delaySeconds: 7200, mode: "strict" },
    }),
  },
};
vi.mock("@/integrations/providers", () => ({ useIntegrations: () => integrations }));

const guardian = () => getGuardianKey().keypair.publicKey.toBase58();
const OWNER = "Owner11111111111111111111111111111111111111111";

function renderPage(entry = "/guardian/sign?tx=abc") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <GuardianSignPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const policy = { safeAddress: "Safe1111111111111111111111111111111111111111", dailyLimit: 9_000_000n, delaySeconds: 3600, mode: "standard" as const };

beforeEach(() => {
  decoded = { recentBlockhash: "hash" } as Transaction;
});

describe("guardian sign page", () => {
  it("refuses a durable-nonce transaction and offers no way to sign it", () => {
    result = { ok: false, reason: "durable-nonce" };
    renderPage();
    expect(screen.getByText("Latch will not sign this")).toBeInTheDocument();
    expect(screen.getByText(/durable nonce/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign and submit" })).not.toBeInTheDocument();
  });

  it("explains a link that holds no transaction", () => {
    decoded = null;
    renderPage("/guardian/sign");
    expect(screen.getByText("This link does not hold a transaction")).toBeInTheDocument();
  });

  it("warns, and never claims safety, when a policy change cannot be compared with the current one", async () => {
    result = {
      ok: true,
      summary: {
        items: [{ kind: "updatePolicy", vault: "Vault111", before: null, after: policy }],
        signers: [OWNER, guardian()],
        feePayer: OWNER,
        ownerSigned: true,
      },
    };
    renderPage();
    expect(await screen.findByText("This weakens your protection")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Policy before and after this change" })).toBeInTheDocument();
    expect(await screen.findByText(/could not be read/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign and submit" })).not.toHaveAttribute("aria-disabled");
  });

  it("disables signing, and says why, when the request is for another key", () => {
    result = {
      ok: true,
      summary: { items: [{ kind: "rotateGuardian", vault: "Vault111", newGuardian: "New1111" }], signers: [OWNER, "Other111"], feePayer: OWNER, ownerSigned: true },
    };
    renderPage();
    expect(screen.getByRole("button", { name: "Sign and submit" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getAllByText(/does not ask for this browser's guardian key|different key/).length).toBeGreaterThan(0);
  });
});
