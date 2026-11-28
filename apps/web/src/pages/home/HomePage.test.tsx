import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import { PublicLayout } from "@/shell/PublicLayout";

import { HomePage } from "./HomePage";

function renderHome() {
  const router = createMemoryRouter([
    { element: <PublicLayout />, children: [{ path: "/", element: <HomePage /> }] },
    { path: "/app", element: <h1>App</h1> },
  ]);
  return render(<RouterProvider router={router} />);
}

describe("public landing page", () => {
  it("explains the product and links directly to the app", async () => {
    renderHome();
    expect(screen.getByRole("heading", { level: 1, name: "Your seed leaked. Your funds didn't." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Try the prototype" })).toHaveAttribute("href", "/app");
    for (const name of ["How it works", "Security model", "Developers"]) {
      const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name });
      const target = link.getAttribute("href");
      expect(target).toMatch(/^\/#/);
      expect(document.getElementById((target ?? "").replace("/#", ""))).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole("link", { name: "Try the prototype" }));
    expect(await screen.findByRole("heading", { name: "App" })).toBeInTheDocument();
  });

  it("discloses prototype limits without presenting illustrations as live chain data", () => {
    renderHome();
    expect(screen.getByText("Devnet prototype · unaudited")).toBeInTheDocument();
    expect(screen.getByText(/Connecting your wallet alone does not protect its assets/)).toBeInTheDocument();
    expect(screen.getByText(/One supported SPL mint/)).toBeInTheDocument();
    expect(screen.getAllByText("Sample data")).toHaveLength(4);
    expect(screen.getByText("Prototype - unaudited - do not use with real funds")).toBeInTheDocument();
    const security = screen.getByRole("table", { name: "Key permissions and limits" });
    expect(within(security).getByRole("rowheader", { name: "Watchtower key Optional monitoring service" })).toBeInTheDocument();
    expect(within(security).getByText("Move funds, approve withdrawals, unfreeze, or change policy.")).toBeInTheDocument();
  });
});
