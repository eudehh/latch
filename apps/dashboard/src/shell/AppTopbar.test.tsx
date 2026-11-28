import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppTopbar } from "./AppTopbar";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
const VAULT = "8wAK7JBEZqmr4xH26HB4qpukmh36zzgyFVjyH9D65PkP";

vi.mock("next/navigation", () => ({ usePathname: () => "/app", useRouter: () => ({ push }) }));
vi.mock("@/components/ui/sidebar", () => ({ SidebarTrigger: () => <button>Toggle Sidebar</button> }));
vi.mock("@/queries/hooks", () => ({
  useWatchTarget: () => null,
  useRpcReachability: () => "reachable",
  useWatchtowerService: () => ({ state: "offline" }),
}));

describe("compact topbar search", () => {
  beforeEach(() => vi.clearAllMocks());
  it("reveals and focuses search, then watches the entered vault without a wallet", async () => {
    render(<AppTopbar />);
    const reveal = screen.getByRole("button", { name: "Watch a vault" });
    expect(reveal).toHaveAttribute("aria-expanded", "false");
    const panel = screen.getByRole("search").parentElement;
    expect(panel).toHaveClass("hidden");
    fireEvent.click(reveal);
    expect(panel).not.toHaveClass("hidden");
    const input = screen.getByRole("textbox", { name: "Watch a vault by vault or owner address" });
    await waitFor(() => expect(input).toHaveFocus());
    expect(screen.getByRole("status", { name: "System status" })).toBeVisible();
    fireEvent.change(input, { target: { value: VAULT } });
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith(`/app?vault=${VAULT}`);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(reveal).toHaveAttribute("aria-expanded", "false");
    expect(reveal).toHaveFocus();
    expect(panel).toHaveClass("hidden");
  });

  it("stays available on wide screens, where no button reveals it", () => {
    render(<AppTopbar />);
    const panel = screen.getByRole("search").parentElement;
    expect(panel).toHaveClass("xl:flex");
    // Tailwind marks [hidden] as display:none !important, which would beat xl:flex.
    expect(panel).not.toHaveAttribute("hidden");
  });

  it("keeps an invalid address in the revealed search and explains the error", () => {
    render(<AppTopbar />);
    fireEvent.click(screen.getByRole("button", { name: "Watch a vault" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "invalid" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a vault or owner address.");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Watch a vault" })).toHaveAttribute("aria-expanded", "true");
  });
});
