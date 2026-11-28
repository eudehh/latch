import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { LandingPage } from "./LandingPage";

describe("LandingPage", () => {
  it("renders the approved promise and links the devnet CTA to the app", () => {
    render(<LandingPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Your seed leaked. Your funds didn't." })).toBeVisible();
    for (const link of screen.getAllByRole("link", { name: /Try it on devnet/ })) {
      expect(link).toHaveAttribute("href", "/app");
    }
    expect(screen.getByRole("link", { name: "Watch the demo" })).toHaveAttribute("href", "#demo");
  });

  it("switches guardian screens by click and keeps other screens hidden", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);
    expect(screen.getByRole("tabpanel", { name: "Approve" })).toHaveTextContent("250 USDC-dev");
    await user.click(screen.getByRole("tab", { name: "Freeze" }));
    expect(screen.getByRole("tabpanel", { name: "Freeze" })).toHaveTextContent("Pending requests stop");
    expect(screen.queryByRole("tabpanel", { name: "Approve" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Rescue" }));
    expect(screen.getByRole("tabpanel", { name: "Rescue" })).toHaveTextContent("Pre-registered safe address");
  });

  it("supports arrow keys, wrapping, Home and End with a single tab stop", async () => {
    const user = userEvent.setup();
    render(<LandingPage />);
    screen.getByRole("tab", { name: "Approve" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Freeze" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Rescue" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Approve" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("tab", { name: "Rescue" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Approve" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Freeze" })).toHaveAttribute("tabindex", "-1");
  });

  it("renders on-chain permissions including tightening and delayed owner withdrawals", () => {
    render(<LandingPage />);
    const table = screen.getByRole("table", { name: "Vault key permissions" });
    const owner = within(table).getByRole("row", { name: /^Owner key/ });
    const guardian = within(table).getByRole("row", { name: /^Guardian key/ });
    const watchtower = within(table).getByRole("row", { name: /^Watchtower key/ });
    expect(within(owner).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "✓ After timelock*", "✓ Yes", "✕ No", "✕ No", "✓ Tighten only†",
    ]);
    expect(within(guardian).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "✕ Cannot initiate", "✓ Yes", "✓ Yes", "✓ Frozen vault only", "✓ Tighten only†",
    ]);
    expect(within(watchtower).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "✕ Cannot initiate", "✓ If authorized", "✕ No", "✕ No", "✕ No",
    ]);
    expect(screen.getByText(/Strict mode also requires guardian approval/)).toBeVisible();
  });

  it("shows plans without invented prices and keeps unreleased plans unpurchasable", () => {
    render(<LandingPage />);
    const pricing = screen.getByRole("region", { name: "Free while it lives on devnet." });
    expect(within(pricing).queryByText(/\$\s?\d/)).not.toBeInTheDocument();
    expect(within(pricing).getAllByText("Planned")).toHaveLength(2);
    expect(within(pricing).getByText("Coming later")).toBeVisible();
  });

  it("does not present an undeployed address or missing proof links as live", () => {
    render(<LandingPage />);
    expect(screen.getByText("Devnet address: coming with deploy")).not.toHaveAttribute("href");
    expect(screen.getByRole("button", { name: "GitHub · soon" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Demo video · soon" })).toBeDisabled();
    expect(screen.getAllByText("Sample data").length).toBeGreaterThanOrEqual(3);
  });
});
