import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Proof } from "./Proof";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Proof", () => {
  it("copies the complete snippet without line numbers and politely announces success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<Proof />);
    const snippet = screen.getByLabelText("Illustrative TypeScript SDK code");
    fireEvent.click(screen.getByRole("button", { name: "Copy SDK code" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Copied" })).toBeVisible());
    expect(writeText).toHaveBeenCalledExactlyOnceWith(snippet.textContent);
    expect(screen.getByRole("status")).toHaveTextContent("Code copied to clipboard.");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });

  it("explains clipboard failure and lets the reader try copying again", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("Clipboard permission denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<Proof />);
    fireEvent.click(screen.getByRole("button", { name: "Copy SDK code" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Could not copy. Select the code to copy it manually."));
    expect(screen.getByRole("button", { name: "Copy SDK code" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Copied" })).not.toBeInTheDocument();
  });

  it("reveals the lines on viewport entry and cancels the reveal when reduced motion is requested", () => {
    vi.useFakeTimers();
    const motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const callbacks: Array<(entries: { isIntersecting: boolean }[]) => void> = [];
    const disconnect = vi.fn();
    vi.stubGlobal("matchMedia", () => motion);
    vi.stubGlobal("IntersectionObserver", vi.fn(function (callback: typeof callbacks[number]) {
      callbacks.push(callback);
      return { observe: vi.fn(), disconnect };
    }));
    const { unmount } = render(<Proof />);
    const lines = Array.from(screen.getByLabelText("Illustrative TypeScript SDK code").children);
    const enterViewport = callbacks[0];
    if (!enterViewport) throw new Error("Code viewport observer is missing");

    act(() => enterViewport([{ isIntersecting: false }]));
    expect(lines.every((line) => line.getAttribute("data-revealed") === "true")).toBe(true);
    act(() => enterViewport([{ isIntersecting: true }]));
    expect(lines.every((line) => line.getAttribute("data-revealed") === "false")).toBe(true);
    act(() => vi.advanceTimersToNextTimer());
    expect(lines[0]).toHaveAttribute("data-revealed", "true");
    expect(lines[1]).toHaveAttribute("data-revealed", "false");

    const motionChange = motion.addEventListener.mock.calls[0]?.[1];
    if (typeof motionChange !== "function") throw new Error("Motion preference listener is missing");
    motion.matches = true;
    act(() => motionChange());
    expect(lines.every((line) => line.getAttribute("data-revealed") === "true")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(motion.removeEventListener).toHaveBeenCalledWith("change", motionChange);
  });

  it("shows all code immediately without observing or scheduling when reduced motion is preferred", () => {
    const observer = vi.fn();
    const schedule = vi.spyOn(window, "setInterval");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("IntersectionObserver", observer);
    render(<Proof />);
    const lines = Array.from(screen.getByLabelText("Illustrative TypeScript SDK code").children);
    expect(lines.every((line) => line.getAttribute("data-revealed") === "true")).toBe(true);
    expect(observer).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });
});
