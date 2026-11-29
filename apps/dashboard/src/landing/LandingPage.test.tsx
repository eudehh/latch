import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AttackComparison } from "./AttackComparison";
import { LandingPage } from "./LandingPage";
import { ATTACK_DRAIN_MS, ATTACK_STEP_MS, ATTACK_TICK_MS, ATTACK_TOTAL_MS, ATTACK_TRANSFER_STEP } from "./sample-data";

function press(key: string) {
  if (document.activeElement) fireEvent.keyDown(document.activeElement, { key });
}

describe("LandingPage", () => {
  it("renders the approved promise and links the primary CTA to the app", () => {
    render(<LandingPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Your seed leaked. Your funds didn't." })).toBeVisible();
    for (const link of screen.getAllByRole("link", { name: /Try Latch/ })) {
      expect(link).toHaveAttribute("href", "/app");
    }
    expect(screen.getByRole("link", { name: "Watch the demo" })).toHaveAttribute("href", "#demo");
  });

  it("switches guardian screens by click and keeps other screens hidden", () => {
    render(<LandingPage />);
    expect(screen.getByRole("tabpanel", { name: "Approve" })).toHaveTextContent("250 USDC-dev");
    fireEvent.click(screen.getByRole("tab", { name: "Freeze" }));
    expect(screen.getByRole("tabpanel", { name: "Freeze" })).toHaveTextContent("Pending requests stop");
    expect(screen.queryByRole("tabpanel", { name: "Approve" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Rescue" }));
    expect(screen.getByRole("tabpanel", { name: "Rescue" })).toHaveTextContent("Pre-registered safe address");
  });

  it("supports arrow keys, wrapping, Home and End with a single tab stop", () => {
    render(<LandingPage />);
    screen.getByRole("tab", { name: "Approve" }).focus();
    press("ArrowDown");
    expect(screen.getByRole("tab", { name: "Freeze" })).toHaveFocus();
    press("End");
    expect(screen.getByRole("tab", { name: "Rescue" })).toHaveAttribute("aria-selected", "true");
    press("ArrowDown");
    expect(screen.getByRole("tab", { name: "Approve" })).toHaveFocus();
    press("ArrowUp");
    expect(screen.getByRole("tab", { name: "Rescue" })).toHaveFocus();
    press("Home");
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
    const pricing = screen.getByRole("region", { name: "Start free." });
    expect(within(pricing).queryByText(/\$\s?\d/)).not.toBeInTheDocument();
    expect(within(pricing).getAllByText("Planned")).toHaveLength(2);
    expect(within(pricing).getByText("Coming later")).toBeVisible();
  });

  it("keeps the top bar actions pointed at the owner and guardian apps", () => {
    render(<LandingPage />);
    const home = screen.getByRole("link", { name: "Latch home" });
    expect(home).toHaveAttribute("href", "#top");
    const header = home.closest("header");
    if (!header) throw new Error("Top bar is missing");
    expect(within(header).getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/app");
    expect(within(header).getByRole("link", { name: "I'm a guardian" })).toHaveAttribute("href", "/guardian");
  });

  it("closes with the primary CTA and a link to the plans", () => {
    render(<LandingPage />);
    const cta = screen.getByRole("region", { name: "Your assets. Your rules. Your control." });
    expect(within(cta).getByRole("link", { name: /Try Latch/ })).toHaveAttribute("href", "/app");
    expect(within(cta).getByRole("link", { name: "Compare plans" })).toHaveAttribute("href", "#pricing");
  });

  it("links the deployed program, the repository and the demo video", () => {
    render(<LandingPage />);
    expect(screen.getByRole("link", { name: "CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1" })).toHaveAttribute("href", "https://explorer.solana.com/address/CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1?cluster=devnet");
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/eudehh/latch");
    expect(screen.getByRole("link", { name: "Demo video" })).toHaveAttribute("href", "/latch-demo.mp4");
    expect(screen.getAllByText("Sample data").length).toBeGreaterThanOrEqual(3);
  });

  it("renders the illustrative SDK snippet and verified implementation facts", () => {
    render(<LandingPage />);
    const proof = screen.getByRole("region", { name: "Enforced by the program, not the app." });
    const snippet = within(proof).getByLabelText("Illustrative TypeScript SDK code");
    expect(snippet).toHaveTextContent('import { Latch } from "@latch/sdk";');
    expect(snippet).toHaveTextContent("const latch = new Latch(connection);");
    expect(snippet).toHaveTextContent("await latch.freeze(vault, guardian);");
    expect(snippet).toHaveTextContent("await latch.rescue(vaultRef, guardian, safeDestination);");
    for (const fact of ["Anchor program", "TypeScript SDK", "Watchtower service", "LiteSVM attack tests"]) {
      expect(within(proof).getByText(fact)).toBeVisible();
    }
    expect(within(proof).getByRole("link", { name: "GitHub" })).toHaveAccessibleDescription("Program, SDK, watchtower and apps.");
    expect(within(proof).getByRole("link", { name: "Demo video" })).toHaveAccessibleDescription("Full flow on devnet, 2:43.");
  });
});

describe("attack comparison", () => {
  it.each(["reduced motion", "unavailable motion preferences"])("shows both final verdicts, sample steps and the safe destination with %s", (preference) => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", preference === "reduced motion" ? () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }) : undefined);
    try {
      render(<AttackComparison />);
      const without = screen.getByRole("article", { name: "Without Latch" });
      const protectedVault = screen.getByRole("article", { name: "With Latch" });
      expect(within(without).getByText("Funds lost")).toBeVisible();
      expect(within(without).getByText("0 USDC-dev")).toBeVisible();
      expect(within(protectedVault).getByText("Funds rescued")).toBeVisible();
      expect(within(protectedVault).getByText("5,000 USDC-dev")).toBeVisible();
      for (const card of [without, protectedVault]) {
        expect(within(card).getByText("Sample data")).toBeVisible();
        expect(within(card).getByRole("list")).toBeVisible();
      }
      expect(within(without).getAllByRole("listitem")).toHaveLength(4);
      expect(within(protectedVault).getAllByRole("listitem")).toHaveLength(5);
      for (const title of ["Seed leaks", "Attacker signs a transfer", "Funds leave instantly", "Balance 0", "Attacker requests a withdrawal", "Held by the timelock", "Guardian freezes the vault", "Rescued to the safe address"]) {
        expect(screen.getAllByText(title).length).toBeGreaterThan(0);
      }
      expect(screen.getByText("Pre-registered safe address only.")).toBeVisible();
      expect(screen.queryByRole("button", { name: /Replay/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(60_000));
      expect(within(without).getByText("0 USDC-dev")).toBeVisible();
      expect(within(protectedVault).getByText("Funds rescued")).toBeVisible();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("stops the loop and shows the final outcome when reduced motion is enabled during playback", () => {
    vi.useFakeTimers();
    const motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal("matchMedia", () => motion);
    try {
      const { unmount } = render(<AttackComparison />);
      act(() => vi.advanceTimersByTime(0));
      act(() => vi.advanceTimersByTime(ATTACK_STEP_MS));
      const notify = motion.addEventListener.mock.calls[0]?.[1];
      if (typeof notify !== "function") throw new Error("Motion preference subscription is missing");
      act(() => {
        motion.matches = true;
        notify();
      });
      expect(screen.getByText("Funds rescued")).toBeVisible();
      expect(screen.getByText("0 USDC-dev")).toBeVisible();
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText("Funds rescued")).toBeVisible();
      unmount();
      expect(motion.removeEventListener).toHaveBeenCalledWith("change", notify);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("loops both timelines after a 2.5-second final hold without pausing or announcing the loop", () => {
    const finalHoldMs = 2_500;
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    try {
      const { container, unmount } = render(<AttackComparison />);
      act(() => vi.advanceTimersByTime(0));
      const without = screen.getByRole("article", { name: "Without Latch" });
      const protectedVault = screen.getByRole("article", { name: "With Latch" });
      expect(screen.queryByRole("button", { name: /Replay/ })).not.toBeInTheDocument();
      expect(screen.queryByText(/hover or focus to pause|Paused|Illustrated sequence/)).not.toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(container.querySelector("[aria-live]")).toBeNull();
      for (let cycle = 0; cycle < 3; cycle += 1) {
        for (const card of [without, protectedVault]) {
          expect(within(card).getByText("5,000 USDC-dev")).toBeVisible();
          expect(within(card).getByText("Seed leaks").closest("li")).toHaveAttribute("aria-current", "step");
        }
        act(() => vi.advanceTimersByTime(ATTACK_STEP_MS * ATTACK_TRANSFER_STEP + ATTACK_DRAIN_MS / 2));
        expect(within(without).getByText("2,500 USDC-dev")).toBeVisible();
        expect(within(protectedVault).getByText("5,000 USDC-dev")).toBeVisible();
        fireEvent.mouseEnter(protectedVault);
        fireEvent.focus(protectedVault);
        act(() => vi.advanceTimersByTime(ATTACK_TOTAL_MS - ATTACK_STEP_MS * ATTACK_TRANSFER_STEP - ATTACK_DRAIN_MS / 2));
        expect(within(without).getByText("0 USDC-dev")).toBeVisible();
        expect(within(without).getByText("Funds lost")).toBeVisible();
        expect(within(protectedVault).getByText("Funds rescued")).toBeVisible();
        expect(container.querySelector("[aria-current]")).toBeNull();
        act(() => vi.advanceTimersByTime(finalHoldMs - ATTACK_TICK_MS));
        expect(within(without).getByText("0 USDC-dev")).toBeVisible();
        expect(within(protectedVault).getByText("Funds rescued")).toBeVisible();
        act(() => vi.advanceTimersByTime(ATTACK_TICK_MS));
        expect(within(protectedVault).queryByText("Funds rescued")).not.toBeInTheDocument();
      }
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});

describe("interactive pillar figures", () => {
  it("sends trusted withdrawals, holds new addresses and rejects the instant limit", () => {
    render(<LandingPage />);
    const vault = screen.getByRole("figure", { name: "Vault interactive illustration" });
    expect(screen.queryByText("Interactive sample")).not.toBeInTheDocument();
    expect(within(vault).getByText("idle")).toHaveAttribute("aria-live", "polite");
    fireEvent.click(within(vault).getByRole("button", { name: "Try trusted destination" }));
    expect(within(vault).getByText("SENT")).toBeVisible();
    expect(within(vault).getByText("trusted · within daily limit")).toBeVisible();
    fireEvent.keyDown(within(vault).getByRole("button", { name: "Try new address" }), { key: "Enter" });
    expect(within(vault).getByText("HELD")).toBeVisible();
    expect(within(vault).getByText("timelock running")).toBeVisible();
    expect(within(vault).getByText("new addr · held")).toBeVisible();
    fireEvent.keyDown(within(vault).getByRole("button", { name: "Try over instant limit" }), { key: " " });
    expect(within(vault).getByText("REJECTED")).toBeVisible();
    expect(within(vault).getByText("over the instant limit")).toBeVisible();
    expect(within(vault).getByText("SpendingLimitExceeded")).toBeVisible();
    expect(within(vault).getByText("over cap · rejected")).toBeVisible();
  });

  it("approves a strict request without bypassing its timelock and blocks approval after freezing", () => {
    render(<LandingPage />);
    const guardian = screen.getByRole("figure", { name: "Guardian interactive illustration" });
    expect(within(guardian).getByText("NEW ADDRESS")).toBeVisible();
    const approve = within(guardian).getByRole("button", { name: "Approve request" });
    fireEvent.keyDown(approve, { key: "Enter" });
    expect(within(guardian).getByText("APPROVED")).toBeVisible();
    expect(within(guardian).getByText("still subject to timelock")).toBeVisible();
    expect(approve).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(within(guardian).getByRole("button", { name: "Freeze vault" }));
    fireEvent.click(approve);
    expect(within(guardian).getByText("VAULT FROZEN")).toBeVisible();
    expect(within(guardian).getByText("pending requests stop")).toBeVisible();
    expect(within(guardian).getByText("frozen")).toHaveAttribute("aria-live", "polite");
    expect(approve).toHaveAccessibleDescription("Vault frozen; pending requests are invalidated.");
  });

  it("selects every wallet as the owner while keeping the same on-chain rules", () => {
    render(<LandingPage />);
    const wallets = screen.getByRole("figure", { name: "Wallets interactive illustration" });
    expect(within(wallets).getByText("Works with any Solana wallet")).toBeVisible();
    for (const [index, wallet] of ["Phantom", "Solflare", "Backpack"].entries()) {
      const card = within(wallets).getByRole("button", { name: `Select ${wallet} owner` });
      if (index === 0) fireEvent.click(card);
      if (index === 1) fireEvent.keyDown(card, { key: "Enter" });
      if (index === 2) fireEvent.keyDown(card, { key: " " });
      expect(within(wallets).getByText(`OWNER · ${wallet.toUpperCase()}`)).toBeVisible();
      expect(within(wallets).getByText(`${wallet.toLowerCase()} · same rules`)).toHaveAttribute("aria-live", "polite");
      expect(card).toHaveAttribute("aria-pressed", "true");
      expect(within(wallets).getAllByRole("button", { pressed: true })).toHaveLength(1);
      expect(within(wallets).getByText("same rules on-chain")).toBeVisible();
    }
  });
});
