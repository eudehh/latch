import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import { HomeCasaPage } from "./HomeCasaPage";

function renderPage() {
  return render(<RouterProvider router={createMemoryRouter([
    { path: "/v2", element: <HomeCasaPage /> },
    { path: "/app", element: <h1>App</h1> },
  ], { initialEntries: ["/v2"] })} />);
}

describe("second public landing page", () => {
  it("explains Latch and opens the app", async () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Your seed leaked. Your funds didn't." })).toBeInTheDocument();
    const appLink = within(screen.getByRole("main")).getAllByRole("link", { name: "Open app" })[0];
    expect(appLink).toHaveAttribute("href", "/app");
    if (!appLink) throw new Error("Expected an app link");
    await userEvent.click(appLink);
    expect(await screen.findByRole("heading", { name: "App" })).toBeInTheDocument();
  });

  it("connects every header section link to a section on this page", () => {
    renderPage();
    for (const link of within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link")) {
      const href = link.getAttribute("href");
      expect(href).toMatch(/^#/);
      expect(document.getElementById((href ?? "").slice(1))).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Guardian" })).toHaveAttribute("href", "#guardian");
  });

  it("switches one guardian panel and its sample phone screen with the keyboard", async () => {
    renderPage();
    const user = userEvent.setup();
    const approval = screen.getByRole("button", { name: "Guardian approval" });
    const freeze = screen.getByRole("button", { name: "One-tap freeze" });
    expect(approval).toHaveAttribute("aria-expanded", "true");
    freeze.focus();
    await user.keyboard("{Enter}");
    expect(freeze).toHaveAttribute("aria-expanded", "true");
    expect(approval).toHaveAttribute("aria-expanded", "false");
    const panelId = freeze.getAttribute("aria-controls");
    expect(document.getElementById(panelId ?? "")).toBeVisible();
    expect(within(screen.getByRole("figure", { name: "Illustrative guardian phone" })).getByText("Freeze vault")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Rescue to safe address" }));
    expect(screen.getByRole("button", { name: "Rescue to safe address" })).toHaveAttribute("aria-expanded", "true");
    expect(freeze).toHaveAttribute("aria-expanded", "false");
  });

  it("discloses protection limits and never presents the Seeker concept as shipped", async () => {
    renderPage();
    expect(screen.getByText("Devnet prototype · unaudited")).toBeInTheDocument();
    expect(screen.getByText(/Connecting your wallet alone does not protect its assets/)).toBeInTheDocument();
    expect(screen.getByText("Prototype · unaudited · do not use with real funds")).toBeInTheDocument();
    expect(screen.getByText(/Native Seeker app concept; not shipped/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Duress PIN" }));
    expect(screen.getByText(/Planned concept, not implemented/)).toBeVisible();
    const phone = screen.getByRole("figure", { name: "Illustrative guardian phone" });
    expect(within(phone).getByText("Sample data")).toBeVisible();
    expect(within(phone).getByText("Duress PIN is not available in this prototype.")).toBeVisible();
  });
});
