// Shell + design-system behavior: honesty rules and states, rendered with real components.

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";

import type { AppConfig } from "@/integrations/config";
import { readConfig } from "@/integrations/config";
import { AppProviders } from "@/integrations/providers";
import { PROTECTION_COPY } from "@/domain/protection";
import { Button, SampleBadge, StatusPill } from "@/ui";

import { AppShell } from "./AppShell";

const config: AppConfig = {
  ...readConfig({}),
  rpcUrl: "http://127.0.0.1:1", // unreachable on purpose: status must say so, not pretend
};

function renderApp(path = "/app") {
  // No wallet extension in jsdom: the app is in its disconnected state.
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  const router = createMemoryRouter(
    [{ path: "/app", element: <AppShell />, children: [{ index: true, element: <p>overview content</p> }] }],
    { initialEntries: [path] },
  );
  return render(
    <AppProviders config={config}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe("app shell", () => {
  it("shows all six sections in primary navigation", () => {
    renderApp();
    const nav = screen.getByRole("complementary", { name: "Primary" });
    for (const label of ["Overview", "Wallets", "Policies", "Requests", "Emergency", "Activity"]) {
      expect(within(nav).getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  });

  it("disconnected: gates content and says connecting does not protect", () => {
    renderApp();
    expect(screen.queryByText("overview content")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Connect to see your vaults" })).toBeInTheDocument();
    expect(screen.getByText(/Connecting a wallet doesn't protect it/)).toBeInTheDocument();
  });

  it("keeps the network and prototype status visible", () => {
    renderApp();
    expect(screen.getAllByText("Localnet").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Prototype · unaudited/).length).toBeGreaterThan(0);
  });

  it("surfaces missing configuration instead of failing silently", () => {
    renderApp();
    expect(screen.getByText("Setup needed")).toBeInTheDocument();
    expect(screen.getByText(/No supported token mint is configured/)).toBeInTheDocument();
  });

  it("reports an unconfigured watchtower honestly", () => {
    renderApp();
    expect(screen.getByText("No watchtower")).toBeInTheDocument();
  });

  it("connect dialog explains there is no wallet when none is detected", async () => {
    renderApp();
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    await userEvent.click(screen.getAllByRole("button", { name: "Connect wallet" })[0]!);
    expect(await screen.findByText("No wallet detected")).toBeInTheDocument();
  });
});

describe("design system primitives", () => {
  it("disabled buttons explain why and do not fire", async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabledReason="Only the guardian can unfreeze.">
        Unfreeze
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Unfreeze" });
    expect(btn).toHaveAttribute("aria-disabled", "true");
    expect(btn).toHaveAccessibleDescription("Only the guardian can unfreeze.");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("status is never color alone: every protection state has words", () => {
    for (const s of Object.values(PROTECTION_COPY)) {
      const { unmount } = render(<StatusPill tone={s.tone}>{s.label}</StatusPill>);
      expect(screen.getByText(s.label)).toBeInTheDocument();
      unmount();
    }
  });

  it("sample data is labelled", () => {
    render(<SampleBadge />);
    expect(screen.getByText("Sample data")).toBeInTheDocument();
  });
});
